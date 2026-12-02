import base64
import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import sys
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.abspath(os.path.join(BACKEND_DIR, ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from db import DBConnection, IS_VERCEL, STORAGE_MODE, ensure_db_ready  # noqa: E402
from pdf_extractor import extract_uploaded_file, make_dedup_key  # noqa: E402

BASE_DEDUP_KEYS_PATH = os.path.join(BACKEND_DIR, "base_dedup_keys.json")
BASE_QUESTIONS_PATH = os.path.join(ROOT_DIR, "src", "data", "questions.json")
DIST_DIR = os.path.join(ROOT_DIR, "dist")
UPLOAD_STORE_DIR = os.path.join(BACKEND_DIR, "uploads")
if not IS_VERCEL:
    os.makedirs(UPLOAD_STORE_DIR, exist_ok=True)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def default_study_targets() -> dict:
    today = datetime.now().strftime("%Y-%m-%d")
    return {
        "dailyQuestionTarget": 100,
        "completedQuestionsToday": 0,
        "weeklyTestsTarget": 5,
        "completedTestsThisWeek": 0,
        "targetExam": "Group 4",
        "targetExamDate": "2026-12-15",
        "streakDays": 1,
        "lastActiveDate": today,
        "masteredTopics": [],
        "focusTopics": ["Unit 8: Tamil Society & Heritage", "Percentages", "இலக்கியமும் கவிஞர்களும்"],
    }


def hash_password(password: str, salt: bytes | None = None) -> str:
    if salt is None:
        salt = secrets.token_bytes(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 120_000)
    return f"{salt.hex()}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt_hex, dk_hex = stored_hash.split("$", 1)
        salt = bytes.fromhex(salt_hex)
        expected = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 120_000).hex()
        return hmac.compare_digest(expected, dk_hex)
    except Exception:
        return False


def load_base_question_keys() -> tuple[int, set[str]]:
    if os.path.exists(BASE_DEDUP_KEYS_PATH):
        with open(BASE_DEDUP_KEYS_PATH, "r", encoding="utf-8") as f:
            payload = json.load(f)
        return int(payload.get("count", 0)), set(payload.get("keys", []))
    if os.path.exists(BASE_QUESTIONS_PATH):
        with open(BASE_QUESTIONS_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
        keys = {make_dedup_key(q) for q in data if make_dedup_key(q)}
        return len(data), keys
    return 0, set()


BASE_QUESTION_COUNT, BASE_DEDUP_KEYS = load_base_question_keys()


def _seed_initial_users(conn: DBConnection):
    row = conn.fetchone("SELECT COUNT(*) AS cnt FROM users")
    if row and int(row["cnt"]) > 0:
        return

    now = utc_now_iso()
    admin_id = conn.insert_and_get_id(
        """
        INSERT INTO users (username, full_name, email, password_hash, role, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, 1, ?)
        """,
        ("admin", "TNPSC Admin", "admin@tnpsc.local", hash_password("admin123"), "admin", now),
    )
    conn.execute(
        "INSERT INTO user_state (user_id, study_targets_json) VALUES (?, ?)",
        (admin_id, json.dumps(default_study_targets(), ensure_ascii=False)),
    )

    st_id = conn.insert_and_get_id(
        """
        INSERT INTO users (username, full_name, email, password_hash, role, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, 1, ?)
        """,
        ("student1", "Aravind Kumar", "aravind@tnpsc.local", hash_password("student123"), "user", now),
    )
    conn.execute(
        "INSERT INTO user_state (user_id, study_targets_json) VALUES (?, ?)",
        (st_id, json.dumps(default_study_targets(), ensure_ascii=False)),
    )


def init_db():
    ensure_db_ready(_seed_initial_users)


def serialize_user(row: dict) -> dict:
    return {
        "id": row["id"],
        "username": row["username"],
        "fullName": row["full_name"],
        "email": row["email"],
        "role": row["role"],
        "isActive": bool(row["is_active"]),
        "createdAt": row["created_at"],
        "lastLogin": row["last_login"] or "",
    }


def parse_multipart_form(content_type: str, body: bytes):
    """Lightweight Python 3.13 & serverless-compatible multipart/form-data parser."""
    m = re.search(r'boundary=(?:"([^"]+)"|([^;\s]+))', content_type, re.I)
    if not m:
        raise ValueError("Missing multipart boundary")
    boundary_str = m.group(1) or m.group(2)
    boundary = ("--" + boundary_str).encode("latin-1")

    fields: dict[str, str] = {}
    files: dict[str, tuple[str, bytes]] = {}

    parts = body.split(boundary)
    for part in parts:
        if not part or part in (b"--", b"--\r\n", b"\r\n"):
            continue
        if part.startswith(b"\r\n"):
            part = part[2:]
        if part.endswith(b"\r\n"):
            part = part[:-2]
        if part == b"--":
            continue

        header_end = part.find(b"\r\n\r\n")
        if header_end == -1:
            continue
        raw_headers = part[:header_end].decode("utf-8", errors="replace")
        content = part[header_end + 4 :]

        m_disp = re.search(r'Content-Disposition:[^\r\n]*\bname="([^"]+)"', raw_headers, re.I)
        if not m_disp:
            continue
        field_name = m_disp.group(1)
        m_file = re.search(r'filename="([^"]*)"', raw_headers, re.I)
        if m_file:
            filename = os.path.basename(m_file.group(1))
            files[field_name] = (filename, content)
        else:
            fields[field_name] = content.decode("utf-8", errors="replace")

    return fields, files


class TNPSCHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format, *args):
        sys.stdout.write(f"[{datetime.now().strftime('%H:%M:%S')}] {format % args}\n")
        sys.stdout.flush()

    def _parse_request_target(self) -> tuple[str, dict[str, list[str]]]:
        parsed = urlparse(self.path)
        qs = parse_qs(parsed.query)
        if "__path" in qs and qs["__path"]:
            raw_p = qs["__path"][0]
            if not raw_p.startswith("/"):
                raw_p = "/" + raw_p
            inner = urlparse(raw_p)
            clean_path = inner.path
            inner_qs = parse_qs(inner.query)
            qs.pop("__path", None)
            qs.update(inner_qs)
            return clean_path, qs
        return parsed.path, qs

    def _send_json(self, status: int, payload: dict | list):
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
        self.end_headers()
        self.wfile.write(raw)

    def _read_body(self, max_bytes: int = 120 * 1024 * 1024) -> bytes:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0:
            return b""
        if length > max_bytes:
            raise ValueError("Payload exceeds maximum allowed upload limit.")
        return self.rfile.read(length)

    def _read_json(self) -> dict:
        raw = self._read_body(25 * 1024 * 1024)
        if not raw:
            return {}
        return json.loads(raw.decode("utf-8"))

    def _get_auth_user(self) -> dict | None:
        auth = self.headers.get("Authorization", "")
        if not auth.startswith("Bearer "):
            return None
        token = auth[7:].strip()
        if not token:
            return None
        with DBConnection() as conn:
            row = conn.fetchone(
                """
                SELECT u.*, s.expires_at
                FROM sessions s
                JOIN users u ON u.id = s.user_id
                WHERE s.token = ?
                """,
                (token,),
            )
            if not row or not row["is_active"]:
                return None
            if row["expires_at"] < utc_now_iso():
                conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
                conn.commit()
                return None
            return row

    def _require_user(self) -> dict | None:
        user = self._get_auth_user()
        if not user:
            self._send_json(401, {"error": "Unauthorized. Please log in."})
            return None
        return user

    def _require_admin(self) -> dict | None:
        user = self._require_user()
        if not user:
            return None
        if user["role"] != "admin":
            self._send_json(403, {"error": "Admin access required."})
            return None
        return user

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
        self.end_headers()

    def do_GET(self):
        init_db()
        path, qs = self._parse_request_target()

        if path == "/api/health":
            return self._send_json(
                200,
                {
                    "ok": True,
                    "baseQuestions": BASE_QUESTION_COUNT,
                    "storageMode": STORAGE_MODE,
                    "isVercel": IS_VERCEL,
                },
            )

        if path == "/api/auth/me":
            user = self._require_user()
            if not user:
                return
            return self._send_json(200, {"user": serialize_user(user)})

        if path == "/api/questions/extra":
            user = self._require_user()
            if not user:
                return
            with DBConnection() as conn:
                q_rows = conn.fetchall(
                    "SELECT question_json FROM uploaded_questions ORDER BY created_at DESC"
                )
                r_rows = conn.fetchall(
                    "SELECT room_json FROM shared_rooms ORDER BY created_at DESC"
                )
            return self._send_json(
                200,
                {
                    "questions": [json.loads(r["question_json"]) for r in q_rows],
                    "sharedRooms": [json.loads(r["room_json"]) for r in r_rows],
                },
            )

        if path == "/api/user/data":
            user = self._require_user()
            if not user:
                return
            with DBConnection() as conn:
                attempts = conn.fetchall(
                    "SELECT attempt_json FROM exam_attempts WHERE user_id = ? ORDER BY created_at DESC",
                    (user["id"],),
                )
                st_row = conn.fetchone(
                    "SELECT * FROM user_state WHERE user_id = ?", (user["id"],)
                )
                if not st_row:
                    targets = default_study_targets()
                    starred = []
                    custom_rooms = []
                    conn.execute(
                        "INSERT INTO user_state (user_id, study_targets_json, starred_ids_json, custom_rooms_json) VALUES (?, ?, '[]', '[]')",
                        (user["id"], json.dumps(targets, ensure_ascii=False)),
                    )
                    conn.commit()
                else:
                    targets = json.loads(st_row["study_targets_json"])
                    starred = json.loads(st_row["starred_ids_json"])
                    custom_rooms = json.loads(st_row["custom_rooms_json"])

            return self._send_json(
                200,
                {
                    "history": [json.loads(a["attempt_json"]) for a in attempts],
                    "studyTargets": targets,
                    "starredIds": starred,
                    "customRooms": custom_rooms,
                },
            )

        if path == "/api/admin/overview":
            admin = self._require_admin()
            if not admin:
                return
            with DBConnection() as conn:
                total_users = conn.fetchone("SELECT COUNT(*) AS cnt FROM users")["cnt"]
                student_count = conn.fetchone("SELECT COUNT(*) AS cnt FROM users WHERE role = 'user'")["cnt"]
                att_stats = conn.fetchone(
                    """
                    SELECT COUNT(*) AS cnt,
                           COALESCE(SUM(total_questions), 0) AS total_q,
                           COALESCE(SUM(correct_count), 0) AS total_c,
                           COALESCE(AVG(accuracy), 0) AS avg_acc
                    FROM exam_attempts
                    """
                )
                upload_cnt = conn.fetchone("SELECT COUNT(*) AS cnt FROM pdf_uploads")["cnt"]
                extra_q_cnt = conn.fetchone("SELECT COUNT(*) AS cnt FROM uploaded_questions")["cnt"]

            return self._send_json(
                200,
                {
                    "totalUsers": int(total_users),
                    "studentUsers": int(student_count),
                    "totalAttempts": int(att_stats["cnt"]),
                    "totalQuestionsAnswered": int(att_stats["total_q"]),
                    "totalCorrectAnswers": int(att_stats["total_c"]),
                    "overallAccuracy": round(float(att_stats["avg_acc"]), 1),
                    "uploadedPdfsCount": int(upload_cnt),
                    "uploadedQuestionsCount": int(extra_q_cnt),
                    "totalBankQuestions": BASE_QUESTION_COUNT + int(extra_q_cnt),
                    "storageMode": STORAGE_MODE,
                },
            )

        if path == "/api/admin/users":
            admin = self._require_admin()
            if not admin:
                return
            with DBConnection() as conn:
                rows = conn.fetchall(
                    """
                    SELECT u.id, u.username, u.full_name, u.email, u.role, u.is_active, u.created_at, u.last_login,
                           COUNT(a.id) AS attempt_count,
                           COALESCE(SUM(a.total_questions), 0) AS total_questions_answered,
                           COALESCE(SUM(a.correct_count), 0) AS total_correct,
                           COALESCE(AVG(a.accuracy), 0) AS avg_accuracy,
                           COALESCE(MAX(a.accuracy), 0) AS best_accuracy,
                           COALESCE(MAX(a.date), '') AS last_exam_date
                    FROM users u
                    LEFT JOIN exam_attempts a ON a.user_id = u.id
                    GROUP BY u.id, u.username, u.full_name, u.email, u.role, u.is_active, u.created_at, u.last_login
                    ORDER BY u.role ASC, attempt_count DESC, u.created_at DESC
                    """
                )

            users_out = []
            for r in rows:
                u = serialize_user(r)
                u["stats"] = {
                    "attemptCount": int(r["attempt_count"]),
                    "totalQuestionsAnswered": int(r["total_questions_answered"]),
                    "totalCorrect": int(r["total_correct"]),
                    "avgAccuracy": round(float(r["avg_accuracy"]), 1),
                    "bestAccuracy": round(float(r["best_accuracy"]), 1),
                    "lastExamDate": r["last_exam_date"] or "",
                }
                users_out.append(u)
            return self._send_json(200, {"users": users_out})

        if path == "/api/admin/attempts":
            admin = self._require_admin()
            if not admin:
                return
            filter_user_id = qs.get("userId", [None])[0]
            with DBConnection() as conn:
                if filter_user_id:
                    rows = conn.fetchall(
                        """
                        SELECT a.attempt_json, u.id AS u_id, u.username AS u_name, u.full_name AS u_full, u.role AS u_role
                        FROM exam_attempts a
                        JOIN users u ON u.id = a.user_id
                        WHERE a.user_id = ?
                        ORDER BY a.created_at DESC
                        LIMIT 250
                        """,
                        (int(filter_user_id),),
                    )
                else:
                    rows = conn.fetchall(
                        """
                        SELECT a.attempt_json, u.id AS u_id, u.username AS u_name, u.full_name AS u_full, u.role AS u_role
                        FROM exam_attempts a
                        JOIN users u ON u.id = a.user_id
                        ORDER BY a.created_at DESC
                        LIMIT 250
                        """
                    )

            attempts_out = []
            for r in rows:
                att = json.loads(r["attempt_json"])
                att["user"] = {
                    "id": r["u_id"],
                    "username": r["u_name"],
                    "fullName": r["u_full"],
                    "role": r["u_role"],
                }
                attempts_out.append(att)
            return self._send_json(200, {"attempts": attempts_out})

        if path == "/api/admin/uploads":
            admin = self._require_admin()
            if not admin:
                return
            with DBConnection() as conn:
                rows = conn.fetchall("SELECT * FROM pdf_uploads ORDER BY created_at DESC")
            uploads = [
                {
                    "id": r["id"],
                    "filename": r["filename"],
                    "mode": r["mode"],
                    "defaultTopic": r["default_topic"],
                    "uploadedBy": r["uploaded_by"],
                    "uploadedByName": r["uploaded_by_name"],
                    "filesProcessed": int(r["files_processed"]),
                    "blocksFound": int(r["blocks_found"]),
                    "addedCount": int(r["added_count"]),
                    "duplicateCount": int(r["duplicate_count"]),
                    "rejectedCount": int(r["rejected_count"]),
                    "bySubject": json.loads(r["by_subject_json"]),
                    "fileReports": json.loads(r["file_reports_json"]),
                    "roomId": r["room_id"] or "",
                    "createdAt": r["created_at"],
                }
                for r in rows
            ]
            return self._send_json(200, {"uploads": uploads})

        # Local built static fallback
        if not path.startswith("/api/") and os.path.isdir(DIST_DIR):
            rel = path.lstrip("/") or "index.html"
            full_path = os.path.abspath(os.path.join(DIST_DIR, rel))
            if full_path.startswith(DIST_DIR) and os.path.isfile(full_path):
                ctype, _ = mimetypes.guess_type(full_path)
                with open(full_path, "rb") as f:
                    data = f.read()
                self.send_response(200)
                self.send_header("Content-Type", ctype or "application/octet-stream")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return
            idx = os.path.join(DIST_DIR, "index.html")
            if os.path.isfile(idx):
                with open(idx, "rb") as f:
                    data = f.read()
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return

        self._send_json(404, {"error": "Endpoint not found"})

    def do_POST(self):
        init_db()
        path, _ = self._parse_request_target()

        if path == "/api/auth/register":
            try:
                body = self._read_json()
            except Exception as e:
                return self._send_json(400, {"error": f"Invalid JSON: {e}"})
            username = (body.get("username") or "").strip().lower()
            full_name = (body.get("fullName") or "").strip()
            email = (body.get("email") or "").strip()
            password = body.get("password") or ""

            if not re.fullmatch(r"[a-z0-9_]{3,24}", username):
                return self._send_json(400, {"error": "Username must be 3-24 characters (a-z, 0-9, _)."})
            if len(full_name) < 2:
                return self._send_json(400, {"error": "Full name is required."})
            if len(password) < 6:
                return self._send_json(400, {"error": "Password must be at least 6 characters."})

            now = utc_now_iso()
            with DBConnection() as conn:
                if conn.fetchone("SELECT id FROM users WHERE username = ?", (username,)):
                    return self._send_json(409, {"error": "Username already exists. Please choose another."})
                uid = conn.insert_and_get_id(
                    """
                    INSERT INTO users (username, full_name, email, password_hash, role, is_active, created_at, last_login)
                    VALUES (?, ?, ?, ?, 'user', 1, ?, ?)
                    """,
                    (username, full_name, email, hash_password(password), now, now),
                )
                conn.execute(
                    "INSERT INTO user_state (user_id, study_targets_json) VALUES (?, ?)",
                    (uid, json.dumps(default_study_targets(), ensure_ascii=False)),
                )
                token = secrets.token_hex(32)
                exp = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()
                conn.execute(
                    "INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
                    (token, uid, now, exp),
                )
                user_row = conn.fetchone("SELECT * FROM users WHERE id = ?", (uid,))
                conn.commit()
            return self._send_json(201, {"token": token, "user": serialize_user(user_row)})

        if path == "/api/auth/login":
            try:
                body = self._read_json()
            except Exception as e:
                return self._send_json(400, {"error": f"Invalid JSON: {e}"})
            username = (body.get("username") or "").strip().lower()
            password = body.get("password") or ""
            if not username or not password:
                return self._send_json(400, {"error": "Username and password are required."})

            with DBConnection() as conn:
                user_row = conn.fetchone("SELECT * FROM users WHERE username = ?", (username,))
                if not user_row or not verify_password(password, user_row["password_hash"]):
                    return self._send_json(401, {"error": "Invalid username or password."})
                if not user_row["is_active"]:
                    return self._send_json(403, {"error": "This account has been deactivated by Admin."})

                now = utc_now_iso()
                token = secrets.token_hex(32)
                exp = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()
                conn.execute("UPDATE users SET last_login = ? WHERE id = ?", (now, user_row["id"]))
                conn.execute(
                    "INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
                    (token, user_row["id"], now, exp),
                )
                updated_row = conn.fetchone("SELECT * FROM users WHERE id = ?", (user_row["id"],))
                conn.commit()
            return self._send_json(200, {"token": token, "user": serialize_user(updated_row)})

        if path == "/api/auth/logout":
            auth = self.headers.get("Authorization", "")
            if auth.startswith("Bearer "):
                token = auth[7:].strip()
                with DBConnection() as conn:
                    conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
                    conn.commit()
            return self._send_json(200, {"ok": True})

        if path == "/api/attempts":
            user = self._require_user()
            if not user:
                return
            try:
                body = self._read_json()
            except Exception as e:
                return self._send_json(400, {"error": f"Invalid JSON: {e}"})
            attempt = body.get("attempt")
            if not attempt or not attempt.get("id"):
                return self._send_json(400, {"error": "Attempt payload missing."})

            now = utc_now_iso()
            with DBConnection() as conn:
                conn.upsert_attempt(
                    (
                        attempt["id"],
                        user["id"],
                        attempt.get("roomId", ""),
                        attempt.get("roomTitle", ""),
                        attempt.get("roomTitleTamil", ""),
                        attempt.get("date", now),
                        int(attempt.get("totalQuestions", 0)),
                        int(attempt.get("score", 0)),
                        int(attempt.get("correctCount", 0)),
                        int(attempt.get("incorrectCount", 0)),
                        int(attempt.get("skippedCount", 0)),
                        float(attempt.get("accuracy", 0)),
                        int(attempt.get("timeSpentSeconds", 0)),
                        json.dumps(attempt, ensure_ascii=False),
                        now,
                    )
                )
                if body.get("studyTargets"):
                    conn.execute(
                        "UPDATE user_state SET study_targets_json = ? WHERE user_id = ?",
                        (json.dumps(body["studyTargets"], ensure_ascii=False), user["id"]),
                    )
                conn.commit()
            return self._send_json(201, {"ok": True})

        if path == "/api/admin/users":
            admin = self._require_admin()
            if not admin:
                return
            try:
                body = self._read_json()
            except Exception as e:
                return self._send_json(400, {"error": f"Invalid JSON: {e}"})
            username = (body.get("username") or "").strip().lower()
            full_name = (body.get("fullName") or "").strip()
            email = (body.get("email") or "").strip()
            password = body.get("password") or ""
            role = "admin" if body.get("role") == "admin" else "user"

            if not re.fullmatch(r"[a-z0-9_]{3,24}", username):
                return self._send_json(400, {"error": "Username must be 3-24 chars (a-z, 0-9, _)."})
            if len(full_name) < 2 or len(password) < 6:
                return self._send_json(400, {"error": "Full name (>=2 chars) and password (>=6 chars) required."})

            now = utc_now_iso()
            with DBConnection() as conn:
                if conn.fetchone("SELECT id FROM users WHERE username = ?", (username,)):
                    return self._send_json(409, {"error": "Username already exists."})
                uid = conn.insert_and_get_id(
                    """
                    INSERT INTO users (username, full_name, email, password_hash, role, is_active, created_at)
                    VALUES (?, ?, ?, ?, ?, 1, ?)
                    """,
                    (username, full_name, email, hash_password(password), role, now),
                )
                conn.execute(
                    "INSERT INTO user_state (user_id, study_targets_json) VALUES (?, ?)",
                    (uid, json.dumps(default_study_targets(), ensure_ascii=False)),
                )
                row = conn.fetchone("SELECT * FROM users WHERE id = ?", (uid,))
                conn.commit()
            return self._send_json(201, {"user": serialize_user(row)})

        if path == "/api/admin/upload-pdf":
            admin = self._require_admin()
            if not admin:
                return
            ctype = self.headers.get("Content-Type", "")
            try:
                raw_body = self._read_body(120 * 1024 * 1024)
                if "multipart/form-data" in ctype.lower():
                    fields, files = parse_multipart_form(ctype, raw_body)
                    if "file" not in files:
                        return self._send_json(400, {"error": "No file field found in upload."})
                    filename, file_bytes = files["file"]
                    mode = (fields.get("mode") or "auto").strip()
                    default_topic = (fields.get("defaultTopic") or "").strip()
                    create_room = fields.get("createRoom", "true").lower() in ("true", "1", "yes", "on")
                    room_title = (fields.get("roomTitle") or "").strip()
                else:
                    body = json.loads(raw_body.decode("utf-8"))
                    filename = os.path.basename(body.get("filename") or "upload.pdf")
                    file_bytes = base64.b64decode(body.get("fileBase64") or "")
                    mode = (body.get("mode") or "auto").strip()
                    default_topic = (body.get("defaultTopic") or "").strip()
                    create_room = bool(body.get("createRoom", True))
                    room_title = (body.get("roomTitle") or "").strip()
            except Exception as e:
                return self._send_json(400, {"error": f"Failed to parse upload payload: {e}"})

            if not file_bytes or not filename:
                return self._send_json(400, {"error": "Empty file uploaded."})

            upload_id = f"u_{int(datetime.now().timestamp())}_{secrets.token_hex(3)}"
            if not IS_VERCEL:
                safe_fname = re.sub(r"[^a-zA-Z0-9._\-() ]", "_", filename)
                saved_path = os.path.join(UPLOAD_STORE_DIR, f"{upload_id}_{safe_fname}")
                with open(saved_path, "wb") as f:
                    f.write(file_bytes)

            with DBConnection() as conn:
                existing_keys_rows = conn.fetchall("SELECT dedup_key FROM uploaded_questions")
            combined_keys = set(BASE_DEDUP_KEYS)
            combined_keys.update(r["dedup_key"] for r in existing_keys_rows)

            try:
                result = extract_uploaded_file(
                    file_bytes=file_bytes,
                    filename=filename,
                    upload_tag=upload_id,
                    mode=mode,
                    default_topic=default_topic,
                    existing_dedup_keys=combined_keys,
                )
            except Exception as e:
                return self._send_json(400, {"error": f"Extraction failed: {e}"})

            added_qs = result["questions"]
            stats = result["stats"]
            file_reports = result["file_reports"]
            now = utc_now_iso()

            room_obj = None
            room_id = ""
            if create_room and len(added_qs) > 0:
                clean_title = room_title or os.path.splitext(filename)[0].replace("_", " ").strip()
                room_id = f"room_{upload_id}"
                q_count = min(100, len(added_qs)) if len(added_qs) >= 20 else len(added_qs)
                subj_counts = stats["by_subject"]
                dominant_subj = max(subj_counts.items(), key=lambda x: x[1])[0] if subj_counts else "General Studies"
                cat = "tamil" if dominant_subj == "General Tamil" else ("maths" if dominant_subj == "Aptitude & Mental Ability" else "gs")
                room_obj = {
                    "id": room_id,
                    "title": clean_title,
                    "title_tamil": f"{clean_title} (Admin PDF)",
                    "description": f"Imported from {filename} • {len(added_qs)} questions extracted by Admin.",
                    "category": cat,
                    "uploadId": upload_id,
                    "durationMinutes": 90 if q_count >= 90 else max(15, q_count),
                    "questionCount": q_count,
                    "icon": "FileText",
                    "badge": f"PDF • {len(added_qs)}Q",
                }

            with DBConnection() as conn:
                conn.execute(
                    """
                    INSERT INTO pdf_uploads (
                        id, filename, mode, default_topic, uploaded_by, uploaded_by_name,
                        files_processed, blocks_found, added_count, duplicate_count, rejected_count,
                        by_subject_json, file_reports_json, room_id, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        upload_id,
                        filename,
                        mode,
                        default_topic,
                        admin["id"],
                        admin["full_name"],
                        stats["files_processed"],
                        stats["blocks_found"],
                        stats["added"],
                        stats["duplicates"],
                        stats["rejected"],
                        json.dumps(stats["by_subject"], ensure_ascii=False),
                        json.dumps(file_reports, ensure_ascii=False),
                        room_id,
                        now,
                    ),
                )
                for q in added_qs:
                    conn.execute(
                        """
                        INSERT INTO uploaded_questions (id, upload_id, subject, topic, question_json, dedup_key, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            q["id"],
                            upload_id,
                            q["subject"],
                            q["topic"],
                            json.dumps(q, ensure_ascii=False),
                            make_dedup_key(q),
                            now,
                        ),
                    )
                if room_obj:
                    conn.execute(
                        "INSERT INTO shared_rooms (id, upload_id, room_json, created_by, created_at) VALUES (?, ?, ?, ?, ?)",
                        (room_id, upload_id, json.dumps(room_obj, ensure_ascii=False), admin["id"], now),
                    )
                conn.commit()

            return self._send_json(
                201,
                {
                    "upload": {
                        "id": upload_id,
                        "filename": filename,
                        "mode": mode,
                        "defaultTopic": default_topic,
                        "uploadedBy": admin["id"],
                        "uploadedByName": admin["full_name"],
                        "filesProcessed": stats["files_processed"],
                        "blocksFound": stats["blocks_found"],
                        "addedCount": stats["added"],
                        "duplicateCount": stats["duplicates"],
                        "rejectedCount": stats["rejected"],
                        "bySubject": stats["by_subject"],
                        "fileReports": file_reports,
                        "roomId": room_id,
                        "createdAt": now,
                    },
                    "room": room_obj,
                    "previewQuestions": added_qs[:8],
                },
            )

        self._send_json(404, {"error": "Endpoint not found"})

    def do_PUT(self):
        init_db()
        path, _ = self._parse_request_target()
        user = self._require_user()
        if not user:
            return
        try:
            body = self._read_json()
        except Exception as e:
            return self._send_json(400, {"error": f"Invalid JSON: {e}"})

        with DBConnection() as conn:
            if path == "/api/user/targets":
                conn.execute(
                    "UPDATE user_state SET study_targets_json = ? WHERE user_id = ?",
                    (json.dumps(body.get("studyTargets", {}), ensure_ascii=False), user["id"]),
                )
                conn.commit()
                return self._send_json(200, {"ok": True})

            if path == "/api/user/starred":
                conn.execute(
                    "UPDATE user_state SET starred_ids_json = ? WHERE user_id = ?",
                    (json.dumps(body.get("starredIds", []), ensure_ascii=False), user["id"]),
                )
                conn.commit()
                return self._send_json(200, {"ok": True})

            if path == "/api/user/custom-rooms":
                conn.execute(
                    "UPDATE user_state SET custom_rooms_json = ? WHERE user_id = ?",
                    (json.dumps(body.get("customRooms", []), ensure_ascii=False), user["id"]),
                )
                conn.commit()
                return self._send_json(200, {"ok": True})

        self._send_json(404, {"error": "Endpoint not found"})

    def do_PATCH(self):
        init_db()
        path, _ = self._parse_request_target()
        m = re.fullmatch(r"/api/admin/users/(\d+)", path)
        if not m:
            return self._send_json(404, {"error": "Endpoint not found"})
        admin = self._require_admin()
        if not admin:
            return
        target_id = int(m.group(1))
        try:
            body = self._read_json()
        except Exception as e:
            return self._send_json(400, {"error": f"Invalid JSON: {e}"})

        with DBConnection() as conn:
            target = conn.fetchone("SELECT * FROM users WHERE id = ?", (target_id,))
            if not target:
                return self._send_json(404, {"error": "User not found."})

            if "role" in body:
                new_role = "admin" if body["role"] == "admin" else "user"
                if target_id == admin["id"] and new_role != "admin":
                    return self._send_json(400, {"error": "Cannot remove your own admin role."})
                conn.execute("UPDATE users SET role = ? WHERE id = ?", (new_role, target_id))

            if "isActive" in body:
                active = 1 if body["isActive"] else 0
                if target_id == admin["id"] and active == 0:
                    return self._send_json(400, {"error": "Cannot deactivate your own account."})
                conn.execute("UPDATE users SET is_active = ? WHERE id = ?", (active, target_id))
                if active == 0:
                    conn.execute("DELETE FROM sessions WHERE user_id = ?", (target_id,))

            if body.get("newPassword"):
                pw = str(body["newPassword"])
                if len(pw) < 6:
                    return self._send_json(400, {"error": "Password must be at least 6 characters."})
                conn.execute("UPDATE users SET password_hash = ? WHERE id = ?", (hash_password(pw), target_id))

            updated = conn.fetchone("SELECT * FROM users WHERE id = ?", (target_id,))
            conn.commit()

        return self._send_json(200, {"user": serialize_user(updated)})

    def do_DELETE(self):
        init_db()
        path, _ = self._parse_request_target()

        if path == "/api/attempts":
            user = self._require_user()
            if not user:
                return
            with DBConnection() as conn:
                conn.execute("DELETE FROM exam_attempts WHERE user_id = ?", (user["id"],))
                conn.commit()
            return self._send_json(200, {"ok": True})

        m = re.fullmatch(r"/api/admin/uploads/([a-zA-Z0-9_\-]+)", path)
        if m:
            admin = self._require_admin()
            if not admin:
                return
            upload_id = m.group(1)
            with DBConnection() as conn:
                conn.execute("DELETE FROM shared_rooms WHERE upload_id = ?", (upload_id,))
                conn.execute("DELETE FROM uploaded_questions WHERE upload_id = ?", (upload_id,))
                cur = conn.execute("DELETE FROM pdf_uploads WHERE id = ?", (upload_id,))
                conn.commit()
                if cur.rowcount == 0:
                    return self._send_json(404, {"error": "Upload batch not found."})
            return self._send_json(200, {"ok": True})

        self._send_json(404, {"error": "Endpoint not found"})


def run_server(port: int = 8000):
    init_db()
    server = ThreadingHTTPServer(("127.0.0.1", port), TNPSCHandler)
    print(f"TNPSC Backend Server listening on http://127.0.0.1:{port} (Storage: {STORAGE_MODE}, Base Qs: {BASE_QUESTION_COUNT})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    run_server(int(os.environ.get("TNPSC_PORT", "8000")))
