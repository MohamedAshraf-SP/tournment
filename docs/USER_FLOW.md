# User Flow

How the tournament API is used end to end, from an empty database to a populated
leaderboard.

Base URL: `http://localhost:3000/api`

---

## The flow at a glance

```mermaid
flowchart TD
    Start([Start]) --> AddTeams["<b>1. Add teams</b><br/>POST /api/teams<br/>{ teamName }"]
    AddTeams --> More{More teams?}
    More -- yes --> AddTeams
    More -- no --> LoadForm

    LoadForm["<b>2. Open match form</b><br/>GET /api/teams<br/>→ fills the dropdowns"] --> Pick["<b>3. Pick teams + goals</b><br/>team1, team2, scores"]
    Pick --> Result{Result?}

    Result -- draw --> DrawPath["winnerTeamId omitted<br/>winner select disabled"]
    Result -- non-draw --> NonDrawPath["winnerTeamId required<br/>must be team1 or team2"]

    DrawPath --> Submit
    NonDrawPath --> Submit

    Submit["<b>4. Submit</b><br/>POST /api/matches"] --> Valid{Valid?}
    Valid -- no --> Err["400 / 404<br/>{ error: '...' }<br/>show message, stay on form"]
    Err --> Pick

    Valid -- yes --> Save["Match saved"]
    Save --> Auto["<b>5. Leaderbord auto-generated</b><br/>2 rows written, one per team<br/>draw → 1 / 1&nbsp;&nbsp;·&nbsp;&nbsp;non-draw → 3 / 0"]
    Auto --> Resp["201 + created match"]

    Resp --> View["<b>6. View standings</b><br/>GET /api/leaderbord<br/>group by team, sum points, sort desc"]
    View --> Next{Another match?}
    Next -- yes --> Pick
    Next -- no --> Done([Done])

    style Auto fill:#e8f5e9,stroke:#43a047,color:#1b5e20
    style Err fill:#ffebee,stroke:#e53935,color:#b71c1c
    style Start fill:#e3f2fd,stroke:#1e88e5,color:#0d47a1
    style Done fill:#e3f2fd,stroke:#1e88e5,color:#0d47a1
```

### What happens inside `POST /api/matches`

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Router
    participant V as Validation
    participant Ctrl as Controller
    participant S as Match service
    participant L as Leaderbord service
    participant DB as MongoDB

    C->>R: POST /api/matches
    R->>Ctrl: create()
    Ctrl->>V: validateCreateMatch(body)
    alt invalid
        V-->>C: 400 { error }
    end
    V-->>Ctrl: typed input
    Ctrl->>S: findMissingTeamIds([t1, t2])
    S->>DB: find teams
    alt a team does not exist
        S-->>C: 404 { error }
    end
    Ctrl->>S: pairingExists(t1, t2)
    S->>DB: find match in either order
    alt already played
        S-->>C: 409 { error }
    end
    Ctrl->>S: createMatch(input)
    S->>DB: insert match
    S->>L: generateForMatch(match, id)
    L->>L: pointsForTeam() per side
    L->>DB: insert 2 leaderbord rows
    S-->>C: 201 created match
```

---

## Step 1 — Add teams

Nothing else works until teams exist.

```http
POST /api/teams
Content-Type: application/json

{ "teamName": "Lions" }
```

```json
201 Created
{
  "_id": "68a1f0c2b4d3e19f2a7c4c3f",
  "name": "Lions",
  "createdAt": "2026-08-17T10:12:04.221Z",
  "updatedAt": "2026-08-17T10:12:04.221Z"
}
```

Names are trimmed and must be unique. Keep the returned `_id` — every later call
references teams by id, never by name.

## Step 2 — Load the dropdown

Call this before rendering the match form.

```http
GET /api/teams
```

```json
200 OK
[
  { "_id": "68a1f0c2b4d3e19f2a7c4c3f", "name": "Lions" },
  { "_id": "68a1f0c2b4d3e19f2a7c4d91", "name": "Tigers" }
]
```

Sorted by name. Bind `_id` as the option value and `name` as the label. The same
list feeds all three selects: **team 1**, **team 2**, and **winner**.

## Step 3 — Fill in the result

Mirror these rules in the UI so users fail client-side before submitting.

| Field                      | Rule                                                        |
| -------------------------- | ----------------------------------------------------------- |
| `team1Id`, `team2Id`       | From the dropdown. Must be different teams, and must not have played each other already. |
| `result`                   | `"draw"` or `"non-draw"`.                                    |
| `winnerTeamId`             | **Required** when `non-draw`; must equal `team1Id` or `team2Id`. Must be absent/`null` on a draw. |
| `team1Goals`, `team2Goals` | Integers, `0` or greater.                                    |

**The score must agree with the result:**

| `result`   | Goals                              | Winner                                     |
| ---------- | ---------------------------------- | ------------------------------------------ |
| `draw`     | Must be **equal** (`2–2`, `0–0`)   | Must be absent/`null`                      |
| `non-draw` | Must be **different** (`3–1`)      | Must be the team that scored **more** goals |

**Winner select behaviour:** disabled and cleared while `result` is `draw`;
enabled with exactly two options (team 1 and team 2) once `non-draw` is picked.
This mirrors the server-side check in
[`matches.validation.ts`](../src/validation/matches.validation.ts).

**Each pair plays once.** With `n` teams the tournament has `n × (n − 1) / 2`
matches — 4 teams → **6 matches**. A repeat fixture is rejected with `409`, and
the check ignores which side each team was listed on, so once A vs B is played,
B vs A is refused too.

## Step 4 — Submit the result

```http
POST /api/matches
Content-Type: application/json

