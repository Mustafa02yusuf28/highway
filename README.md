# Highway Buddy - Dev Setup and Run Guide

This repo contains:
- `ML/` - Python ML API for nearest mechanic distance prediction
- `highway-buddy-frontend/` - Vite + React frontend (landing page, mechanics finder, AI chat)
- `autocomplete/` - ServiceNow scripting aids (not required to run the app)

Below are the steps to run the ML prediction API and the frontend.

---

## 1) Prerequisites
- Python 3.9+ (recommended 3.10+)
- Node.js 18+ and npm

---

## 2) Backend: ML Prediction API
The API is implemented in `ML/api.py` using FastAPI. It exposes:
- `GET /api/predict?pincode=XXXXXX` → Returns approximate distance to nearest mechanic (km)

The first run trains/loads a small model and caches previous lookups to `ML/previous_searches.json`.

### Install dependencies
From the repo root:
```bash
pip install -r ML/requirements.txt
```

### Run the server (development)
From the repo root:
```bash
uvicorn ML.api:app --reload --port 8000
```

You should see FastAPI running at:
- http://localhost:8000
- Docs: http://localhost:8000/docs

### Test the endpoint
```bash
curl "http://localhost:8000/api/predict?pincode=560001"
```

Expected JSON:
```json
{
  "pincode": "560001",
  "distance": 1.82,
  "cached": false,
  "message": "Nearest mechanic is approximately 1.82 km away in pincode 560001."
}
```

---

## 3) Frontend: Vite + React
The frontend is in `highway-buddy-frontend/`. It includes:
- A redesigned dark UI
- Mechanics finder (calls the ML API)
- AI chat (“Talk to AI Mechanic”) powered by Google Gemini (via REST)

### Install dependencies
```bash
cd highway-buddy-frontend
npm install
```

### Dev server
```bash
npm run dev
```
Open the printed local URL (usually http://localhost:5173).

### API Proxy (already configured)
Vite is configured to proxy `/api` to `http://localhost:8000`:
```
highway-buddy-frontend/vite.config.js
```
So the frontend can call `/api/predict?pincode=...` without CORS issues during development.

---

## 4) AI Chat (Google Gemini) Setup
The AI chat component is in the Mechanics section. It uses the Google Generative Language REST API. You can supply your API key either:
- In a `.env` file as `VITE_GEMINI_API_KEY`, or
- In the UI using the “Set API Key” button (the key is saved to localStorage)

### Create `.env` (optional)
In `highway-buddy-frontend/`:
```
VITE_GEMINI_API_KEY=your_api_key_here
```

Get your API key from Google AI Studio (Gemini API).

The app tries several model IDs (e.g., `gemini-2.5-flash`, `gemini-1.5-pro-latest`, etc.) and falls back automatically based on your key access. If a model returns 404 (not found for your key), the app tries the next.

---

## 5) Full Run (End-to-End)
1. Start the ML API:
   ```bash
   uvicorn ML.api:app --reload --port 8000
   ```
2. Start the frontend:
   ```bash
   cd highway-buddy-frontend
   npm run dev
   ```
3. Open the local URL. In “Find Mechanics Near You,” enter a 6-digit pincode and click “Find a Mechanic.”
4. Use the “Talk to AI Mechanic” chat to ask questions. If prompted, click “Set API Key,” paste your Gemini API key, and Save.

---

## 6) Troubleshooting
- Frontend can’t reach ML API:
  - Ensure the ML server is running on port 8000.
  - Confirm Vite proxy: `highway-buddy-frontend/vite.config.js` has `/api` → `http://localhost:8000`.
  - If you changed the API port, update `vite.config.js`.

- Gemini chat returns model not found (404):
  - Your API key might not have access to that model ID. The app attempts several model IDs; set or change your key via the UI.
  - Verify your key is valid and has Gemini API enabled in AI Studio.

- Windows env var persistence:
  - If using environment variables for dev, reopen the terminal after `setx` or set the key via the UI.

---

## 7) Useful Paths
- Backend API: `ML/api.py`
- ML helper CLI (optional): `ML/highway.py` (trains/loads the same model for CLI usage)
- Frontend entry: `highway-buddy-frontend/src/App.jsx`
- Styles: `highway-buddy-frontend/src/App.css`
- Vite proxy config: `highway-buddy-frontend/vite.config.js`

---

## 8) License
This project includes code samples that may be subject to their respective licenses.*** End Patch‬‬

