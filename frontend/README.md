# JobFit

JobFit is a Next.js app that helps you understand how well your resume matches a job description. Upload a PDF resume, paste a job description, and get a fit score plus AI-generated suggestions for rewriting experience bullets to better align with the role.

The app uses Claude for structured extraction and suggestion generation, and a local matching engine for scoring — no database required.

## Features

- **PDF resume parsing** — Extracts raw text from uploaded PDFs (max 5 MB)
- **Structured extraction** — Claude parses resume and job description text into typed JSON schemas (Zod-validated)
- **Match scoring** — Weighted skill matching with two tiers: explicit skills list vs. experience/project corpus
- **AI bullet suggestions** — Streaming markdown rewrites of 2–4 experience bullets, grounded in actual resume evidence
- **Bring your own key (BYOK)** — Users supply their own Anthropic API key in the browser; the server never stores or logs it

## How it works

```mermaid
flowchart LR
  subgraph input [Input]
    PDF[Resume PDF]
    JD[Job description text]
    Key[Anthropic API key]
  end

  subgraph pipeline [Processing pipeline]
    Parse["/api/parse-resume"]
    ExtractR["/api/extract-resume"]
    ExtractJ["/api/extract-jd"]
    Match["/api/match"]
  end

  subgraph results [Results]
    Score[Fit score and skill breakdown]
    Suggest["/api/suggest-stream"]
  end

  PDF --> Parse --> ExtractR
  JD --> ExtractJ
  Key --> ExtractR
  Key --> ExtractJ
  ExtractR --> Match
  ExtractJ --> Match
  Match --> Score
  Key --> Suggest
  Score --> Suggest
```

1. **Connect API key** — Paste and validate your Anthropic key (stored in `sessionStorage` for the browser session only)
2. **Upload resume + paste JD** — Provide a PDF and the full job description text
3. **Processing** — The app runs parse → extract resume → extract JD → match score
4. **Results** — View your score, matched/missing skills, and streamed bullet rewrite suggestions

## Prerequisites

- **Node.js** 20 or later
- **npm** (or compatible package manager)
- **Anthropic API key** — [Create one](https://console.anthropic.com/) with access to Claude. You enter this in the app UI; no server-side API key is required.

## Getting started

All application code lives in this `frontend/` directory.

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), connect your Anthropic API key, upload a resume, paste a job description, and click **Analyze my fit**.

### Production build

```bash
npm run build
npm start
```

### Lint

```bash
npm run lint
```

## API key model (BYOK)

JobFit uses a **bring your own key** model:

| Concern | Behavior |
| -------- | -------- |
| Storage | Key saved in browser `sessionStorage` under `jobfit_anthropic_api_key` |
| Validation | `POST /api/health-check` with `{ apiKey }` in the body — makes a minimal Claude call to verify the key |
| AI requests | Key sent via `x-anthropic-api-key` header on extract and suggest routes |
| Server | Creates a one-off Anthropic client per request; key is not persisted or logged |

**No `ANTHROPIC_API_KEY` environment variable is needed.** A legacy entry in `.env.local` is unused by the app.

## API routes

| Route | Method | Auth | Description |
| ----- | ------ | ---- | ----------- |
| `/api/health-check` | POST | Body: `{ apiKey }` | Validates an Anthropic key; returns `{ valid: true }` or `{ valid: false, message }` |
| `/api/parse-resume` | POST | None | `FormData` with `file` (PDF) → `{ text }` |
| `/api/extract-resume` | POST | `x-anthropic-api-key` header | `{ text }` → structured resume JSON |
| `/api/extract-jd` | POST | `x-anthropic-api-key` header | `{ text }` → structured job description JSON |
| `/api/match` | POST | None | `{ resume, jd }` → match score and skill breakdown |
| `/api/suggest` | POST | `x-anthropic-api-key` header | `{ resume, jd, matchResult }` → `{ suggestions }` (non-streaming) |
| `/api/suggest-stream` | POST | `x-anthropic-api-key` header | Same body; SSE stream of `{ text }` chunks |

AI routes return **401** if the `x-anthropic-api-key` header is missing:

```json
{ "error": "Missing Anthropic API key. Please provide your API key to use this feature." }
```

## Project structure

```
frontend/
├── app/
│   ├── api/              # Route handlers
│   ├── layout.tsx        # App shell (header, footer, fonts)
│   └── page.tsx          # Homepage → JobFitFlow
├── components/
│   ├── JobFitFlow.tsx    # Main three-step flow (input → processing → results)
│   ├── ApiKeyGate.tsx    # BYOK input and validation UI
│   ├── ResultsStep.tsx   # Score, skills, streamed suggestions
│   └── ...
├── hooks/
│   └── useApiKey.ts      # sessionStorage-backed API key state
├── lib/
│   ├── ai/
│   │   ├── client.ts     # createAnthropicClient(apiKey) factory
│   │   ├── extract.ts    # Resume/JD structured extraction
│   │   └── suggest.ts    # Bullet rewrite prompts and generation
│   ├── api/
│   │   ├── fetchWithApiKey.ts
│   │   ├── requireApiKey.ts
│   │   └── validateApiKey.ts
│   ├── matching/
│   │   └── score.ts      # Skill normalization and match scoring
│   └── schemas/
│       ├── resume.ts     # Zod schema for resume structure
│       └── jd.ts         # Zod schema for job description structure
```

## Tech stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS 4
- **AI:** Anthropic SDK (`claude-sonnet-4-6`) with structured outputs (Zod)
- **PDF parsing:** pdf2json
- **Markdown rendering:** react-markdown (suggestion output)

## Matching engine

Scoring is pure TypeScript — no AI call:

- **Required skills** are weighted 2×; **nice-to-have** skills 1×
- **Tier 1 match:** skill appears in the resume's explicit skills list (normalized comparison)
- **Tier 2 match:** skill appears in experience bullets or project text (word-boundary search)
- Skills matched only via tier 2 are tracked separately in `matchedFromExperience`

Score formula: `round((matchedWeight / totalWeight) × 100)`

## Notes and limitations

- **PDF text order** — pdf2json may return text out of visual reading order; extraction prompts account for this, but very complex layouts can reduce quality
- **Skill matching** — Uses normalized string comparison, not embeddings; synonyms or very different phrasing may not match
- **Suggestions** — Claude is instructed not to invent skills; gaps with no resume evidence are left unaddressed
- **Session-only keys** — Closing the browser tab clears the stored API key

## License

Private project.
