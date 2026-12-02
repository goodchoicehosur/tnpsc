import io
import os
import re
import zipfile
import logging
from collections import Counter
import pypdf

logging.getLogger("pypdf").setLevel(logging.ERROR)

# ==============================================================================
# 1. COMPLETE BAMINI + PUA -> UNICODE TAMIL DECODER
# ==============================================================================
def pua_to_bamini(text: str) -> str:
    out = []
    for ch in text:
        code = ord(ch)
        if 0xF020 <= code <= 0xF0FF:
            b = bytes([code - 0xF000])
            try:
                out.append(b.decode("cp1252"))
            except Exception:
                out.append(ch)
        else:
            out.append(ch)
    return "".join(out)


PREBASE_TARGETS = {
    "ï": "க", "ô": "ங", "Ä": "ச", "Q": "ஞ", "¦": "ட", "ð": "ண",
    ">": "த", "å": "ந", "Ã": "ப", "\\": "ம", "B": "ய", "«": "ர",
    "é": "ல", "k": "வ", "w": "ழ", "á": "ள", "Å": "ற", "ª": "ன",
    "Û": "ஜ", "Ç": "ஹ", "ú": "ஷ", "v": "ஸ", "−": "ஷ",
}

DIRECT_MAP = {
    "¶": "அ", "g": "ஆ", "Ö": "இ", "<": "ஈ", "~": "ஈ",
    "c": "உ", "C": "ஊ", "»": "ஊ", "¨": "எ", "°": "ஏ",
    "n": "ஐ", "Î": "ஒ", "{": "ஓ", "à": "ஃ",
    "Â": "க்", "º": "ங்", "ß": "ச்", "Þ": "ஞ்", "â": "ட்",
    "õ": "ண்", "Ý": "த்", "Í": "ந்", "©": "ப்", "D": "ம்",
    "F": "ய்", "ì": "ர்", "_": "ல்", "Ë": "வ்", "µ": "ழ்",
    "^": "ள்", "u": "ற்", "[": "ன்", "ü": "ஸ்", "ˆ": "ஜ்", "ë": "ஜ்",
    "„": "ஹ்", "i": "ஷ்",
    "þ": "கி", "E": "சி", "G": "ஞி", "½": "டி", "è": "ணி",
    "]": "தி", "W": "நி", "¸": "பி", "t": "மி", "l": "யி",
    "ö": "ரி", "o": "லி", "s": "வி", "a": "ழி", "¹": "ளி",
    "¤": "றி", "M": "னி", "÷": "ஜி", "´": "ஷி",
    "ÿ": "கீ", "æ": "சீ", "Ï": "டீ", "£": "டீ", "§": "ணீ", "y": "தீ",
    "À": "நீ", "¬": "பீ", "*": "மீ", "X": "யீ", "Z": "ரீ", "Ü": "லீ",
    "T": "வீ", "ê": "ஹீ", "Ú": "ஹீ",
    "z": "கு", "·": "சு", "|": "டு", "b": "ணு", "m": "து",
    "O": "நு", "A": "பு", "x": "மு", "¥": "யு", "ò": "ரு",
    "K": "லு", "¡": "வு", "¿": "ழு", "ø": "ழு", "Ó": "ளு", "®": "று",
    "Ð": "னு",
    "í": "கூ", "ó": "சூ", "ù": "டூ", "#": "தூ", "±": "நூ",
    "¯": "பூ", "J": "மூ", "R": "யூ", "Ô": "ரூ", "Ù": "லூ",
    "Æ": "வூ", "ñ": "ழூ", "û": "னூ", "É": "ஜூ",
    "ï": "க", "ô": "ங", "Ä": "ச", "Q": "ஞ", "¦": "ட", "ð": "ண",
    ">": "த", "å": "ந", "Ã": "ப", "\\": "ம", "B": "ய", "«": "ர",
    "é": "ல", "k": "வ", "w": "ழ", "á": "ள", "Å": "ற", "ª": "ன",
    "Û": "ஜ", "Ç": "ஹ", "v": "ஸ", "ú": "ஷ", "−": "ஷ",
    "V": "ா",
    "Š": "–",
    "‡": "–",
}

BAMINI_HIGH_SET = set(
    "Ø¼ç©ª«®¯±µ¶·¸¹º»½¿ÀÂÃÄÅÆÇËÍÎÐÓÔÖÙÛÜÝÞßàáâåæèéëìíïðñòóôõö÷øùûüþÿŠ−Ú"
)

COMMON_ENGLISH_SHORT = {
    "a", "an", "and", "are", "as", "at", "be", "but", "by", "can", "did", "do",
    "for", "from", "had", "has", "have", "he", "her", "his", "how", "i", "if",
    "in", "into", "is", "it", "its", "may", "my", "no", "not", "of", "on", "one",
    "or", "our", "out", "per", "put", "run", "saw", "say", "she", "so", "sum",
    "than", "that", "the", "their", "them", "then", "there", "these", "they",
    "this", "those", "to", "too", "two", "up", "us", "use", "was", "way", "we",
    "were", "what", "when", "where", "which", "who", "whom", "why", "will", "with",
    "you", "your", "h.c.f", "h.c.f.", "l.c.m", "l.c.m.", "hcf", "lcm", "gst",
    "rbi", "gdp", "hdi", "sdg", "niti", "aayog", "i.e", "e.g", "vs", "rs", "km",
    "cm", "mm", "kg", "gm", "ml", "mg", "sec", "min", "hr", "hrs", "ph", "dna", "rna"
}

