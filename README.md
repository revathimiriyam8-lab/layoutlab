# LayoutLab — Editorial Layout Studio

LayoutLab is a creative editorial design studio for building visually engaging layouts, magazine pages, posters, covers, and multi-page publications.

## Features

- Interactive editorial design canvas
- Multi-page document creation
- Magazine and publication templates
- Typography customization
- Grid and column management
- Image placement and resizing
- Shapes and graphic elements
- Layer management
- Cover design workspace
- Reusable design components
- Live layout preview
- Undo and redo
- Export to supported formats including PDF, PNG, SVG, and project JSON

## Technology Stack

- Python
- Flask
- Flask Blueprints
- HTML5
- CSS3
- JavaScript
- Bootstrap 5
- SVG / Canvas
- JSON file-based storage

## Project Structure

```text
LayoutLab/
├── app.py
├── config.py
├── requirements.txt
├── data/
├── blueprints/
│   ├── auth/
│   ├── dashboard/
│   ├── documents/
│   ├── editor/
│   └── templates/
├── templates/
├── static/
│   ├── css/
│   ├── js/
│   └── assets/
└── README.md
```

## Installation

```bash
git clone YOUR_REPOSITORY_URL
cd LayoutLab
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:5000/`.

## Storage

Project information is stored using local JSON files and browser storage. Design exports are generated locally. No database or external API key is required.

## Design Direction

A contemporary editorial aesthetic featuring warm paper backgrounds, dark ink typography, vermilion accents, and structured grid compositions.

## Project Goal

To provide a browser-based creative workspace for designing professional editorial layouts and publications.
