start "" "cmd /k cd client && pnpm dev"
cd backend
uv run uvicorn main:app --reload --host 0.0.0.0 --port 8000 