IMAGE_DEPENDENT_PATTERNS = [
    r"various positions of a dice",
    r"வெவ்வேறு நிலைகள் காட்சிப்படுத்தப்பட்டுள்ளது",
    r"நான்கு வெவ்வேறு முகங்கள் கொடுக்கப்பட்டுள்ளன",
    r"ஒரு தாயக் கட்டையின் மேல் பரப்பை",
    r"கொடுக்கப்பட்ட படத்தை கவனமாகப் படித்து",
    r"கொடுக்கப்பட்ட படத்தின் படி",
    r"முகத்திற்கு எதிரே உள்ள எழுத்தை",
    r"opposite face of",
    r"mirror image",
    r"water image",
    r"கண்ணாடி பிம்பம்",
    r"நீர் பிம்பம்",
    r"படத்தில் உள்ள முக்கோண",
]

NOISE_PATTERNS = [
    r"TELEGRAM\s*[–-]\s*TAF IAS ACADEMY",
    r"YOUTUBE\s*:\s*TAF IAS ACADEMY",
    r"TAF IAS ACADEMY",
    r"veeraasaithambi",
    r"taftestgrievance",
    r"8778631395",
    r"SPACE FOR ROUGH WORK",
    r"SCAN AND FILL YOUR FEEDBACK",
    r"ARUTPERU[NM]?JOTHI.*TEST",
    r"BATCH TEST",
    r"18,740\+|15,985\+",
    r"g´D∏›>|g«D¸Ý>",
    r"EXPLANATION VIDEO",
    r"R & D TEAM",
    r"^\s*\d{1,2}\s*$",
    r"^\s*ØÃVmÝ>tµ\s*$",
    r"^\s*¶¤sB_\s*/\s*SCIENCE\s*$",
]

TOPIC_TAMIL_MAP = {
    "General Aptitude": "பொது நுண்ணறிவும் திறனறிவும்",
    "Mensuration": "அளவியல் (பரப்பளவு & கனஅளவு)",
    "Problems on Ages": "வயது கணக்குகள்",
    "HCF & LCM": "மீ.பொ.வ & மீ.சி.ம",
    "Time & Distance": "காலம் மற்றும் தூரம்",
    "Simple & Compound Interest": "தனிவட்டி & கூட்டுவட்டி",
    "Ratio & Proportion": "விகிதம் மற்றும் விகிதாச்சாரம்",
    "Number Series": "எண்தொடர் & விடுபட்ட எண்கள்",
    "Percentages": "சதவிகிதம்",
    "Simplification": "சுருக்குதல்",
    "Probability": "நிகழ்தகவு",
    "Indian Polity": "இந்திய அரசியலமைப்பு",
    "History & Culture": "இந்திய வரலாறு & பண்பாடு",
    "Unit 8: Tamil Society & Heritage": "அலகு 8: தமிழ் சமுதாய வரலாறு",
    "Unit 9: Development Administration": "அலகு 9: தமிழக வளர்ச்சி நிர்வாகம்",
    "Indian Economy": "இந்தியப் பொருளாதாரம்",
    "General Science": "பொது அறிவியல்",
    "Geography": "இந்திய மற்றும் தமிழ்நாடு புவியியல்",
    "Current Affairs": "நடப்பு நிகழ்வுகள்",
    "General Studies": "பொது அறிவு",
    "பொதுத்தமிழ்": "பொதுத்தமிழ்",
    "இலக்கணம்": "இலக்கணம்",
    "திருக்குறள்": "திருக்குறள்",
    "பழமொழி & மரபுத்தொடர்": "பழமொழி & மரபுத்தொடர்",
    "இலக்கியம்": "இலக்கியம்",
}


def has_unicode_tamil(s: str) -> bool:
    return any(0x0B80 <= ord(c) <= 0x0BFF for c in s)


def line_has_bamini(line: str) -> bool:
    return any(c in BAMINI_HIGH_SET for c in line)


