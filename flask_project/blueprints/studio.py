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


@studio_bp.route("/editor/<pub_id>")
@login_required
def editor(pub_id: str):
    uid = session["user_id"]
    pubs = read_json(FILES["publications"], [])
    pub = next((p for p in pubs if p["id"] == pub_id and p["user_id"] == uid), None)
    if not pub:
        abort(404)
    pages = sorted(
        [pg for pg in read_json(FILES["pages"], []) if pg["publication_id"] == pub_id],
        key=lambda x: x["order"],
    )
    elements = [el for el in read_json(FILES["elements"], []) if el["publication_id"] == pub_id]
    return render_template("editor.html", publication=pub, pages=pages, elements=elements)


@studio_bp.route("/api/publications/<pub_id>/save", methods=["POST"])
@login_required
def save_publication(pub_id: str):
    uid = session["user_id"]
    pubs = read_json(FILES["publications"], [])
    pub = next((p for p in pubs if p["id"] == pub_id and p["user_id"] == uid), None)
    if not pub:
        return jsonify({"error": "Not found"}), 404

    payload = request.get_json(silent=True) or {}
    if "title" in payload:
        pub["title"] = str(payload["title"])[:120]
    pub["updated_at"] = _now()
    write_json(FILES["publications"], pubs)

    if "pages" in payload and isinstance(payload["pages"], list):
        others = [pg for pg in read_json(FILES["pages"], []) if pg["publication_id"] != pub_id]
        write_json(FILES["pages"], others + payload["pages"])

    if "elements" in payload and isinstance(payload["elements"], list):
        others = [el for el in read_json(FILES["elements"], []) if el["publication_id"] != pub_id]
        write_json(FILES["elements"], others + payload["elements"])

    return jsonify({"saved_at": pub["updated_at"]})


@studio_bp.route("/api/publications/<pub_id>/export-pdf")
@login_required
def export_pdf(pub_id: str):
    uid = session["user_id"]
    pubs = read_json(FILES["publications"], [])
    pub = next((p for p in pubs if p["id"] == pub_id and p["user_id"] == uid), None)
    if not pub:
        abort(404)

    pages = sorted(
        [pg for pg in read_json(FILES["pages"], []) if pg["publication_id"] == pub_id],
        key=lambda x: x["order"],
    )
    elements = [el for el in read_json(FILES["elements"], []) if el["publication_id"] == pub_id]

    buf = io.BytesIO()
    first = pages[0] if pages else {"width": 595, "height": 842}
    c = pdf_canvas.Canvas(buf, pagesize=(first["width"], first["height"]))

    for pg in pages:
        c.setPageSize((pg["width"], pg["height"]))
        c.setFillColor(pg.get("background_color", "#E9E4DA"))
        c.rect(0, 0, pg["width"], pg["height"], fill=1, stroke=0)

        for el in [e for e in elements if e["page_id"] == pg["id"]]:
            y_pdf = pg["height"] - el.get("y", 0) - el.get("font_size", 16)
            if el.get("type") in ("heading", "text"):
                c.setFillColor(el.get("color", "#24231F"))
                c.setFont("Helvetica-Bold" if el["type"] == "heading" else "Helvetica", el.get("font_size", 14))
                c.drawString(el.get("x", 40), y_pdf, str(el.get("content", "")))
            elif el.get("type") == "shape":
                c.setFillColor(el.get("color", "#D6533D"))
                c.rect(el.get("x", 40), pg["height"] - el.get("y", 0) - el.get("height", 80), el.get("width", 120), el.get("height", 80), fill=1, stroke=0)
        c.showPage()

    c.save()
    buf.seek(0)
    return send_file(buf, mimetype="application/pdf", as_attachment=True, download_name=f"{pub_id}.pdf")


@studio_bp.route("/api/assets/upload", methods=["POST"])
@login_required
def upload_asset():
    file = request.files.get("file")
    if not file or not file.filename:
        return jsonify({"error": "No image provided"}), 400
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTS:
        return jsonify({"error": "Unsupported image format"}), 400
    safe_name = f"{uuid.uuid4().hex}{ext}"
    file.save(UPLOADS_DIR / safe_name)
    return jsonify({"url": f"/uploads/{safe_name}", "name": file.filename}), 201
