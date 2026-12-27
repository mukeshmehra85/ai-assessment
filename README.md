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
