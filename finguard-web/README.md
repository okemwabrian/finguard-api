# FinGuard Web

React SPA built with Vite.

## API configuration

- Local development can leave `VITE_API_URL` unset. Requests use the relative `/api` path and Vite proxies it to `http://127.0.0.1:8080`.
- In Vercel, set `VITE_API_URL` to the Render API origin (for example, `https://your-api.onrender.com`) for **Preview and Production**, then redeploy. It is a build-time setting; do not append `/api`.
- If the production value is missing, the app displays a setup notice and stops API calls from falling through to Vercel's SPA rewrite.
- Check the API at `https://your-api.onrender.com/api/health`; a healthy response includes `status: UP` and `database: PostgreSQL Connected`. The API root `/` is not a public route and may return 403.
- Vercel serves the SPA fallback and sets `Cross-Origin-Opener-Policy: same-origin-allow-popups` for Google OAuth.

The Gemini assistant runs through the backend. Set `GEMINI_API_KEY` and optionally `GEMINI_MODEL` in the Render service environment; the API starts without a key, but `/api/ai/chat` reports that Gemini is not configured until one is supplied.

## Development and verification

```bash
npm run dev
npm run lint
npm run build
```
