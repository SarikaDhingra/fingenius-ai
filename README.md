# FinGenius AI — Intelligent Personal Financial Advisor

An AI-powered personal finance web app: expense tracking with automatic
categorization, budget planning, spending forecasts, fraud/anomaly
detection, a RAG financial-education chatbot, and downloadable PDF reports.

> This is a decision-support tool, not licensed financial advice.

---

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 18 + Vite + Tailwind CSS + Plotly |
| Backend | FastAPI + SQLAlchemy |
| Database | PostgreSQL |
| ML | scikit-learn (categorization, fraud detection), Prophet (forecasting, with automatic fallback) |
| LLM / RAG | LangChain + ChromaDB + OpenAI (optional — works without a key too) |
| Reports | ReportLab (PDF generation) |
| Deployment | Docker Compose |

## Project structure

```
fingenius-ai/
├── backend/
│   ├── app/
│   │   ├── api/          # FastAPI routers (auth, transactions, dashboard, ...)
│   │   ├── core/         # config, security (JWT/hashing), database session
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic request/response schemas
│   │   ├── ml/           # categorizer, fraud detector, forecaster
│   │   ├── rag/          # chatbot engine + knowledge base (.md files)
│   │   ├── utils/        # CSV parsing, PDF reports, currency formatting
│   │   └── main.py       # app entrypoint
│   ├── seed_demo_data.py # optional: populate a demo account with sample data
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── api/          # axios client
│       ├── components/   # UI primitives, layout, charts
│       ├── context/      # auth state
│       └── pages/        # one file per screen
└── docker-compose.yml
```

---

## Option A — Run with Docker (simplest)

Requires Docker Desktop.

```bash
cd fingenius-ai
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend docs (Swagger): http://localhost:8000/docs
- Postgres runs automatically inside Docker — no local install needed.

Then (in a new terminal, only needs to be done once) seed some demo data so
the dashboard isn't empty on first login:

```bash
docker compose exec backend python seed_demo_data.py
```

Login with **demo@fingenius.ai / demo1234**, or sign up your own account
from the app.

---

## Option B — Run locally in VS Code (no Docker)

### 1. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

You need a Postgres database. Easiest path: run just the Postgres container
from Docker Compose and keep everything else local:

```bash
docker run -d --name fingenius-postgres -p 5432:5432 \
  -e POSTGRES_USER=fingenius -e POSTGRES_PASSWORD=fingenius -e POSTGRES_DB=fingenius \
  postgres:16-alpine
```

No Docker at all? Open `backend/.env` and swap `DATABASE_URL` for the SQLite
line that's already commented in there — zero setup required, good enough
for local development.

Start the API:

```bash
uvicorn app.main:app --reload
```

Optional — seed demo data:

```bash
python seed_demo_data.py
```

The backend is now at **http://localhost:8000** (interactive docs at `/docs`).

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open **http://localhost:5173**.

### In VS Code specifically
Open the `fingenius-ai` folder (not a subfolder) as your workspace — the
included `.vscode/` config gives you:
- Recommended extensions prompt (Python, Tailwind IntelliSense, ESLint, Prettier)
- A ready-made "FastAPI: Backend" debug configuration (press F5 with a
  `backend/.venv` interpreter selected)
- Two integrated terminals side by side: one running `uvicorn`, one running `npm run dev`

---

## The AI/ML features, and what "works out of the box" means

Everything below runs immediately after `pip install -r requirements.txt` —
no API keys required:

- **AI expense categorization** — TF-IDF + Naive Bayes text classifier,
  trained on startup from a seed dataset in `app/ml/training_data.py`.
- **Fraud/anomaly detection** — Isolation Forest scored against each user's
  own transaction history, with a statistical fallback for new accounts
  that don't have enough history yet.
- **Spending forecasting** — uses Prophet if it installed successfully
  (it's a heavier dependency); if not, or if there's too little history,
  it automatically falls back to a trend + weekday-seasonality model built
  on plain pandas/numpy. Either way `/api/predictions/spending` always
  returns a result.
- **AI financial chatbot (RAG)** — retrieves from the markdown knowledge
  base in `app/rag/knowledge_base/` using TF-IDF search and returns the
  most relevant article directly. **This works with zero configuration.**

**To upgrade the chatbot to full LLM-generated answers:** add
`OPENAI_API_KEY=sk-...` to `backend/.env` and restart the backend. It will
automatically switch to retrieving context with ChromaDB and generating a
grounded answer with the LLM — no code changes needed. To use a different
provider (e.g. a local Llama model via Ollama), swap the `ChatOpenAI` call
in `app/rag/engine.py::_answer_with_llm` for your provider's LangChain
chat model.

---

## Feature checklist (spec → implementation)

| Module | Status |
|---|---|
| Auth (JWT, hashed passwords) | ✅ |
| Dashboard | ✅ |
| Expense tracker + CSV bank statement upload | ✅ |
| AI expense categorization | ✅ |
| Budget planner + overspending alerts | ✅ |
| Spending prediction | ✅ (Prophet with automatic fallback) |
| Savings advisor | ✅ |
| Investment education (risk-tolerance based, disclaimed) | ✅ |
| Fraud/anomaly detection | ✅ |
| AI financial chatbot (RAG) | ✅ |
| Credit health dashboard (habits estimate, not a real score) | ✅ |
| Downloadable PDF reports | ✅ |
| Goal-based savings tracker | ✅ (bonus — small enough to include now) |

## Roadmap (Future Enhancements from the spec)

These are intentionally **not** built out in this version — each is a
real, multi-day feature on its own (device permissions, external provider
accounts, native mobile tooling, etc.), not something to fake with a stub.
Noting where to start when you're ready to build them:

- **OCR for receipts/invoices** — `POST /api/reports/ocr-receipt` exists as
  a wired-but-unimplemented endpoint; plug in Tesseract (free/local) or a
  cloud OCR API (Google Vision, AWS Textract) and map extracted fields to
  `TransactionCreate`.
- **Voice-based expense logging** — Web Speech API on the frontend → send
  transcribed text to the existing `/transactions/categorize-preview` flow.
- **Family budget sharing** — needs a `household_id` on `User` and
  permission checks across the existing routers.
- **Multi-currency support** — `User.currency` already exists per-user;
  full support needs live FX rates and per-transaction currency fields.
- **Bank/UPI integration** — requires Account Aggregator (India) or Plaid
  (US) partnership and consent flows; the CSV importer is the manual-entry
  equivalent in the meantime.
- **Personalized education paths, mobile app, real-time notifications,
  portfolio analytics** — natural next projects once the core app has
  real users and data to personalize against.

---

## Notes on the demo/seed data

`backend/seed_demo_data.py` creates a demo account with ~4 months of
realistic, randomly-generated transactions (including two intentional
anomalies so you can see the fraud detector catch something immediately).
It's meant for trying the app out, not as a fixture for tests.

## Disclaimers baked into the product

The UI and API responses for investment education, credit health, and the
chatbot all carry explicit "this is educational, not personalized advice"
disclaimers, per the original spec — these are intentional and shouldn't be
removed if you extend the app.
