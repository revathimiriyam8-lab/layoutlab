import io
import os
import uuid
from datetime import datetime, timezone
from functools import wraps
from flask import Blueprint, abort, jsonify, redirect, render_template, request, send_file, session, url_for
from reportlab.pdfgen import canvas as pdf_canvas
from storage import FILES, UPLOADS_DIR, read_json, write_json

studio_bp = Blueprint("studio", __name__)
ALLOWED_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not session.get("user_id"):
            if request.path.startswith("/api/"):
                return jsonify({"error": "Authentication required"}), 401
            return redirect(url_for("auth.login"))
        return fn(*args, **kwargs)

    return wrapper


@studio_bp.route("/")
def landing():
    return render_template("landing.html")


@studio_bp.route("/dashboard")
@login_required
def dashboard():
    uid = session["user_id"]
    pubs = [p for p in read_json(FILES["publications"], []) if p["user_id"] == uid]
    pages = read_json(FILES["pages"], [])
    for p in pubs:
        p["page_count"] = len([pg for pg in pages if pg["publication_id"] == p["id"]])
    return render_template("dashboard.html", publications=pubs)


@studio_bp.route("/publications/new", methods=["POST"])
@login_required
def create_publication():
    uid = session["user_id"]
    title = request.form.get("title", "Untitled Edition").strip() or "Untitled Edition"
    category = request.form.get("category", "Magazine")
    ts = _now()
    pub_id = f"pub-{uuid.uuid4().hex[:12]}"
    pg_id = f"pg-{uuid.uuid4().hex[:12]}"

    pubs = read_json(FILES["publications"], [])
    pages = read_json(FILES["pages"], [])
    elements = read_json(FILES["elements"], [])

    pubs.insert(0, {
        "id": pub_id,
        "user_id": uid,
        "title": title,
        "category": category,
        "created_at": ts,
        "updated_at": ts,
    })
    pages.append({
        "id": pg_id,
        "publication_id": pub_id,
        "name": "Cover",
        "order": 0,
        "width": 595,
        "height": 842,
        "background_color": "#E9E4DA",
        "columns": 6,
        "gutter": 16,
        "margin": 40,
    })
    elements.append({
        "id": f"el-{uuid.uuid4().hex[:12]}",
        "publication_id": pub_id,
        "page_id": pg_id,
        "type": "heading",
        "x": 40,
        "y": 72,
        "width": 515,
        "height": 90,
        "content": title,
        "font_size": 48,
        "color": "#24231F",
    })

    write_json(FILES["publications"], pubs)
    write_json(FILES["pages"], pages)
    write_json(FILES["elements"], elements)
    return redirect(url_for("studio.editor", pub_id=pub_id))
