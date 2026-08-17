# tournment

Express 5 + TypeScript API backed by MongoDB (Mongoose).

## Setup

```bash
npm install
cp .env.example .env    # then edit if your Mongo URI differs
```

Requires a running MongoDB instance (defaults to `mongodb://127.0.0.1:27017/tournment`).

## Usage

```bash
npm run dev        # tsx watch, auto-reload
npm run build      # compile to dist/
npm start          # run compiled build
npm run typecheck  # tsc --noEmit
```

## Layout

```
src/
  server.ts                  app wiring, startup, graceful shutdown
  config/db.ts               Mongoose connection
  model/                     Mongoose schemas
  router/                    route definitions (index.router.ts aggregates)
  controller/                request/response handling
  validation/                request body validation
  service/                   data access + business logic
  utils/points.ts            points rules (win 3 / draw 1 / loss 0)
  middleware/error.ts        HttpError, 404 + error handlers
```

## Endpoints

| Method | Path              | Description                          |
| ------ | ----------------- | ------------------------------------ |
| GET    | `/health`         | Health check                         |
| POST   | `/api/teams`      | Add a team (`{teamName}`)            |
| GET    | `/api/teams`      | List teams (dropdown source)         |
| POST   | `/api/matches`    | Add a result, writes leaderbord rows |
| GET    | `/api/matches`    | List matches                         |
| GET    | `/api/leaderbord` | Standings (`{teamName, points}`)     |

See [docs/USER_FLOW.md](docs/USER_FLOW.md) for the end-to-end flow, request/response
examples, and validation rules.
