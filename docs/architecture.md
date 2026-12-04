# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Implement in small, test-driven steps without introducing authentication or changing the tier boundaries.

- Presentation tier decision: Keep the existing React Router pages and Bootstrap presentation. Fetch typed API responses through `src/api/client.ts`, using relative `/api` paths. Each capability must display data plus accessible loading (`role="status"`), empty, and error (`role="alert"`) states.
- Logic tier decision: Keep Express routes responsible for HTTP request/response handling and explicit service functions responsible for validation and business behavior. Return deliberate 4xx responses for invalid requests and missing resources; propagate unexpected failures through the existing error handler.
- Data tier decision: Add required-field validation to the existing Mongoose schemas and retain ObjectId relationships between users, teams, and activities. Use the shared database configuration. Preserve stable, idempotent seed upserts, unrelated records, and reconciliation of a demo user's previous team membership.
- Activity tracking approach: Validate `userId`, `teamId`, a nonempty activity type, and positive numeric minutes before writing. Check ID format and referenced user/team existence, then store `user`, `team`, `type`, and `minutes` with server-computed points and an occurrence timestamp. Use one point per minute initially, consistent with the demo fixtures. Return the created record with `201` and list persisted records through GET.
- Team management approach: Require a name and mascot, default members to an empty array, and retain submitted member references. Validate supplied member IDs and references before persistence. Return `400` for a missing name, `201` for creation, and preserve names, mascots, and members in list responses.
- Leaderboard approach: Aggregate activity points by team, resolve team names, sort totals highest first, and assign sequential 1-based ranks. Return entries containing `teamName`, `totalPoints`, and `rank`; break tied totals by team name for stable ordering.
- Workout suggestions approach: Resolve the requested email to a user and return `404` when no user matches. Use that user's goal and recent activity patterns to prioritize matching workout focus, attaching an explanatory `reason` to each suggestion. Have the initial workouts page request suggestions for the seeded `mona@example.com` user, not an unscoped workout list.

### Smallest safe implementation order

1. Complete model validation and rerun data contracts, preserving the passing seed behavior.
2. Implement team and activity services, including invalid-input handling and persistence, then run their API contracts.
3. Implement leaderboard aggregation and personalized workout suggestions, then run the full API contracts.
4. Connect each presentation page through the shared API client and implement its loading, empty, success, and error states.
5. Run all contract tests and both builds before learner review, commit, and push.

## Test plan

### Verified baseline (2026-12-04)

The following commands were run before implementation:

| Command | Result | Meaning |
| --- | --- | --- |
| `npm test --prefix octofit-tracker/backend` | 8 failed, 1 passed | Four data validation contracts and all four API contracts fail. The seed preservation/idempotency contract passes. |
| `npm test --prefix octofit-tracker/frontend` | 15 failed | Presentation pages are placeholders without API data, the user-specific workout request, or loading, empty, and error states. |

Data failures show that required fields are not enforced for users, teams, activities, and workouts. API failures currently stop at activity/team creation returning `501` instead of `400`, an empty leaderboard, and a workout suggestion without a reason. Later assertions in those tests, including malformed/missing references and unknown-user handling, still need verification after the first failures are fixed. These were assertion failures, not dependency or database startup failures.

The backend integration tests use `mongodb-memory-server` for isolated test databases; do not point them at application data. The application itself continues to use MongoDB on port `27017`.

### Validation commands

Use the focused commands below during implementation. The separate data/API commands and both build commands have not yet been run as part of this baseline.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
- API command: `npm run test:api --prefix octofit-tracker/backend`
- Frontend command: `npm test --prefix octofit-tracker/frontend`
- Backend build command: `npm run build --prefix octofit-tracker/backend`
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`

### Acceptance checks

- Data: All four schemas reject missing required fields; team member arrays default correctly and retain references. Repeated seeding must preserve unrelated records, avoid duplicates, and reconcile moved demo users' memberships.
- Activities and teams: Invalid input returns deliberate 4xx responses without writes. Valid POST requests return `201`, and subsequent GET responses preserve submitted fields and relationships. Activities include positive computed points and a valid timestamp.
- Leaderboard: The fixture teams appear as Robocats with 35 points at rank 1 and Octocats with 25 points at rank 2.
- Workouts: Mona receives an endurance suggestion, Hubot receives a strength suggestion, both include reasons, and an unknown email returns a deliberate 4xx.
- Presentation: All four pages render API results and accessible loading, empty, and error states. The workouts request includes the seeded user's email.
- Final gate: All 24 existing contract tests and both builds must pass. Add focused regression cases only for newly introduced or fixed behavior not already covered. Do not weaken assertions to make the baseline green.
