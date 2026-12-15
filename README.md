# 2048 Studio — Real-Time Event-Driven Web Application (ASGI + SSE)

![Python](https://img.shields.io/badge/python-3.12+-blue.svg)
![Django](https://img.shields.io/badge/Django-6.x_ASGI-092E20.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg)
![Daphne](https://img.shields.io/badge/Server-Daphne_ASGI-purple.svg)

A full-stack asynchronous web application implementing a customizable **2048** game platform with a **real-time live leaderboard** streamed via **Server-Sent Events (SSE)** over **Django ASGI (Daphne)**.

## Architecture & Engineering Highlights

```mermaid
flowchart LR
    TS["TypeScript Frontend<br/>GameEngine + GameManager"] -- "POST /api/scores/save/<br/>(JSON + CSRF Token)" --> DJ["Django ASGI Backend<br/>(Daphne)"]
    DJ -- "Async ORM Query<br/>Composite Index (level, -points)" --> DB[("SQLite / Relational DB")]
    DJ -- "GET /api/leaderboard/:id/<br/>text/event-stream (SSE + keepalive)" --> TS
```

- **Decoupled TypeScript Frontend (`game.ts`):** Pure game logic (`GameEngine` using matrix transpose/reverse transforms for grid-agnostic $N \times N$ movement) cleanly separated from DOM rendering and network integration (`GameManager`).
- **Real-Time Streaming via SSE (`views.py`):** Asynchronous Django view (`StreamingHttpResponse` with `text/event-stream`) running on **Daphne ASGI**, using `sync_to_async` ORM queries, change detection (pushes payloads only on leaderboard updates), and `: keepalive` heartbeats with `X-Accel-Buffering: no`.
- **Database Optimization (`models.py`):** Composite index `Index(fields=['level', '-points'])` + `select_related('user')` to avoid N+1 queries on Top-5 leaderboard lookups.
- **Security & Auth:** Django session authentication (`login`, `logout`, `register`), `@login_required` + `@require_POST` API guards, and CSRF token propagation via `<meta name="csrf-token">`.
- **Dynamic Level Management:** Configurable grid dimensions ($N \times N$) and target scores managed through Django Admin.

## Project Structure

```text
├── game_core/
│   ├── asgi.py                 # ASGI entrypoint (Daphne)
│   ├── settings.py             # Django & Daphne configuration
│   └── urls.py                 # Root URL routing
├── gameapp/
│   ├── models.py               # Level & Score models with composite index
│   ├── views.py                # Auth, REST score API & async SSE stream
│   ├── urls.py                 # App & API endpoints
│   ├── admin.py                # Level & Score admin views
│   ├── templates/gameapp/      # Django HTML templates
│   └── static/gameapp/
│       ├── ts/game.ts          # Strongly typed TypeScript source
│       ├── js/                 # Compiled ES module output
│       └── css/styles.css      # Responsive styling & live pulse indicator
├── manage.py
├── pyproject.toml
└── tsconfig.json
```

## Quick Start

### 1. Clone & Install Python Dependencies
```bash
git clone https://github.com/Pavelpuff/2048-asgi.git
cd 2048-asgi

uv sync
# Or alternatively:
# uv venv && source .venv/bin/activate && uv pip install -r requirements.txt
```

### 2. Compile TypeScript (Optional — compiled JS included)
```bash
npm install
npx tsc
```

### 3. Run Migrations & Create an Admin Account
```bash
uv run python manage.py migrate
uv run python manage.py createsuperuser
```

### 4. Start the ASGI Server (Daphne)
```bash
uv run python manage.py runserver
# Or explicitly with Daphne:
# uv run daphne -p 8000 game_core.asgi:application
```

Open `http://127.0.0.1:8000/admin/` to create one or more `Level` entries (e.g., `Classic 4x4`, target `2048`), then visit `http://127.0.0.1:8000/` to play and watch the live SSE leaderboard update in real time.