def decode_bamini_fragment(s: str) -> str:
    s = pua_to_bamini(s)
    # If fragment already uses Unicode Tamil, leave Unicode characters untouched
    if has_unicode_tamil(s) and not line_has_bamini(s):
        return s
    out = []
    i = 0
    n = len(s)
    while i < n:
        ch = s[i]
        if 0x0B80 <= ord(ch) <= 0x0BFF:
            out.append(ch)
            i += 1
            continue
        if ch == "°" and i > 0 and s[i - 1].isdigit():
            out.append("°")
            i += 1
            continue
        if ch == "=":
            has_adj_letter = (i > 0 and not s[i - 1].isspace()) or (i + 1 < n and not s[i + 1].isspace())
            out.append("ஸ்ரீ" if has_adj_letter else "=")
            i += 1
            continue
        if ch == "Ø" and i + 1 < n and s[i + 1] in PREBASE_TARGETS:
            base = PREBASE_TARGETS[s[i + 1]]
            if i + 2 < n and s[i + 2] == "V":
                out.append(base + "ொ")
                i += 3
                continue
            elif i + 2 < n and s[i + 2] == "á":
                out.append(base + "ௌ")
                i += 3
                continue
            else:
                out.append(base + "ெ")
                i += 2
                continue
        elif ch == "¼" and i + 1 < n and s[i + 1] in PREBASE_TARGETS:
            base = PREBASE_TARGETS[s[i + 1]]
            if i + 2 < n and s[i + 2] == "V":
                out.append(base + "ோ")
                i += 3
                continue
            else:
                out.append(base + "ே")
                i += 2
                continue
        elif ch == "ç" and i + 1 < n and s[i + 1] in PREBASE_TARGETS:
            base = PREBASE_TARGETS[s[i + 1]]
            out.append(base + "ை")
            i += 2
            continue
        elif ch in DIRECT_MAP:
            out.append(DIRECT_MAP[ch])
            i += 1
        else:
            out.append(ch)
            i += 1
    return "".join(out)


