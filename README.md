# AssessAI

An AI-powered assessment generator that supports uploaded PDFs/images, topic-based sample paper generation, online editing and taking, and separate PDF exports.

## Run locally

1. Install dependencies:

   ```powershell
   npm install
   ```

2. Copy `.env.example` to `.env` and add provider keys when available.

3. Start the application:

   ```powershell
   npm start
   ```

4. Open `http://localhost:3001`.

For frontend development with hot reload:

```powershell
npm run dev
```

## Environment configuration

Configure OpenRouter:

- `OPENROUTER_API_KEY`
- `AI_PROVIDER=openrouter`
- `OPENROUTER_MODEL=openrouter/free`
- Optional `OPENROUTER_FALLBACK_MODELS` as comma-separated free model IDs

Optionally configure web search:

- `SERPER_API_KEY` with `SEARCH_PROVIDER=serper`
- `BING_SEARCH_API_KEY` with `SEARCH_PROVIDER=bing`

Without provider keys, the app remains usable with built-in fallback question generation.

## GitHub Pages deployment

GitHub Pages hosts only the frontend. Set this repository variable before deployment:

- `VITE_API_BASE_URL`: Public HTTPS URL of the Express backend, for example `https://assessment-api.example.com`

The backend must be separately deployed and provide `/api/health` and `/api/*`.
Set `OPENROUTER_API_KEY` and `OPENROUTER_MODEL=openrouter/free` on the backend, never in the static Pages workflow.
