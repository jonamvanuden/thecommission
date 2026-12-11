# The Commission

Four AI personalities debate a topic in a live Three.js chamber.

## Run locally

Requires Node.js 22+.

```bash
npm install
cp .env.example .env
npm start
```

Set `DEEPINFRA_API_KEY` and a supported chat model ID in `DEEPINFRA_MODEL` in `.env`. Open http://localhost:3000. The key stays on the server. Each session runs three rounds (12 model calls); Stop cancels the active request. This is a local prototype; add authentication and rate limiting before exposing it publicly.
