# Freight-AI

Freight-AI is a React + FastAPI + MongoDB freight operations application.

## Current capabilities

- Email/password registration and JWT login (shipper and carrier roles).
- Shipment register: create, edit, search, filter, update status, and delete.
- Operations dashboard with shipment status, route and cargo-weight summaries.
- Marketplace load board:
  - Shippers can publish eligible shipments with an optional asking rate.
  - Carriers can browse open loads and book them.
  - Users can review their published loads and bookings.
  - A shipment cannot be listed more than once while its listing is Open or Booked.
- Operational forecast page with transparent, rule-based signals calculated from saved shipment statuses and cargo weights.

**Forecasting note:** this release does not contain a trained machine-learning model, live GPS tracking, external carrier integrations, or route-distance calculations. Forecast indicators are descriptive heuristics based on the records entered into the application. Marketplace bookings are an in-app workflow, not a payment or legally binding carrier contract.

## Requirements

- Node.js 20.19+ or 22.12+
- Python 3.10+
- MongoDB Atlas or a local MongoDB instance

## Backend setup (Windows PowerShell)

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
notepad .env
uvicorn main:app --reload
```

Set `MONGO_URI`, `DATABASE_NAME`, and a unique long `SECRET_KEY` in `backend/.env`. Never commit or share `.env`. If using MongoDB Atlas, allow your current IP address in Network Access.

Backend health: http://localhost:8000/api/health
Interactive API docs: http://localhost:8000/docs

## Frontend setup

Open a second terminal from the project root:

```powershell
npm install
npm run dev
```

Open the Vite URL shown in the terminal (usually http://localhost:5173).

Optional frontend API override: create a root `.env` containing `VITE_API_BASE_URL=http://localhost:8000/api`.

## Marketplace workflow

1. Register a shipper account and create a shipment.
2. Open Marketplace and publish that shipment, optionally setting an asking rate.
3. Register a second account with the Carrier role.
4. Sign in as the carrier, open Marketplace, and book the published load.
5. Both accounts can view their own marketplace activity.

## Validation

Run the frontend production build with `npm run build` and lint with `npm run lint`. Backend Python syntax can be checked with:

```powershell
python -m py_compile backend\main.py backend\models.py backend\database.py
```

## Security and production readiness

This repository is a local development/demo build. Before production deployment, configure HTTPS, a strong secret stored outside source control, rate limiting, email verification and password reset, audit logging, role/tenant authorization review, database indexes/backups, automated tests, and monitoring. Do not use real customer or shipment data until these controls are implemented and reviewed.
