# LayoutLab — Editorial Layout Studio (Flask Edition)

**Tagline:** Design Stories. Shape Perspectives.

## Overview

This directory contains the standalone **Python + Flask + Blueprints + Bootstrap 5** edition of **LayoutLab** using local JSON file persistence and local image uploads — zero database, zero external APIs, and zero API keys required.

## Windows CMD Quickstart

```cmd
cd flask_project
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:5000` in your browser.

## Project Structure

- `app.py` — Flask app factory, Blueprint registration, session settings, upload route, 404 handler.
- `storage.py` — Safe atomic JSON persistence (`users.json`, `publications.json`, `pages.json`, `elements.json`, `templates.json`, `assets.json`, `preferences.json`) with automatic `.bak` backups and recovery.
- `blueprints/auth.py` — Registration, login, logout, password hashing (`werkzeug.security`), Flask sessions.
- `blueprints/studio.py` — Landing page, protected dashboard, publication creation, visual editor, JSON save API, local image uploads, and multi page PDF export (`reportlab`).
- `templates/` — Bootstrap 5 Jinja2 templates (`base.html`, `landing.html`, `auth.html`, `dashboard.html`, `editor.html`, `404.html`).
- `static/styles.css` — Print inspired Swiss editorial tokens (Paper `#E9E4DA`, Ink `#24231F`, Vermilion `#D6533D`, Stone `#AAA69D`, Manrope).

## Design Tokens

- Paper `#E9E4DA`
- Ink `#24231F`
- Vermilion `#D6533D`
- Stone `#AAA69D`
- Typeface: Manrope
