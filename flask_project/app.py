import os
import secrets
from flask import Flask, send_from_directory, render_template, session
from storage import ensure_dirs, UPLOADS_DIR, read_json, FILES
from blueprints.auth import auth_bp
from blueprints.studio import studio_bp


def create_app() -> Flask:
    ensure_dirs()
    app = Flask(__name__)
    app.secret_key = os.environ.get("FLASK_SECRET_KEY") or secrets.token_hex(32)
    app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024
    app.config["SESSION_COOKIE_HTTPONLY"] = True
    app.config["SESSION_COOKIE_SAMESITE"] = "Lax"

    app.register_blueprint(auth_bp)
    app.register_blueprint(studio_bp)

    @app.route("/uploads/<path:filename>")
    def serve_upload(filename: str):
        safe = os.path.basename(filename)
        return send_from_directory(UPLOADS_DIR, safe)

    @app.errorhandler(404)
    def page_not_found(_err):
        return render_template("404.html"), 404

    @app.context_processor
    def inject_user():
        uid = session.get("user_id")
        if not uid:
            return {"current_user": None}
        users = read_json(FILES["users"], [])
        found = next((u for u in users if u["id"] == uid), None)
        return {"current_user": found}

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    app.run(host="127.0.0.1", port=port, debug=True)
