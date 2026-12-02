import os
import sqlite3
import ssl
import threading
from urllib.parse import parse_qs, unquote, urlparse

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))

POSTGRES_URL = (
    os.environ.get("POSTGRES_URL")
    or os.environ.get("DATABASE_URL")
    or os.environ.get("POSTGRES_URL_NON_POOLING")
    or ""
).strip()

IS_VERCEL = bool(os.environ.get("VERCEL") or os.environ.get("VERCEL_ENV"))
IS_POSTGRES = POSTGRES_URL.startswith(("postgres://", "postgresql://"))

if IS_POSTGRES:
    STORAGE_MODE = "postgres"
elif IS_VERCEL:
    STORAGE_MODE = "sqlite-ephemeral"
    SQLITE_PATH = "/tmp/tnpsc.db"
else:
    STORAGE_MODE = "sqlite-local"
    SQLITE_PATH = os.path.join(BACKEND_DIR, "tnpsc.db")

_INIT_LOCK = threading.Lock()
_DB_READY = False


def _parse_pg_params(url: str) -> dict:
    parsed = urlparse(url)
    qs = parse_qs(parsed.query)
    sslmode = (qs.get("sslmode", [""])[0] or "").lower()
    host = parsed.hostname or "localhost"
    kwargs = {
        "user": unquote(parsed.username or "postgres"),
        "password": unquote(parsed.password or ""),
        "host": host,
        "port": parsed.port or 5432,
        "database": (parsed.path or "/postgres").lstrip("/") or "postgres",
    }
    if sslmode == "disable" or host in ("localhost", "127.0.0.1"):
        kwargs["ssl_context"] = None
    else:
        ctx = ssl.create_default_context()
        if sslmode in ("", "require", "prefer", "allow"):
            ctx.check_hostname = False
            ctx.verify_mode = ssl.CERT_NONE
        kwargs["ssl_context"] = ctx
    return kwargs


