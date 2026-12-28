import json
import os
import shutil
import threading
from pathlib import Path
from typing import Any

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
BACKUP_DIR = DATA_DIR / "backups"
UPLOADS_DIR = BASE_DIR / "uploads"

_LOCK = threading.Lock()


def ensure_dirs() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)


def _safe_path(base: Path, filename: str) -> Path:
    cleaned = os.path.basename(filename)
    resolved = (base / cleaned).resolve()
    if not str(resolved).startswith(str(base.resolve()) + os.sep):
        raise ValueError("Invalid filename")
    return resolved


def read_json(filename: str, fallback: Any) -> Any:
    ensure_dirs()
    path = _safe_path(DATA_DIR, filename)
    backup = _safe_path(BACKUP_DIR, f"{filename}.bak")
    try:
        if not path.exists():
            write_json(filename, fallback)
            return fallback
        text = path.read_text(encoding="utf-8")
        if not text.strip():
            raise ValueError("Empty JSON file")
        return json.loads(text)
    except Exception:
        if backup.exists():
            try:
                recovered = json.loads(backup.read_text(encoding="utf-8"))
                write_json(filename, recovered)
                return recovered
            except Exception:
                pass
        write_json(filename, fallback)
        return fallback


def write_json(filename: str, data: Any) -> None:
    ensure_dirs()
    path = _safe_path(DATA_DIR, filename)
    backup = _safe_path(BACKUP_DIR, f"{filename}.bak")
    tmp = _safe_path(DATA_DIR, f"{filename}.{os.getpid()}.tmp")
    with _LOCK:
        if path.exists():
            try:
                shutil.copy2(path, backup)
            except OSError:
                pass
        tmp.write_text(json.dumps(data, indent=2), encoding="utf-8")
        os.replace(tmp, path)


FILES = {
    "users": "users.json",
    "publications": "publications.json",
    "pages": "pages.json",
    "elements": "elements.json",
    "templates": "templates.json",
    "assets": "assets.json",
    "preferences": "preferences.json",
}
