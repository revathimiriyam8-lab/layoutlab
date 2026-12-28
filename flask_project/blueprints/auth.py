import uuid
from datetime import datetime, timezone
from flask import Blueprint, flash, redirect, render_template, request, session, url_for
from werkzeug.security import check_password_hash, generate_password_hash
from storage import FILES, read_json, write_json

auth_bp = Blueprint("auth", __name__)


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


@auth_bp.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        name = request.form.get("name", "").strip()
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")
        studio = request.form.get("studio_name", "").strip() or "Editorial Studio"

        if len(name) < 2 or "@" not in email or len(password) < 8:
            flash("Enter your name, a valid email, and a password of at least 8 characters.", "danger")
            return render_template("auth.html", mode="register")

        users = read_json(FILES["users"], [])
        if any(u["email"] == email for u in users):
            flash("An account with that email already exists.", "danger")
            return render_template("auth.html", mode="register")

        uid = f"usr-{uuid.uuid4().hex[:12]}"
        user = {
            "id": uid,
            "name": name,
            "email": email,
            "studio_name": studio,
            "password_hash": generate_password_hash(password),
            "created_at": _now(),
        }
        users.append(user)
        write_json(FILES["users"], users)

        session["user_id"] = uid
        flash("Workspace created.", "success")
        return redirect(url_for("studio.dashboard"))

    return render_template("auth.html", mode="register")


@auth_bp.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")
        users = read_json(FILES["users"], [])
        user = next((u for u in users if u["email"] == email), None)
        if not user or not check_password_hash(user["password_hash"], password):
            flash("Invalid email or password.", "danger")
            return render_template("auth.html", mode="login")
        session["user_id"] = user["id"]
        return redirect(url_for("studio.dashboard"))
    return render_template("auth.html", mode="login")


@auth_bp.route("/logout", methods=["POST"])
def logout():
    session.clear()
    return redirect(url_for("studio.landing"))