def token_is_english(tok: str, is_math: bool = False) -> bool:
    clean = tok.strip(".,:;!?()\"'“”‘’-–/₹%")
    if not clean:
        return False
    if has_unicode_tamil(clean):
        return False
    if re.fullmatch(r"\d+([.,/:\-]\d+)*°?", clean):
        return True
    if clean in {"A", "B", "C", "D", "E", "a", "b", "c", "d", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"}:
        return True
    if re.fullmatch(r"(?:i|ii|iii|iv|v|vi|vii|viii)", clean.lower()):
        return True
    if is_math and (re.fullmatch(r"[+\-*/=]?\d*[A-Za-z]\d*", clean) or clean in {"=", "+", "-", "×", "÷"}):
        return True
    if re.fullmatch(r"[A-Z]{2,}[A-Za-z0-9\.\-]*", clean):
        return True
    if re.fullmatch(r"[A-Z][a-z]{2,}(?:['’]s)?", clean):
        return True
    if clean.lower() in COMMON_ENGLISH_SHORT:
        return True
    if re.fullmatch(r"[A-Za-z\-’']+", clean):
        if any(c in clean for c in "defhjpqrv"):
            return True
    return False


def polish_string(s: str) -> str:
    if not s:
        return s
    s = s.replace("Õ", "க்ஷ்")
    s = re.sub(r"\b(\d+)பு\b", r"\1A", s)
    s = s.replace("51A (வ)", "51A (k)").replace("51பு (வ)", "51A (k)")
    s = re.sub(r"\s*v\s+பொது அறிவு வினாக்கள் எடுத்தவர்.*$", "", s)
    s = re.sub(r"\s+பொதுஅறிவு\s*\(", " (", s)
    s = re.sub(r"\s+(?:பொதுத்தமிழ்|பொதுஅறிவு)\s*$", "", s)
    if re.search(r"\d(?:மு|தீ|கு)|\(மு[\+\-]", s):
        s = re.sub(r"(\d*)மு(\d*)", r"\1x\2", s)
        s = re.sub(r"(\d*)தீ(\d*)", r"\1y\2", s)
        s = re.sub(r"(\d*)கு(\d*)", r"\1z\2", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def decode_bamini_line(line: str, is_math: bool = False) -> str:
    norm = pua_to_bamini(line)
    # If already clean Unicode Tamil without Bamini artifacts, keep as Unicode Tamil
    if has_unicode_tamil(norm) and not line_has_bamini(norm):
        return polish_string(re.sub(r"\s+", " ", norm).strip())

    norm = re.sub(r"\s+ØÃVmÝ>tµ\s*$", "", norm)

    def decode_chunk(chunk: str) -> str:
        tokens = re.split(r"(\s+)", chunk)
        res = []
        for tok in tokens:
            if not tok or tok.isspace():
                res.append(tok)
                continue
            m_opt = re.match(r"^([A-D]\))(.*)$", tok)
            if m_opt:
                lbl, rest = m_opt.groups()
                if rest:
                    res.append(lbl + (rest if token_is_english(rest, is_math) else decode_bamini_fragment(rest)))
                else:
                    res.append(lbl)
                continue
            if re.fullmatch(r"(?:[a-d][\.\)]|\d{1,3}[\.\)]|(?:i|ii|iii|iv|v)[\.\)])", tok, re.I):
                res.append(tok)
                continue
            if token_is_english(tok, is_math):
                res.append(tok)
                continue
            if is_math and "=" in tok:
                sub_parts = re.split(r"(=)", tok)
                res.append("".join("=" if sp == "=" else (sp if token_is_english(sp, True) else decode_bamini_fragment(sp)) for sp in sub_parts))
                continue
            res.append(decode_bamini_fragment(tok))
        return "".join(res)

    m_gloss = re.match(r"^(.*?)\s+([–\-Š])\s+([A-Za-z0-9\s,\.\(\)\'\"/%]+)$", norm)
    if m_gloss and line_has_bamini(m_gloss.group(1)) and not line_has_bamini(m_gloss.group(3)):
        rhs = m_gloss.group(3).strip()
        if any(token_is_english(w, is_math) for w in rhs.split()):
            decoded = f"{decode_chunk(m_gloss.group(1))} – {rhs}"
        else:
            decoded = decode_chunk(norm)
    else:
        decoded = decode_chunk(norm)

    decoded = decoded.replace("''", "\"").replace("``", "\"")
    decoded = decoded.replace("மற்றம்", "மற்றும்").replace("உலகeாவிய", "உலகளாவிய")
    return polish_string(decoded)


def is_clean_tamil_text(s: str) -> bool:
    if not s or len(s) < 1:
        return False
    bad_chars = set("Ø¼ç©ª«®¯±µ¶·¸¹º»½¿ÀÂÃÄÅÆÇËÍÎÐÓÔÖÙÛÜÝÞßàáâåæèéëìíïðñòóôõö÷øùûüþÿŠ\\^_|~#")
    if any(ch in bad_chars for ch in s):
        return False
    if any(0xF000 <= ord(ch) <= 0xF8FF for ch in s):
        return False
    if any(0x1D400 <= ord(ch) <= 0x1D7FF for ch in s):
        return False
    if any(ord(ch) < 32 and ch not in "\n\t" for ch in s):
        return False
    if re.search(r"(?:^|\s)[\u0BBE-\u0BCD]", s):
        return False
    if re.search(r"[\u0B80-\u0BFF][A-Za-z]|[A-Za-z][\u0B80-\u0BFF]", s):
        return False
    if has_unicode_tamil(s):
        allowed = {"a", "b", "c", "d", "e", "i", "ii", "iii", "iv", "v", "vi", "in", "is", "of", "to", "at", "on", "by", "or", "an", "as", "if", "no", "so", "be", "di", "do", "km", "cm", "mm", "kg", "gm", "ml", "mg", "ph", "uv", "tv", "un", "uk", "us", "r", "n", "x", "y", "z", "p", "q", "s", "m", "l", "de", "k", "sq"}
        for tok in re.findall(r"\b[a-z]{1,3}\b", s):
            if tok not in allowed:
                return False
    return True


def clean_english_text(s: str) -> str:
    if not s:
        return ""
    s = pua_to_bamini(s)
    s = s.replace("\x00", " ").replace("\u0000", " ")
    return polish_string(s)


def is_clean_english(s: str) -> bool:
    if not s or len(s) < 1:
        return False
    if has_unicode_tamil(s):
        return False
    if any(0x1D400 <= ord(c) <= 0x1D7FF for c in s):
        return False
    if any(ord(c) > 127 and c not in "’“”–—₹°±×÷%'" for c in s):
        return False
    if any(ord(c) < 32 for c in s):
        return False
    return True


def split_side_by_side_match(lines):
    left_lines = []
    right_opts = []
    for line in lines:
        m = re.match(r"^([a-e1-5][\.\)]\s+.*?(?:\s+-\s+|\s+Š\s+|\s{3,}).*?)\s{2,}([A-D]\)\s+.*)$", line)
        if m:
            left_lines.append(m.group(1).strip())
            right_opts.append(m.group(2).strip())
        else:
            left_lines.append(line)
    if right_opts:
        return left_lines + right_opts
    return lines


def extract_cleaned_lines_and_key(pdf_bytes: bytes):
    reader = pypdf.PdfReader(io.BytesIO(pdf_bytes))
    ans_key = {}
    body_lines = []

    for page in reader.pages:
        raw = page.extract_text() or ""
        norm = pua_to_bamini(raw)
        pairs = re.findall(r"\b(\d{1,3})\s*[\.\)\-:]?\s*\(?([A-D])\)?\b", norm)
        is_key_page = (
            ("ANS KEY" in norm.upper() or "ANSWER KEY" in norm.upper() or "ANSWER" in norm.upper())
            and len(pairs) >= 12
        ) or (len(pairs) >= 35 and len(norm.splitlines()) <= 120)

        if is_key_page:
            for qn, let in pairs:
                qi = int(qn)
                if 1 <= qi <= 250 and qi not in ans_key:
                    ans_key[qi] = ord(let) - ord("A")
            continue

        for line in norm.splitlines():
            st = line.strip()
            if not st:
                continue
            if any(re.search(pat, st, re.I) for pat in NOISE_PATTERNS):
                continue
            if re.search(r"(^v\s+Ø¦üâ|R & D TEAM|¼Ãâß Îòº)", st):
                continue
            body_lines.append(st)

    return body_lines, ans_key


def split_into_question_blocks(lines):
    blocks = []
    cur_num = None
    cur_lines = []
    seen_d_option = False

    for line in lines:
        m_q = re.match(r"^(\d{1,3})[\.\)]\s*(.*)$", line)
        if m_q:
            cand_num = int(m_q.group(1))
            is_new_q = False
            if cur_num is None and cand_num == 1:
                is_new_q = True
            elif cur_num is not None:
                if cand_num == cur_num + 1 and (seen_d_option or cand_num > 4):
                    is_new_q = True
                elif seen_d_option and cur_num < cand_num <= cur_num + 5:
                    is_new_q = True

            if is_new_q:
                if cur_num is not None:
                    blocks.append((cur_num, cur_lines))
                cur_num = cand_num
                cur_lines = [m_q.group(2).strip()] if m_q.group(2).strip() else []
                seen_d_option = False
                continue

        if cur_num is not None:
            cur_lines.append(line)
            if re.search(r"(?:^|\s)(?:D\)|\(D\)|D\.)", line):
                seen_d_option = True

    if cur_num is not None:
        blocks.append((cur_num, cur_lines))

    return blocks


def parse_options_from_text(text: str):
    # Support A) B) C) D) and (A) (B) (C) (D)
    m = re.search(
        r"(.*?)(?:^|\s)A\)\s*(.*?)\s+B\)\s*(.*?)\s+C\)\s*(.*?)\s+D\)\s*(.*)$",
        text,
        re.DOTALL,
    )
    if not m:
        m = re.search(
            r"(.*?)(?:^|\s)\(A\)\s*(.*?)\s+\(B\)\s*(.*?)\s+\(C\)\s*(.*?)\s+\(D\)\s*(.*)$",
            text,
            re.DOTALL,
        )
    if not m:
        return None, None
    stem = re.sub(r"\s+", " ", m.group(1)).strip()
    opts = [re.sub(r"\s+", " ", m.group(k)).strip() for k in range(2, 6)]
    if len(stem) < 6 or any(len(o) == 0 or len(o) > 180 for o in opts) or len(set(opts)) < 4:
        return None, None
    if any(re.search(r"(?:^|\s)[A-D]\)", o) for o in opts):
        return None, None
    return stem, opts


def separate_bilingual_lines(q_lines):
    eng_lines = []
    bam_lines = []
    current_mode = None

    for line in q_lines:
        if line_has_bamini(line) or has_unicode_tamil(line):
            current_mode = "bamini"
            bam_lines.append(line)
        else:
            has_eng_words = bool(re.search(r"\b[a-z]{2,}\b", line) and any(token_is_english(w) for w in line.split()))
            if has_eng_words:
                current_mode = "english"
                eng_lines.append(line)
            else:
                if current_mode == "bamini":
                    bam_lines.append(line)
                elif current_mode == "english":
                    eng_lines.append(line)
                else:
                    eng_lines.append(line)
                    bam_lines.append(line)

    eng_lines = split_side_by_side_match(eng_lines)
    bam_lines = split_side_by_side_match(bam_lines)
    return eng_lines, bam_lines


def infer_gs_topic(text_eng: str, default_topic: str) -> str:
    low = text_eng.lower()
    if re.search(r"\b(kamaraj|periyar|annadurai|justice party|dravidian|tamil nadu|reservation|69%|sattanathan|kalvi|pudhumai|hdi|sdg|sipcot|tidel|madras presidency|nanguneri)\b", low):
        if re.search(r"\b(hdi|sdg|scheme|reservation|commission|69%|pension|sipcot|sez|unorganized|five-year|literacy|mortality)\b", low):
            return "Unit 9: Development Administration"
        return "Unit 8: Tamil Society & Heritage"
    if re.search(r"\b(kattabomman|pulithevar|marudhu|vellore|bharathiyar|v\.o\.c|subramaniya siva|vaikom|self-respect|ayothidasar|retamalai)\b", low):
        return "Unit 8: Tamil Society & Heritage"
    if re.search(r"\b(acid|base|vitamin|cell|blood|force|newton|light|sound|electron|atom|chemical|physics|biology|pollination|disease|deficiency|rocket|ethanol|sodium|bismuth)\b", low):
        return "General Science"
    if re.search(r"\b(article|constitution|parliament|lok sabha|rajya sabha|amendment|president|governor|panchayat|fundamental|directive|supreme court|election commission|finance commission|indian penal code)\b", low):
        return "Indian Polity"
    if re.search(r"\b(gandhi|congress|revolt|satyagraha|pact|mission|viceroy|act|swaraj|quit india|dandi|partition|phule|brahmo|arya samaj|indus|gupta|mughal|maurya|plassey)\b", low):
        return "History & Culture"
    if re.search(r"\b(monsoon|river|mountain|cyclone|soil|forest|national park|biosphere|climate|hydrological|plate|planet|latitude|rainfall|northern circars)\b", low):
        return "Geography"
    if re.search(r"\b(gdp|rbi|five year plan|five-year plan|inflation|tax|gst|poverty|fiscal|monetary|banking|census|sector|currency)\b", low):
        return "Indian Economy"
    return default_topic


def infer_maths_topic(text_eng: str) -> str:
    low = text_eng.lower()
    if "hcf" in low or "lcm" in low or "gcd" in low:
        return "HCF & LCM"
    if "simple interest" in low or "compound interest" in low:
        return "Simple & Compound Interest"
    if "ratio" in low or "proportion" in low:
        return "Ratio & Proportion"
    if "percent" in low or "%" in low:
        return "Percentages"
    if "age" in low:
        return "Problems on Ages"
    if "area" in low or "volume" in low or "cylinder" in low or "cone" in low or "sphere" in low or "circle" in low or "rectangle" in low or "square" in low or "perimeter" in low:
        return "Mensuration"
    if "probability" in low or "dice" in low or "coin" in low or "card" in low:
        return "Probability"
    if "series" in low or "sequence" in low:
        return "Number Series"
    if "train" in low or "speed" in low or "distance" in low or "time" in low or "work" in low or "days" in low:
        return "Time & Distance"
    return "General Aptitude"


def infer_tamil_topic(decoded_q: str) -> str:
    if any(k in decoded_q for k in ["பிரித்து", "சேர்த்து", "புணர்ச்சி", "இலக்கண", "வேற்றுமை", "மயங்கொலி", "வலிமிகும்", "வழு", "எதிர்ச்சொல்", "பிறமொழி", "ஓரெழுத்து", "எழுத்து வழக்கு"]):
        return "இலக்கணம்"
    if any(k in decoded_q for k in ["திருக்குறள்", "குறள்", "வள்ளுவர்"]):
        return "திருக்குறள்"
    if any(k in decoded_q for k in ["பழமொழி", "உவமை", "மரபு"]):
        return "பழமொழி & மரபுத்தொடர்"
    if any(k in decoded_q for k in ["சங்க", "புறநானூறு", "அகநானூறு", "பத்துப்பாட்டு", "எட்டுத்தொகை", "சிலப்பதிகாரம்", "மணிமேகலை", "நாலடியார்", "திரிகடுகம்", "சிறுபஞ்சமூலம்", "நான்மணிக்கடிகை"]):
        return "இலக்கியம்"
    return "பொதுத்தமிழ்"


def get_file_tag(norm_name: str) -> str:
    if "INM_TEST_ENGLISH" in norm_name:
        return "inm_en"
    if "INM_TEST" in norm_name:
        return "inm_ta"
    m_sp = re.search(r"SPECIAL_TEST_-?(\d+)", norm_name)
    if m_sp:
        return f"sp{m_sp.group(1)}"
    m_t = re.search(r"ONLINE_TEST_(\d+)", norm_name)
    if m_t:
        return f"t{m_t.group(1)}"
    return re.sub(r"[^a-zA-Z0-9]", "", os.path.splitext(norm_name)[0])[:16].lower() or "pdf"


def make_dedup_key(q_obj: dict) -> str:
    base = q_obj.get("question_english") or q_obj.get("question") or ""
    return re.sub(r"\W+", "", base.lower())[:80]


def _extract_inline_answer(q_lines):
    """Look for inline answer markers like 'Ans: A' or 'Answer: B' in a block."""
    if not q_lines:
        return None, q_lines
    cleaned = list(q_lines)
    ans_idx = None
    pat = r"(?:Ans(?:wer)?|விடை)\s*[:\-–]?\s*\(?([A-D])\)?\.?\s*$"
    for idx in range(len(cleaned) - 1, -1, -1):
        line = cleaned[idx]
        m_ans = re.search(pat, line, re.I)
        if m_ans:
            ans_idx = ord(m_ans.group(1).upper()) - ord("A")
            stripped = line[:m_ans.start()].strip()
            if stripped:
                cleaned[idx] = stripped
            else:
                cleaned.pop(idx)
            break
    return ans_idx, cleaned


def _extract_single_pdf(
    pdf_bytes: bytes,
    pdf_name: str,
    upload_tag: str,
    mode: str,
    default_topic: str,
    seen_stems: set,
    file_index: int = 0,
):
    norm_name = os.path.basename(pdf_name)
    if "AATHIRAI" in norm_name.upper():
        return [], {
            "file": norm_name,
            "blocks": 0,
            "added": 0,
            "duplicates": 0,
            "rejected": 0,
            "note": "Skipped overlapping CorelDraw text layer PDF",
        }

    lines, ans_key = extract_cleaned_lines_and_key(pdf_bytes)
    blocks = split_into_question_blocks(lines)

    # Determine section split mode
    is_pure_tamil_file = mode == "tamil" or (mode == "auto" and ("GENERAL_TAMIL" in norm_name.upper() or "SPECIAL_TEST_-09" in norm_name.upper()))
    is_full_200 = mode == "full_200" or (mode == "auto" and "ONLINE_TEST_" in norm_name.upper())
    is_pure_maths_file = mode == "maths" or (mode == "auto" and "SPECIAL_TEST_-10" in norm_name.upper())
    is_pure_gs_file = mode == "gs"

    default_gs_topic = default_topic.strip() or "General Studies"
    if not default_topic.strip():
        if "SPECIAL_TEST_-01" in norm_name:
            default_gs_topic = "General Science"
        elif "SPECIAL_TEST_-02" in norm_name:
            default_gs_topic = "Geography"
        elif "SPECIAL_TEST_-03" in norm_name or "SPECIAL_TEST_-07" in norm_name:
            default_gs_topic = "Unit 8: Tamil Society & Heritage"
        elif "SPECIAL_TEST_-04" in norm_name or "INM_TEST" in norm_name:
            default_gs_topic = "History & Culture"
        elif "SPECIAL_TEST_-05" in norm_name:
            default_gs_topic = "Indian Polity"
        elif "SPECIAL_TEST_-06" in norm_name:
            default_gs_topic = "Indian Economy"
        elif "SPECIAL_TEST_-08" in norm_name:
            default_gs_topic = "Current Affairs"

    ftag = f"{file_index}_{get_file_tag(norm_name)}"
    added_qs = []
    rejected = 0
    duplicates = 0

    for q_num, raw_q_lines in blocks:
        inline_ans, q_lines = _extract_inline_answer(raw_q_lines)
        if q_num in ans_key:
            ans_idx = ans_key[q_num]
        elif inline_ans is not None:
            ans_idx = inline_ans
        else:
            rejected += 1
            continue

        joined_raw = "\n".join(q_lines)
        if "\x07" in joined_raw or "\ufffd" in joined_raw:
            rejected += 1
            continue

        # Image-dependent rejection check
        if any(re.search(pat, joined_raw, re.I) for pat in IMAGE_DEPENDENT_PATTERNS):
            rejected += 1
            continue

        is_tamil_section = is_pure_tamil_file or (is_full_200 and q_num <= 100)
        is_maths_section = is_pure_maths_file or (is_full_200 and q_num >= 176)

        if is_tamil_section and not is_pure_gs_file:
            tam_lines = split_side_by_side_match(q_lines)
            dec_lines = [decode_bamini_line(l) for l in tam_lines]
            full_dec = " ".join(dec_lines)
            stem, opts = parse_options_from_text(full_dec)
            if not stem or not opts:
                rejected += 1
                continue
            stem = polish_string(stem)
            opts = [polish_string(o) for o in opts]
            if not is_clean_tamil_text(stem) or any(not is_clean_tamil_text(o) for o in opts):
                rejected += 1
                continue
            if not has_unicode_tamil(stem):
                rejected += 1
                continue
            if any(re.search(pat, (stem + " " + " ".join(opts)).lower(), re.I) for pat in IMAGE_DEPENDENT_PATTERNS):
                rejected += 1
                continue

            dedup_key = re.sub(r"\W+", "", stem.lower())[:80]
            if dedup_key in seen_stems:
                duplicates += 1
                continue
            seen_stems.add(dedup_key)

            topic = default_topic.strip() or infer_tamil_topic(stem)
            q_obj = {
                "id": f"up_{upload_tag}_{ftag}_{q_num}",
                "subject": "General Tamil",
                "subject_tamil": "பொதுத்தமிழ்",
                "topic": topic,
                "topic_tamil": TOPIC_TAMIL_MAP.get(topic, topic),
                "question": stem,
                "question_tamil": stem,
                "question_english": "",
                "options": opts,
                "answer_index": ans_idx,
                "explanation": f"சரியான விடை: {opts[ans_idx]}.",
                "explanation_tamil": f"சரியான விடை: {opts[ans_idx]}.",
                "difficulty": "Medium",
                "upload_id": upload_tag,
            }
            added_qs.append(q_obj)
        else:
            eng_lines, bam_lines = separate_bilingual_lines(q_lines)

            eng_stem, eng_opts = None, None
            if eng_lines:
                s_e, o_e = parse_options_from_text(clean_english_text(" ".join(eng_lines)))
                if s_e and o_e and is_clean_english(s_e) and all(is_clean_english(o) for o in o_e):
                    eng_stem, eng_opts = polish_string(s_e), [polish_string(o) for o in o_e]

            tam_stem, tam_opts = None, None
            if bam_lines:
                dec_bam = " ".join(decode_bamini_line(l, is_maths_section) for l in bam_lines)
                s_t, o_t = parse_options_from_text(dec_bam)
                if s_t and o_t:
                    s_t = polish_string(s_t)
                    o_t = [polish_string(o) for o in o_t]
                    if is_clean_tamil_text(s_t) and all(is_clean_tamil_text(o) for o in o_t) and has_unicode_tamil(s_t):
                        tam_stem, tam_opts = s_t, o_t

            if not eng_stem and not tam_stem:
                rejected += 1
                continue

            if eng_stem and re.search(r"\b(is|of|at|equals|value of|area of)\s+(will divide|is equal|the simple|find)\b", eng_stem.lower()):
                rejected += 1
                continue
            if tam_stem and re.search(r"(கூடுதலில்\s+ஆகும்|மதிப்பு\s+எனில்)", tam_stem):
                rejected += 1
                continue

            main_q = tam_stem if tam_stem else eng_stem
            q_tam = tam_stem if tam_stem else ""
            q_eng = eng_stem if eng_stem else ""

            if tam_opts and eng_opts:
                merged_opts = []
                for to, eo in zip(tam_opts, eng_opts):
                    if to.lower() == eo.lower() or re.fullmatch(r"[\d\s,\-\.:%₹]+", to):
                        merged_opts.append(eo)
                    elif len(to) + len(eo) < 75:
                        merged_opts.append(f"{to} ({eo})")
                    else:
                        merged_opts.append(to)
                final_opts = merged_opts
            elif tam_opts:
                final_opts = tam_opts
            else:
                final_opts = eng_opts

            if not final_opts or len(final_opts) != 4 or len(set(final_opts)) < 4 or any(len(o) == 0 for o in final_opts):
                rejected += 1
                continue

            combined_low = f"{main_q} {q_eng} {' '.join(final_opts)}".lower()
            if any(re.search(pat, combined_low, re.I) for pat in IMAGE_DEPENDENT_PATTERNS):
                rejected += 1
                continue

            dedup_key = re.sub(r"\W+", "", (q_eng or main_q).lower())[:80]
            if dedup_key in seen_stems:
                duplicates += 1
                continue
            seen_stems.add(dedup_key)

            if is_maths_section or (not is_pure_gs_file and eng_stem and re.search(r"\b(hcf|lcm|simple interest|compound interest|percentage|ratio|volume of|area of)\b", eng_stem.lower())):
                subj = "Aptitude & Mental Ability"
                subj_ta = "கணிதம் & திறனறிதல்"
                topic = default_topic.strip() or infer_maths_topic(eng_stem or main_q)
            else:
                subj = "General Studies"
                subj_ta = "பொது அறிவு"
                topic = default_topic.strip() or infer_gs_topic(eng_stem or main_q, default_gs_topic)

            topic_ta = TOPIC_TAMIL_MAP.get(topic, topic)
            q_obj = {
                "id": f"up_{upload_tag}_{ftag}_{q_num}",
                "subject": subj,
                "subject_tamil": subj_ta,
                "topic": topic,
                "topic_tamil": topic_ta,
                "question": main_q,
                "question_tamil": q_tam,
                "question_english": q_eng,
                "options": final_opts,
                "answer_index": ans_idx,
                "explanation": f"சரியான விடை: {final_opts[ans_idx]}.",
                "explanation_tamil": f"சரியான விடை: {final_opts[ans_idx]}.",
                "difficulty": "Medium",
                "upload_id": upload_tag,
            }
            added_qs.append(q_obj)

    report = {
        "file": norm_name,
        "blocks": len(blocks),
        "added": len(added_qs),
        "duplicates": duplicates,
        "rejected": rejected,
    }
    return added_qs, report


def extract_uploaded_file(
    file_bytes: bytes,
    filename: str,
    upload_tag: str,
    mode: str = "auto",
    default_topic: str = "",
    existing_dedup_keys: set | None = None,
):
    seen_stems = set(existing_dedup_keys) if existing_dedup_keys else set()
    all_added = []
    file_reports = []
    ext = os.path.splitext(filename.lower())[1]

    if ext == ".zip":
        with zipfile.ZipFile(io.BytesIO(file_bytes), "r") as z:
            seen_zip_names = set()
            pdf_idx = 0
            for info in z.infolist():
                if info.is_dir() or not info.filename.lower().endswith(".pdf"):
                    continue
                norm_name = re.sub(r"\s*\(\d+\)(?=\.pdf$)", "", os.path.basename(info.filename)).lstrip("_")
                if norm_name in seen_zip_names:
                    continue
                seen_zip_names.add(norm_name)
                pdf_bytes = z.read(info.filename)
                qs, rep = _extract_single_pdf(pdf_bytes, norm_name, upload_tag, mode, default_topic, seen_stems, pdf_idx)
                pdf_idx += 1
                all_added.extend(qs)
                file_reports.append(rep)
    elif ext == ".pdf":
        qs, rep = _extract_single_pdf(file_bytes, filename, upload_tag, mode, default_topic, seen_stems)
        all_added.extend(qs)
        file_reports.append(rep)
    else:
        raise ValueError("Unsupported file format. Please upload a .pdf or .zip archive of PDFs.")

    stats = {
        "files_processed": len(file_reports),
        "blocks_found": sum(r["blocks"] for r in file_reports),
        "added": len(all_added),
        "duplicates": sum(r["duplicates"] for r in file_reports),
        "rejected": sum(r["rejected"] for r in file_reports),
        "by_subject": dict(Counter(q["subject"] for q in all_added)),
    }
    return {
        "questions": all_added,
        "stats": stats,
        "file_reports": file_reports,
    }
