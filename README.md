# KSP AI — Criminal Intelligence Platform

> Karnataka State Police AI-powered multi-agent criminal intelligence system with knowledge graph visualization.

![Tech Stack](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat-square)
![Frontend](https://img.shields.io/badge/Frontend-Three.js%20%7C%20Tailwind-06B6D4?style=flat-square)
![AI](https://img.shields.io/badge/AI-LangChain%20%7C%20Groq-FFD700?style=flat-square)

---

## 🚀 Quick Start

### Step 1 — Start the Backend

```bash
# From the project root:
cd KSP_bot
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

Verify the backend is running by visiting: [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)

### Step 2 — Open the Frontend

Open `frontend/index.html` directly in your browser:

```
KSP_bot/frontend/index.html
```

Or serve it with any local HTTP server:

```bash
# Using Python
cd frontend
python -m http.server 5500

# Then open http://localhost:5500
```

---

## 🏗️ Project Structure

```
KSP_bot/
├── backend/
│   ├── main.py              # FastAPI app (POST /chat, GET /health)
│   ├── agents/               # Multi-agent routing & execution
│   │   ├── router_agent.py
│   │   ├── sql_agent.py
│   │   ├── vector_agent.py
│   │   └── general_agent.py
│   └── data/                 # SQLite DB + ChromaDB vector store
├── frontend/
│   ├── index.html            # UI — Two-column layout
│   ├── scene.js              # Three.js 3D knowledge graph
│   └── app.js                # Chat logic + Markdown rendering
├── requirements.txt
└── README.md
```

---

## 🎨 Design

| Element          | Color                                 |
| ---------------- | ------------------------------------- |
| Background       | Deep Navy `#001f3f`                   |
| Primary Accent   | Neon Cyan `#00f2ff`                   |
| Secondary Accent | Gold `#FFD700`                        |
| UI Style         | Glassmorphism + glow effects          |

---

## 📡 API Reference

| Method | Endpoint  | Body                    | Response              |
| ------ | --------- | ----------------------- | --------------------- |
| GET    | `/health` | —                       | `{ "status": "..." }` |
| POST   | `/chat`   | `{ "message": "..." }` | `{ "response": "..." }` |

---

## 🛠️ Tech Stack

- **Backend**: FastAPI + Uvicorn
- **AI/ML**: LangChain, Groq LLM, ChromaDB, Sentence Transformers
- **Frontend**: HTML5, Tailwind CSS, Three.js, marked.js
- **Database**: SQLite (structured records) + ChromaDB (vector embeddings)
