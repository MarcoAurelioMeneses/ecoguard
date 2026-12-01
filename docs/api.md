# API reference

The running contract is the OpenAPI document springdoc builds from the controllers. With the API running:

- `GET /openapi.json` — the document
- `GET /docs` — the rendered reference
- `GET /health` — liveness
- `GET /` — pointers to those paths
- `GET /districts` — GeoJSON `FeatureCollection` of `marts.districts`, ordered by name
- `GET /districts/{code}` — one feature, or 404
- `GET /risk-config` — confirmed overall weights (`environmental`, `health`, `social`, `status`, `updatedAt`)
- `GET /scores/summary` — city mean of the latest score on or before today, plus the daily series
- `GET /alerts` — INMET warnings and INPE hotspot counts, plus a status row for CEMADEN
- `POST /analyst/questions` — body `{ "question": "..." }`, response `{ "answer": "..." }`. Returns 503 until `OPENAI_API_KEY` is set. The web UI calls that 503 degraded mode and does not invent an answer.

A district feature includes the latest score when one exists. `properties` does not invent a score.

The web client is generated from the committed snapshot `frontend/openapi/openapi.json`:

```bash
pnpm --filter @ecoguard/web generate:api
```

Refresh that snapshot from a running API when a controller changes, then regenerate `frontend/shared/api/generated.ts`. `frontend/shared/api/contract.test.mjs` checks the operation ids the UI depends on.

Security on every API response: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, a locked-down `Permissions-Policy`, and `Content-Security-Policy: default-src 'none'`. The browser origin allowed to call the API is `ECOGUARD_WEB_ORIGIN` (default `http://localhost:3000`). `GET /health` and the documentation paths are not rate limited, so a platform probe is not throttled.

Run it from the repository root:

```bash
./backend/gradlew -p backend :api:bootRun
```

The API listens on port 8000, which is what the web client uses when `NEXT_PUBLIC_API_BASE_URL` is unset.
```