{
  "team1Id": "68a1f0c2b4d3e19f2a7c4c3f",
  "team2Id": "68a1f0c2b4d3e19f2a7c4d91",
  "result": "non-draw",
  "winnerTeamId": "68a1f0c2b4d3e19f2a7c4c3f",
  "team1Goals": 3,
  "team2Goals": 1
}
```

A draw omits `winnerTeamId` entirely:

```json
{
  "team1Id": "...", "team2Id": "...",
  "result": "draw",
  "team1Goals": 2, "team2Goals": 2
}
```

Both return `201 Created` with the saved match.

## Step 5 — Leaderboard rows are written automatically

No separate call. The same request inserts one row per team before responding:

| Match                | Rows written                                    |
| -------------------- | ----------------------------------------------- |
| Lions 3–1 Tigers     | Lions `3 pts, 3 goals` · Tigers `0 pts, 1 goal`  |
| Tigers 2–2 Bears     | Tigers `1 pt, 2 goals` · Bears `1 pt, 2 goals`   |

Points rules live in [`utils/points.ts`](../src/utils/points.ts): win `3`,
draw `1`, loss `0`. A unique index on `(matchId, teamId)` keeps one row per team
per match.

## Step 6 — Read the standings

```http
GET /api/leaderbord
```

```json
200 OK
[
  { "teamName": "Bears",  "points": 4 },
  { "teamName": "Lions",  "points": 3 },
  { "teamName": "Tigers", "points": 1 }
]
```

Grouped by team, points summed across every match, sorted highest first (goals
break ties in the sort but are not returned). Render straight into a table.

> **Note:** only teams that have played appear. A team created in step 1 with no
> matches yet is absent, because the leaderboard is built from match rows. If you
> want the full roster showing zeros from day one, that's a change to the
> aggregation.

---

## Worked example

Three teams, three matches:

| Match            | Result             | Points awarded          |
| ---------------- | ------------------ | ----------------------- |
| Lions 3–1 Tigers | non-draw, Lions    | Lions +3, Tigers +0     |
| Tigers 2–2 Bears | draw               | Tigers +1, Bears +1     |
| Bears 1–0 Lions  | non-draw, Bears    | Bears +3, Lions +0      |

Final standings:

| Team   | Points  |
| ------ | ------- |
| Bears  | 4       |
| Lions  | 3       |
| Tigers | 1       |

## Errors

Every failure returns `{ "error": "..." }`. Messages are safe to display as-is.

| Status | When                                                                |
| ------ | ------------------------------------------------------------------- |
| `400`  | Blank `teamName`; invalid/missing ids; bad `result`; non-draw with no winner; winner not one of the two teams; draw carrying a winner; **draw with unequal goals**; **non-draw with equal goals**; **winner did not score the most goals**; team playing itself; negative or non-integer goals |
| `404`  | A referenced team id does not exist; unknown route                   |
| `409`  | A team name is already taken (on create **or** rename); the two teams have already played each other |
| `500`  | Unexpected server error                                              |

## Known gaps

- **`POST /api/matches` is not atomic.** The match is saved before the leaderboard
  rows are inserted. If that insert fails, the match exists but scores nothing.
  A proper fix needs a transaction, which requires a MongoDB replica set —
  standalone `mongod` will not do it.
- **Goals are stored but not returned** by `GET /api/leaderbord`, which returns
  only `teamName` and `points` as specified.
- **Editing a team is half-built.** `validateUpdateTeam` and `updateTeam` exist,
  but no controller handler or `PATCH /api/teams/:id` route is wired up yet.
