import os
import sys

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from server import TNPSCHandler  # noqa: E402


class handler(TNPSCHandler):
    """Vercel Python Serverless Function entrypoint."""

    pass
