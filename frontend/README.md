# Fating Frontend

Mobile-first React frontend for the Fating five-element relationship experience.

## Local development

```powershell
cd frontend
npm install
npm run dev
```

Vite serves the app at `http://127.0.0.1:5173` by default. The FastAPI backend defaults to `http://127.0.0.1:8000`.

To use another backend, copy `.env.example` to `.env.local` and set:

```text
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Only public browser configuration may use the `VITE_` prefix. Never place API keys or backend secrets in frontend environment files.

## Verification

```powershell
npm test
npm run lint
npm run build
```
