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

Configure one AI provider:

- `OPENAI_API_KEY`, `AI_PROVIDER=openai`, `AI_MODEL=gpt-4o-mini`
- `ANTHROPIC_API_KEY`, `AI_PROVIDER=anthropic`, `AI_MODEL=claude-3-5-sonnet-latest`
- `GEMINI_API_KEY`, `AI_PROVIDER=gemini`, `AI_MODEL=gemini-1.5-pro`
- `OPENROUTER_API_KEY`, `AI_PROVIDER=openrouter`, `OPENROUTER_MODEL=openrouter/free`
- `XAI_API_KEY`, `AI_PROVIDER=xai`, `AI_MODEL=grok-3-mini`

Optionally configure web search:

- `SERPER_API_KEY` with `SEARCH_PROVIDER=serper`
- `BING_SEARCH_API_KEY` with `SEARCH_PROVIDER=bing`

Without provider keys, the app remains usable with built-in fallback question generation.
