# Minute — Meeting Analyzer

Minute turns a pasted meeting transcript into a concise summary, key points, action items, and deadlines. Action items and deadlines can be created, edited, and deleted in the workspace.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Configure AI providers

Analysis tries providers in this order:

1. **Gemini**, when `GEMINI_API_KEY` is set. The default model is `gemini-3.5-flash-lite` for lower latency.
2. **OpenAI**, when `OPENAI_API_KEY` is set. The default model is `gpt-4.1-mini`.

The chain continues when a provider is unavailable, returns an error, or produces an invalid analysis. Configure either or both provider keys in `.env.local`. Gemini offers a free tier subject to availability and limits. OpenAI API usage requires an API key and billing; it is not guaranteed to be free.

Environment variables are read only by the server route; do not expose provider keys in client-side code.

OpenAI uses the Responses API with strict JSON Schema output and `store: false`. Restart the Next.js server after changing `.env.local`.

## Transcript privacy

Transcripts and analysis results are held in page memory only. This app does not save them to a database, browser storage, or files; refreshing or leaving the page clears the session. To generate an analysis, the transcript is sent to the configured AI provider. Review that provider's data policy before sending sensitive meeting content.

## Development

```bash
npm run lint
npm run build
```