class DBConnection:
    """Unified DB connection wrapper supporting both SQLite and PostgreSQL (pg8000)."""

    def __init__(self):
        if IS_POSTGRES:
            import pg8000.dbapi  # type: ignore

            self._pg = True
            self._conn = pg8000.dbapi.connect(**_parse_pg_params(POSTGRES_URL))
        else:
            self._pg = False
            self._conn = sqlite3.connect(SQLITE_PATH, timeout=15.0)
            self._conn.row_factory = sqlite3.Row
            self._conn.execute("PRAGMA journal_mode=WAL")
            self._conn.execute("PRAGMA foreign_keys=ON")

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        if exc_type:
            try:
                self._conn.rollback()
            except Exception:
                pass
        try:
            self._conn.close()
        except Exception:
            pass

    def _prep_sql(self, sql: str) -> str:
        if self._pg:
            return sql.replace("?", "%s")
        return sql

    def _to_dicts(self, cursor, rows):
        if not self._pg:
            return [dict(r) for r in rows]
        cols = [d[0] for d in cursor.description] if cursor.description else []
        return [dict(zip(cols, r)) for r in rows]

    def execute(self, sql: str, params: tuple = ()):
        cur = self._conn.cursor()
        cur.execute(self._prep_sql(sql), params)
        return cur

    def fetchone(self, sql: str, params: tuple = ()) -> dict | None:
        cur = self.execute(sql, params)
        row = cur.fetchone()
        if row is None:
            return None
        return self._to_dicts(cur, [row])[0]

    def fetchall(self, sql: str, params: tuple = ()) -> list[dict]:
        cur = self.execute(sql, params)
        rows = cur.fetchall()
        return self._to_dicts(cur, rows)

    def insert_and_get_id(self, sql: str, params: tuple = ()) -> int:
        if self._pg:
            cur = self.execute(f"{sql} RETURNING id", params)
            return int(cur.fetchone()[0])
        cur = self.execute(sql, params)
        return int(cur.lastrowid)

    def upsert_attempt(self, params: tuple) -> None:
        if self._pg:
            self.execute(
                """
                INSERT INTO exam_attempts (
                    id, user_id, room_id, room_title, room_title_tamil, date,
                    total_questions, score, correct_count, incorrect_count, skipped_count,
                    accuracy, time_spent_seconds, attempt_json, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (id) DO UPDATE SET
                    score = EXCLUDED.score,
                    correct_count = EXCLUDED.correct_count,
                    incorrect_count = EXCLUDED.incorrect_count,
                    skipped_count = EXCLUDED.skipped_count,
                    accuracy = EXCLUDED.accuracy,
                    time_spent_seconds = EXCLUDED.time_spent_seconds,
                    attempt_json = EXCLUDED.attempt_json
                """,
                params,
            )
        else:
            self.execute(
                """
                INSERT OR REPLACE INTO exam_attempts (
                    id, user_id, room_id, room_title, room_title_tamil, date,
                    total_questions, score, correct_count, incorrect_count, skipped_count,
                    accuracy, time_spent_seconds, attempt_json, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                params,
            )

    def commit(self):
        self._conn.commit()


def create_schema(conn: DBConnection):
    if IS_POSTGRES:
        stmts = [
            """
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                username TEXT UNIQUE NOT NULL,
                full_name TEXT NOT NULL,
                email TEXT DEFAULT '',
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'user',
                is_active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL,
                last_login TEXT DEFAULT ''
            )
            """,
            """
            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL
            )
            """,
            """
            CREATE TABLE IF NOT EXISTS user_state (
                user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                study_targets_json TEXT NOT NULL,
                starred_ids_json TEXT NOT NULL DEFAULT '[]',
                custom_rooms_json TEXT NOT NULL DEFAULT '[]'
            )
            """,
            """
            CREATE TABLE IF NOT EXISTS exam_attempts (
                id TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                room_id TEXT NOT NULL,
                room_title TEXT NOT NULL,
                room_title_tamil TEXT NOT NULL,
                date TEXT NOT NULL,
                total_questions INTEGER NOT NULL,
                score INTEGER NOT NULL,
                correct_count INTEGER NOT NULL,
                incorrect_count INTEGER NOT NULL,
                skipped_count INTEGER NOT NULL,
                accuracy DOUBLE PRECISION NOT NULL,
                time_spent_seconds INTEGER NOT NULL,
                attempt_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """,
            """
            CREATE TABLE IF NOT EXISTS pdf_uploads (
                id TEXT PRIMARY KEY,
                filename TEXT NOT NULL,
                mode TEXT NOT NULL,
                default_topic TEXT DEFAULT '',
                uploaded_by INTEGER NOT NULL,
                uploaded_by_name TEXT NOT NULL,
                files_processed INTEGER NOT NULL,
                blocks_found INTEGER NOT NULL,
                added_count INTEGER NOT NULL,
                duplicate_count INTEGER NOT NULL,
                rejected_count INTEGER NOT NULL,
                by_subject_json TEXT NOT NULL,
                file_reports_json TEXT NOT NULL,
                room_id TEXT DEFAULT '',
                created_at TEXT NOT NULL
            )
            """,
            """
            CREATE TABLE IF NOT EXISTS uploaded_questions (
                id TEXT PRIMARY KEY,
                upload_id TEXT NOT NULL REFERENCES pdf_uploads(id) ON DELETE CASCADE,
                subject TEXT NOT NULL,
                topic TEXT NOT NULL,
                question_json TEXT NOT NULL,
                dedup_key TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """,
            """
            CREATE TABLE IF NOT EXISTS shared_rooms (
                id TEXT PRIMARY KEY,
                upload_id TEXT DEFAULT '',
                room_json TEXT NOT NULL,
                created_by INTEGER NOT NULL,
                created_at TEXT NOT NULL
            )
            """,
        ]
        for s in stmts:
            conn.execute(s)
    else:
        conn._conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                full_name TEXT NOT NULL,
                email TEXT DEFAULT '',
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'user',
                is_active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL,
                last_login TEXT DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS user_state (
                user_id INTEGER PRIMARY KEY,
                study_targets_json TEXT NOT NULL,
                starred_ids_json TEXT NOT NULL DEFAULT '[]',
                custom_rooms_json TEXT NOT NULL DEFAULT '[]',
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS exam_attempts (
                id TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                room_id TEXT NOT NULL,
                room_title TEXT NOT NULL,
                room_title_tamil TEXT NOT NULL,
                date TEXT NOT NULL,
                total_questions INTEGER NOT NULL,
                score INTEGER NOT NULL,
                correct_count INTEGER NOT NULL,
                incorrect_count INTEGER NOT NULL,
                skipped_count INTEGER NOT NULL,
                accuracy REAL NOT NULL,
                time_spent_seconds INTEGER NOT NULL,
                attempt_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS pdf_uploads (
                id TEXT PRIMARY KEY,
                filename TEXT NOT NULL,
                mode TEXT NOT NULL,
                default_topic TEXT DEFAULT '',
                uploaded_by INTEGER NOT NULL,
                uploaded_by_name TEXT NOT NULL,
                files_processed INTEGER NOT NULL,
                blocks_found INTEGER NOT NULL,
                added_count INTEGER NOT NULL,
                duplicate_count INTEGER NOT NULL,
                rejected_count INTEGER NOT NULL,
                by_subject_json TEXT NOT NULL,
                file_reports_json TEXT NOT NULL,
                room_id TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS uploaded_questions (
                id TEXT PRIMARY KEY,
                upload_id TEXT NOT NULL,
                subject TEXT NOT NULL,
                topic TEXT NOT NULL,
                question_json TEXT NOT NULL,
                dedup_key TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (upload_id) REFERENCES pdf_uploads(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS shared_rooms (
                id TEXT PRIMARY KEY,
                upload_id TEXT DEFAULT '',
                room_json TEXT NOT NULL,
                created_by INTEGER NOT NULL,
                created_at TEXT NOT NULL
            );
            """
        )


def ensure_db_ready(seed_fn):
    global _DB_READY
    if _DB_READY:
        return
    with _INIT_LOCK:
        if _DB_READY:
            return
        with DBConnection() as conn:
            create_schema(conn)
            seed_fn(conn)
            conn.commit()
        _DB_READY = True
