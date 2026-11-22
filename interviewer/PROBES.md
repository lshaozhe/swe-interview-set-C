# Probe sheet (generated from flaws.yaml; do not edit by hand)

Interviewer only. Pick 3 to 4 skills. Start with the open prompt in the guide, then use these only if the conversation gets there. Ladder each probe: *what do you notice* → *why does it matter in production* → *how would you fix and prove it* → *what breaks if…*

---

## FE · Frontend Engineering

### T1 · spot it and explain the impact (S1)

**FE-01** · `src/client/components/CardView.tsx` · *security* · proof test · chain: FE-01 -> DSO-04 -> BE-01
- Flaw: Card bodies are markdown rendered to HTML with no sanitiser and injected into the page (stored XSS in a shared, multi-user board).
- Ask: "Anyone on a board can write a card. What happens in my browser when I open a card someone else wrote?"
- Strong answer: Markdown libraries pass raw HTML through; sanitise (DOMPurify) after rendering or disable HTML; the attacker acts as the victim (httpOnly cookies do not stop that); links to BE-01, DSO-03/04.
- To move up: Write a payload that moves another user's card using their session, then fix it two ways.

**FE-02** · `src/client/components/CardView.tsx` · *a11y*
- Flaw: Cards are clickable divs with no role, focus or keyboard handling; the editor's inputs have placeholders but no labels.
- Ask: "Can I open and edit a card without a mouse? How would a screen-reader user know what these fields are?"
- Strong answer: Use a button/link; visible focus; real labels (placeholder is not a label); tests by role; at least a quick keyboard pass.
- To move up: Do a keyboard-only pass of the board and list what you could not do.

**FE-03** · `src/client/pages/SearchPage.tsx` · *correctness*
- Flaw: Search term is not URL-encoded, fires on every keystroke, and the page has no loading, empty or error state.
- Ask: "Search for 'R&D' or 'C#'. What gets sent to the server? What does the user see while waiting, or if it fails?"
- Strong answer: Use URLSearchParams / encodeURIComponent; debounce or defer; handle pending/empty/error; the query key does include the term (note what is done right).
- To move up: Add the three missing states and a test for each.

### T2 · fix it and explain why it matters in production (S2)

**FE-04** · `src/client/hooks/useBoardSocket.ts` · *correctness*
- Flaw: Listeners are added in an effect and never removed, and the effect never leaves the room: each visit to a board stacks another set of handlers on the shared socket.
- Ask: "I open board A, go back, open board B, then board A again. What is subscribed? What would you see in the UI or the console?"
- Strong answer: Effect cleanup (off, leave); duplicate handlers cause repeated updates and memory growth; strict mode double-mount as a way to reveal it; handlers keyed to the board.
- To move up: Write a test using a fake socket that counts handlers after mount/unmount cycles.

**FE-05** · `src/client/pages/BoardPage.tsx` · *performance*
- Flaw: The whole store is subscribed to, so any card change anywhere re-renders the entire board.
- Ask: "On the large board, a teammate drags a card and my screen stutters. Where do you look, and how would you prove it?"
- Strong answer: Zustand selectors (per column/card), memoised components, state colocation; proves it with the React Profiler rather than guessing; explains why each socket event re-renders every card.
- To move up: Profile the large board before and after one change and write down the numbers.

**FE-06** · `src/client/pages/BoardPage.tsx` · *correctness*
- Flaw: Optimistic move has no rollback and no error handling: if the request fails the card stays in the wrong place and an unhandled rejection is thrown.
- Ask: "The move request fails with a 500. Walk me through what the user sees now, and what the next page load shows."
- Strong answer: Snapshot and rollback (or refetch) on error, user-visible message; what happens when the socket echo arrives mid-flight; TanStack mutation onMutate/onError patterns.
- To move up: Implement rollback and write a test with a failing handler.

**FE-07** · `src/client/pages/BoardPage.tsx` · *maintainability*
- Flaw: Server data is cached by TanStack Query and then copied into Zustand by an effect: two sources of truth that can disagree (refetch on focus overwrites optimistic or socket state).
- Ask: "Switch tabs and come back. What happens to the board? Who owns the board data, the query cache or the store?"
- Strong answer: One owner for server state (the query cache, updated via setQueryData from socket events) and a store only for UI state; or deliberately disable refetch; explains the overwrite race.
- To move up: Pick one owner and list which code paths change to support it.

**FE-08** · `src/client/components/CardView.tsx` · *a11y*
- Flaw: Reordering is only possible with mouse drag and drop (HTML5 drag events): no keyboard or touch alternative.
- Ask: "A keyboard user needs to move a card to 'Done'. How?"
- Strong answer: Provide a non-drag path (move menu, keyboard shortcuts) or use a library with keyboard sensors (dnd-kit) plus live-region announcements; touch behaviour of native DnD.
- To move up: Add a 'Move to…' menu as the accessible path.

**FE-09** · `src/client/pages/BoardPage.tsx` · *performance*
- Flaw: Every render recomputes and sorts card lists for every column; 400 cards are rendered unmemoised with no virtualisation.
- Ask: "How many cards can this board hold before it feels slow? How would you decide whether virtualisation is worth it?"
- Strong answer: Measures first (Profiler, long tasks, DOM node count); derive and memoise by column; virtualise only past a measured threshold, with a11y and drag implications.
- To move up: Define a performance budget for a board and show how you would test it.

**FE-11** · `src/client/components/CardEditor.tsx` · *correctness*
- Flaw: The editor sends the whole card, including fields the user never touched, built from a stale copy.
- Ask: "Two people edit the same card at once, one changes the title and the other the description. What does the card look like afterwards?"
- Strong answer: Sends only changed fields (PATCH semantics) and a version for conflict detection; shows a conflict UI; ties to BE-09.
- To move up: Change the editor to send a minimal patch and test it.

### T3 · failure modes and trade-offs (S3)

**FE-10** · `src/client/hooks/useBoardSocket.ts` · *reliability*
- Flaw: Join is emitted once. After a network drop the connection gets a new server-side socket with no rooms, so the client silently stops receiving events, and anything missed is never fetched.
- Ask: "My laptop sleeps for ten minutes and wakes up. The board looks fine. Is it? What does the user miss?"
- Strong answer: Rooms are per connection; re-join on 'connect'; refetch or request events since the last seen id after reconnect; show connection state in the UI; ties to SA-05.
- To move up: Simulate a disconnect in a test and assert the board converges.

---

## BE · Backend Engineering

### T1 · spot it and explain the impact (S1)

**BE-01** · `src/server/routes/cards.ts` · *security* · proof test
- Flaw: Update, move and delete card routes check that the user is logged in but never that they belong to the card's board (the routes that create a card or read a board do check).
- Ask: "Compare how 'add a card' and 'edit a card' decide who is allowed. What do you notice?"
- Strong answer: Inconsistent authorisation (IDOR); the check must be at the resource, not remembered per route; central policy or middleware; a test per route for non-members.
- To move up: Build an authorisation test matrix: routes by role (owner, member, outsider).

**BE-02** · `src/server/routes/search.ts` · *security* · proof test
- Flaw: Search runs across every card in the system and returns titles and bodies of cards on boards the user cannot open.
- Ask: "I search for 'salary'. Whose cards can I see?"
- Strong answer: Filter by membership inside the query (join board_members), not after; also treat search as a data-exposure surface; ties to DA-04.
- To move up: Fix it with a join and add a test with two users and two boards.

**BE-03** · `src/server/realtime.ts` · *security* · proof test
- Flaw: Socket connections are never authenticated and 'join' does no membership check: anyone can subscribe to any board's events.
- Ask: "Does the websocket use the same login as the REST API? Who can join which room?"
- Strong answer: Authenticate the handshake (share the session middleware or send a token), authorise on join, validate the payload type, leave on disconnect; websockets are a separate attack surface from REST.
- To move up: Write the handshake-auth design and the test that an outsider's join is refused.

**BE-04** · `src/server/services/cardService.ts` · *security* · proof test
- Flaw: Card creation is broadcast to every connected client instead of the board's room; the other events use rooms.
- Ask: "Look at how the different events are emitted. What is different about 'card:created', and what does that expose?"
- Strong answer: Emits full card content (including private text) to every connected client; spot the inconsistency; rooms or per-user emits; do not send more than the client needs.
- To move up: Add a test that a client on another board receives nothing.

### T2 · fix it and explain why it matters in production (S2)

**BE-05** · `src/server/routes/boards.ts` · *performance*
- Flaw: Activity feed returns every row ever written for the board in one response; search and board loads are also unbounded.
- Ask: "A board has been in use for two years. What happens when someone opens its activity?"
- Strong answer: Cursor pagination, limits, index on (board_id, created_at); response size, memory and latency; the same shape in search and the board payload.
- To move up: Add keyset pagination to one endpoint and test the boundaries.

**BE-06** · `src/server/routes/auth.ts` · *security* · proof test
- Flaw: The session id is not regenerated on login, so a session id an attacker planted before login becomes authenticated afterwards (session fixation).
- Ask: "I get a session cookie before I log in. What changes in it when I do?"
- Strong answer: Regenerate on privilege change; destroy old id; fixation scenario; also saveUninitialized creating sessions for anonymous visitors (ties to DSO-03).
- To move up: Add regenerate() and a test that proves the old id is dead.

**BE-07** · `src/server/services/cardService.ts` · *correctness* · proof test
- Flaw: Moving a card issues one UPDATE per card below it in a loop, not in a transaction: slow, can half-apply, and leaves gaps in the source column.
- Ask: "Moving a card to the top of a 200-card column: how many statements run and what if the process dies at statement 100?"
- Strong answer: N updates; partial failure leaves inconsistent order; wrap in a transaction, or avoid shifting with fractional positions (DA-07); can quantify (count queries).
- To move up: Count the statements in a test and put a budget on it.

**BE-08** · `src/server/routes/cards.ts` · *data-integrity* · proof test
- Flaw: Card routes use raw request bodies with no validation (the board and auth routes use zod): a card can be moved into a column that belongs to another board, or given any field.
- Ask: "What does the move endpoint verify about the target column? What can I send in the PATCH body?"
- Strong answer: Validate shape (zod) and ownership relationships (column belongs to the card's board); allow-list patchable fields; consistent validation at the edge.
- To move up: Add schema validation to both routes and test the cross-board case.

### T3 · failure modes and trade-offs (S3)

**BE-09** · `src/server/services/cardService.ts` · *data-integrity* · proof test
- Flaw: No concurrency control on updates: last write wins, so a stale save silently reverts a colleague's edit.
- Ask: "Two people edit the same card. Walk me through how you would detect and handle the conflict, in the API and in the UI."
- Strong answer: Optimistic concurrency: version column or ETag/If-Match, conditional UPDATE ... WHERE version = $n, 409 on mismatch, UI that merges or asks; alternatives (CRDT/OT) and their cost for a kanban card.
- To move up: Design the version column and write the conflict test.

---

## CL · Cloud Application Engineering

### T1 · spot it and explain the impact (S1)

**CL-01** · `infra/main.tf` · *security*
- Flaw: One security group, open to the world on every TCP port, is used by both the load balancer and the tasks.
- Ask: "Who can reach the application containers directly today? What should the topology be?"
- Strong answer: Only the load balancer is public (80/443); tasks accept traffic only from the ALB security group on the app port; separate security groups per tier.
- To move up: Write the two security groups and their rules.

**CL-02** · `infra/main.tf` · *security*
- Flaw: Tasks run in public subnets with public IPs.
- Ask: "Why might you not want containers to have public addresses, and what do they need instead?"
- Strong answer: Private subnets, NAT or VPC endpoints for outbound (ECR, logs), only the ALB is public; cost of NAT; defence in depth.
- To move up: Draw the network layout and the outbound path for pulling images.

**CL-03** · `infra/main.tf` · *security*
- Flaw: The task role (also used as the execution role) can do anything on every resource.
- Ask: "If someone gets code execution in a container, what can they do in our AWS account? What does this app need?"
- Strong answer: Blast radius; least privilege; separate execution role (pull images, write logs) from task role (app permissions); scoped resources; no wildcard actions.
- To move up: Write the minimal task and execution policies for this app.

**CL-04** · `Dockerfile` · *delivery*
- Flaw: Image copies the whole context, runs as root, installs everything with --legacy-peer-deps, and runs TypeScript through a dev tool in production; the base is not pinned to a digest and there is no healthcheck.
- Ask: "Read this Dockerfile as if you were about to ship it. What would you change, in order?"
- Strong answer: Multi-stage build to compiled JS; npm ci --omit=dev; non-root user; .dockerignore; pinned base; HEALTHCHECK; smaller attack surface and faster cold starts.
- To move up: Produce a hardened Dockerfile and compare image size and start time.

### T2 · fix it and explain why it matters in production (S2)

**CL-05** · `infra/main.tf` · *security*
- Flaw: Only an HTTP listener exists: no TLS and no redirect, while the session cookie is not marked Secure (and must be, since it is SameSite=None).
- Ask: "What travels over this listener, and what does a browser do with a SameSite=None cookie without Secure?"
- Strong answer: TLS at the ALB (ACM certificate), redirect 80 to 443, HSTS; modern browsers reject SameSite=None cookies that are not Secure so cross-site flows break; secure cookies behind a proxy need 'trust proxy'.
- To move up: Add the HTTPS listener and explain the cookie and proxy settings that must change with it.

**CL-06** · `infra/main.tf` · *observability*
- Flaw: The task definition has no log configuration, so container output is lost when tasks are replaced; there are no alarms, dashboards or tracing.
- Ask: "Users report the board 'randomly' stops updating. How do you investigate in production today?"
- Strong answer: awslogs/firelens, structured logs with request and board ids, metrics for connected sockets and event lag, alarms on 5xx/unhealthy tasks, a runbook; avoid logging cookies (DSO-01).
- To move up: List five metrics that would have shown the problem and the alarm for each.

**CL-07** · `infra/main.tf` · *reliability*
- Flaw: Health check runs every 5 seconds against an endpoint that queries the database: a database blip marks every task unhealthy and the load balancer stops routing to all of them; liveness and readiness are conflated.
- Ask: "The database has a 30 second hiccup. What does the load balancer do to our tasks, and what do users see?"
- Strong answer: Separate liveness (process is up) from readiness (can serve); do not fail the whole fleet on a shared dependency; thresholds and intervals; cascading failure.
- To move up: Define liveness and readiness checks and the thresholds you would set.

### T3 · failure modes and trade-offs (S3)

**CL-08** · `infra/main.tf` · *reliability*
- Flaw: The ALB closes idle connections after 60 seconds but the Socket.IO server pings every 120 seconds, so idle websockets are dropped and reconnect in a loop; there is no stickiness for the polling transport.
- Ask: "Users say the board disconnects every minute. Where do you look? What interacts here?"
- Strong answer: Ping interval must be shorter than the idle timeout; ALB stickiness for HTTP long-polling or force websocket transport; reconnect storms and backoff; ties to FE-10 and SA-06.
- To move up: Compute safe ping/timeout settings for this infrastructure and justify them.

**CL-09** · `infra/main.tf` · *reliability*
- Flaw: Three tasks with in-memory state and no autoscaling or deployment strategy: a deploy replaces every task and drops every websocket at once, and all clients reconnect together.
- Ask: "We deploy at 3pm on a busy day. What do users experience, and how would you make deploys boring?"
- Strong answer: Rolling deploy with minimum healthy percent, connection draining and graceful shutdown (SIGTERM closes sockets with a reconnect hint), jittered reconnect, autoscaling on connections/CPU, circuit breaker and rollback.
- To move up: Write the graceful-shutdown sequence for this server.

---

## SA · Software Architecture

### T1 · spot it and explain the impact (S1)

**SA-01** · `src/client/pages/BoardPage.tsx` · *maintainability*
- Flaw: One component fetches data, owns socket wiring, performs optimistic updates, calls the API, sorts, and renders: hard to test and to change.
- Ask: "If you had to add 'undo move', where would the change go and what else would it touch?"
- Strong answer: Separate data access (hooks), state (store), and presentation; a board controller hook; testable units; where the optimistic logic belongs.
- To move up: Extract one hook and show the test it enables.

### T2 · fix it and explain why it matters in production (S2)

**SA-02** · `src/server/services/cardService.ts` · *maintainability*
- Flaw: Domain services import the websocket singleton and emit directly, mixing business logic with the transport and making the service impossible to run without a live server.
- Ask: "How would you add webhooks or email notifications for card changes? What do you have to touch?"
- Strong answer: Domain events published by the service and handled by subscribers (realtime, email, webhooks); inversion of dependencies; testing the service without a socket server.
- To move up: Introduce a small event interface and move the socket emit behind it.

**SA-03** · `src/client/hooks/useBoardSocket.ts` · *maintainability*
- Flaw: Event names and payloads are magic strings on both sides with no shared types; the server emits different shapes ('card:deleted' sends only an id) and nothing checks them.
- Ask: "If the server changes the 'card:moved' payload, how do we find out? Where is the contract written?"
- Strong answer: A shared typed event map (Socket.IO generic types), runtime validation at the boundary for untrusted data, versioning, contract tests; same for REST.
- To move up: Type the event map once and use it on both sides.

**SA-04** · `src/server/routes/boards.ts` · *security*
- Flaw: Authorisation is a hand-written check repeated per route (with different status codes), and board roles (owner/member) are stored but never used.
- Ask: "We now need viewers who can read but not edit. How would you add that, and how do you know every route enforces it?"
- Strong answer: Central policy layer (can(user, action, resource)) or middleware; deny by default; role-aware permissions; one test matrix for every route and socket event.
- To move up: Sketch the policy function and the table of actions by role.

**SA-07** · `tests/server/realtime.test.ts` · *quality*
- Flaw: The realtime test waits with fixed sleeps: slow, and flaky on a busy machine.
- Ask: "This test passes on your laptop and fails once a week in CI. Why, and what would you change?"
- Strong answer: Wait for the event or condition (promise on the event with a timeout), not time; deterministic hooks; the cost of flaky tests and a flake policy.
- To move up: Rewrite it to wait for the event.

**SA-08** · `tests/server/cardService.unit.test.ts` · *quality*
- Flaw: The service test replaces the socket server with a mock and asserts on the call, so it passes whether or not any client would actually receive the event.
- Ask: "What does this test prove? What would still pass if the emit went to the wrong room?"
- Strong answer: Interaction test of a mock; assert on what a client receives (the realtime integration test does this once, but only for one event); where mocks belong.
- To move up: Replace it with a test using a real client.

### T3 · failure modes and trade-offs (S3)

**SA-05** · `src/server/services/cardService.ts` · *reliability*
- Flaw: Events are fire-and-forget with no ordering or sequence number, and they are emitted after the write with no guarantee of delivery, so clients cannot detect a missed or reordered event.
- Ask: "A client misses event 5 and receives event 6. How does it know, and what does it do about it?"
- Strong answer: Per-board monotonic sequence (or the activity id) on every event; client detects gaps and fetches 'since N'; at-least-once vs exactly-once, idempotent application; ties to FE-10 and DA-05.
- To move up: Design the event envelope and the catch-up endpoint.

**SA-06** · `src/server/realtime.ts` · *reliability*
- Flaw: Presence is in process memory (so are sessions and socket rooms): with more than one instance, users see different presence and events only reach clients on the same instance. Presence is also never cleaned up on disconnect.
- Ask: "We run three instances behind a load balancer. What stops working, and how would you fix each part?"
- Strong answer: Shared session store (Redis), Socket.IO Redis adapter for rooms, presence in Redis with TTL and heartbeat, sticky sessions for the polling transport; cleanup on disconnect; single-instance assumptions inventory.
- To move up: List every piece of in-process state in this server and where it should live.

**SA-09** · `tests/server/cards.api.test.ts` · *quality*
- Flaw: Only one route has a non-member test; there are no authorisation tests for edit/move/delete/search/sockets, no client test for rollback or reconnect, and no end-to-end test of two users editing.
- Ask: "The suite is green. Which five tests would you write first, and why those?"
- Strong answer: Risk-based: authorisation matrix, conflict handling, reconnect/resync, rollback; two-browser e2e smoke; contract tests for events; what to leave untested.
- To move up: Write the authorisation matrix as a table-driven test.

---

## DA · Data Architecture

### T1 · spot it and explain the impact (S1)

**DA-01** · `src/server/db/ddl.ts` · *performance* · proof test
- Flaw: No indexes on cards.board_id, cards.column_id, board_members(user_id, board_id) or activity.board_id; the board load and every membership check scan tables.
- Ask: "What queries does opening a board run, and which of them get slower as the data grows?"
- Strong answer: Foreign key columns are not indexed automatically; composite and covering indexes; EXPLAIN ANALYZE; write cost; unique index on board_members(board_id, user_id).
- To move up: Run EXPLAIN on the board load before and after and share the plans.

**DA-02** · `src/server/db/ddl.ts` · *data-integrity* · proof test
- Flaw: Email uniqueness is case-sensitive, so 'Dave@x' and 'dave@x' are two accounts; board_members has no primary key, so a user can be added to a board twice.
- Ask: "How could one person end up with two accounts? What stops the same person joining a board twice?"
- Strong answer: Normalise on write and enforce with a unique index on lower(email) or citext; composite primary key on membership; let the DB enforce it.
- To move up: Write the migration that cleans existing duplicates safely.

### T2 · fix it and explain why it matters in production (S2)

**DA-03** · `src/server/services/cardService.ts` · *data-integrity*
- Flaw: Cards are hard-deleted, foreign keys have no ON DELETE behaviour, and the activity log stores whole-row snapshots as text: deleting a column or board fails or orphans data, and history is hard to query.
- Ask: "A user deletes a card by mistake and asks for it back. What happens when someone deletes a whole board?"
- Strong answer: Soft delete or archive with retention; deliberate ON DELETE rules; audit events as structured data; restore story and the cost of keeping data.
- To move up: Design 'undo delete' and say what it does to the activity log.

**DA-04** · `src/server/routes/search.ts` · *performance*
- Flaw: Leading-wildcard ILIKE across title and body cannot use an ordinary index; every search is a sequential scan of all cards.
- Ask: "Search is slow with a million cards. Why, and what are your options?"
- Strong answer: pg_trgm GIN or full-text search (tsvector); scoping by membership first; when a search service is justified; pagination and ranking; wildcard escaping.
- To move up: Benchmark three approaches on generated data.

**DA-05** · `src/server/db/ddl.ts` · *data-integrity*
- Flaw: The activity table grows forever, every card change is stored as a full JSON snapshot in a text column, with no retention, partitioning or index for its reads.
- Ask: "How fast does this table grow on a busy board, and what do you do about it a year in?"
- Strong answer: Estimate growth; store diffs or typed columns; jsonb if querying; retention/archival; partition by time; index (board_id, created_at); the privacy cost of storing content in the log.
- To move up: Estimate rows and bytes per month for a team of 20 and propose a retention policy.

**DA-06** · `src/server/db/ddl.ts` · *delivery*
- Flaw: Schema is created by CREATE IF NOT EXISTS on every start, with no migrations; with three instances starting together they all race to run it, and changes to existing tables cannot be expressed.
- Ask: "We need to add a column and backfill it while three instances are serving traffic. Walk me through the deploy."
- Strong answer: Versioned migrations run once (a job, not every instance); expand/contract; backward-compatible deploys; locking; rollbacks.
- To move up: Write the expand/contract plan for adding a version column to cards.

### T3 · failure modes and trade-offs (S3)

**DA-07** · `src/server/db/ddl.ts` · *performance*
- Flaw: Ordering is stored as dense integers, so inserting or moving a card means renumbering its neighbours (and all those writes conflict under concurrency).
- Ask: "Is there a way to order cards so that a move touches only one row? What does it cost?"
- Strong answer: Fractional indexing / LexoRank (position between neighbours), occasional rebalancing, string vs float keys and precision limits; trade-offs vs a linked list or an array per column.
- To move up: Implement a position-between function with tests, including the rebalance case.

**DA-08** · `src/server/services/cardService.ts` · *data-integrity* · proof test
- Flaw: Nothing prevents two cards sharing a position in a column: concurrent moves read the same siblings and both claim the slot, and there is no unique constraint.
- Ask: "Two people drop a card at the top of the same column at the same moment. What order do we end up with, and how would you guarantee a consistent one?"
- Strong answer: Read-modify-write race; a unique (column_id, position) constraint (deferrable) catches it; serialise per column (advisory lock or SELECT ... FOR UPDATE on the column); or fractional positions with tie-break on id; test with real concurrency.
- To move up: Write the concurrent test that fails today.

---

## DSO · DevSecOps

### T1 · spot it and explain the impact (S1)

**DSO-01** · `src/server/index.ts` · *security* · proof test
- Flaw: A debug line logs every request's cookie, so live session ids end up in the logs.
- Ask: "What is in our logs for a logged-in user, and who can read them?"
- Strong answer: A session id in a log is a credential: anyone with log access can impersonate; remove, redact at the logger, structured request logging without headers; rotate/invalidate sessions that leaked.
- To move up: Add a redaction rule and a test that it works.

**DSO-02** · `src/server/config.ts` · *security*
- Flaw: The session secret falls back to a hardcoded value (the same one appears in docker-compose).
- Ask: "What happens in production if SESSION_SECRET is not set? Who knows the default?"
- Strong answer: Anyone can forge session cookies with a known secret; fail fast on missing config; validate config at boot; rotate secrets (support multiple).
- To move up: Add schema-validated config that refuses to start without secrets.

**DSO-03** · `src/server/middleware/session.ts` · *security* · proof test
- Flaw: Session cookie is SameSite=None, not Secure, lives 14 days, and (with saveUninitialized) is issued to anonymous visitors; sessions are held in the default in-memory store.
- Ask: "Walk me through each attribute on this cookie. Which would you change, and what does MemoryStore do in production?"
- Strong answer: SameSite=Lax/Strict unless truly cross-site; Secure; httpOnly (default, note it); shorter life and rolling; saveUninitialized false; MemoryStore leaks memory and does not survive restarts or scale (ties to SA-06).
- To move up: Choose cookie attributes for this app and justify each one.

### T2 · fix it and explain why it matters in production (S2)

**DSO-04** · `src/server/index.ts` · *security* · proof test
- Flaw: CORS reflects any Origin and allows credentials, there is no CSRF token, and the cookie is SameSite=None: any website can make authenticated requests as a logged-in user.
- Ask: "I am logged in and I visit another website. What can that site do to my boards?"
- Strong answer: Reflected origin plus credentials means any site can read responses; CSRF on state-changing routes; allow-list origins; SameSite=Lax; CSRF tokens or custom-header checks; what CORS does and does not protect.
- To move up: Explain CORS, CSRF and SameSite with a single worked attack on this app.

**DSO-05** · `src/server/index.ts` · *security*
- Flaw: No rate limiting (login, card creation, socket events), no security headers, no request-size policy beyond the default.
- Ask: "What stops someone scripting 10,000 card creations or password guesses? What headers would you add?"
- Strong answer: Rate limits by IP and by user (and per socket event); helmet, CSP (especially given markdown), HSTS; where limits belong (edge vs app); abuse of the broadcast path.
- To move up: Add a limiter to login and a CSP, and describe what each blocks.

**DSO-06** · `.github/workflows/ci.yml` · *quality*
- Flaw: Test failures never stop the pipeline; there is no typecheck, lint or build step.
- Ask: "What does this pipeline guarantee before code reaches production?"
- Strong answer: Nothing; required checks that actually fail; typecheck/lint/test as gates in order of speed; branch protection; encode standards as checks.
- To move up: Propose the required checks and what each catches.

**DSO-07** · `infra/main.tf` · *security*
- Flaw: Production secret has a default in code and is passed as a plain environment variable in the task definition (and so lives in Terraform state and the AWS console).
- Ask: "Where do the secrets live and who can read them? What does Terraform state contain?"
- Strong answer: Secrets Manager/SSM referenced by the task definition (secrets, not environment), IAM scoped to read them, state is sensitive, rotation, no defaults.
- To move up: Move the secret to Secrets Manager and show the task definition change.

**DSO-08** · `Dockerfile` · *delivery*
- Flaw: Dependency hygiene: --legacy-peer-deps hides conflicts, no lockfile enforcement (npm ci), no audit or update automation, an unpinned redis:latest in compose, and a markdown renderer with no sanitiser.
- Ask: "How do you know the dependencies we ship are safe and current, and what would you automate?"
- Strong answer: npm ci; audit/SCA in CI; Dependabot/Renovate with review; pin images by digest; prefer fixing the peer conflict; evaluate libraries for security posture.
- To move up: Set up automated dependency updates and describe the review rule.

### T3 · failure modes and trade-offs (S3)

**DSO-09** · `.github/workflows/ci.yml` · *delivery*
- Flaw: Every push to any branch builds a ':latest' image, runs terraform apply with no plan review, and force-deploys production with long-lived keys.
- Ask: "A teammate pushes an experimental branch. What happens to production?"
- Strong answer: Environments and approvals; plan on PR, apply on main with review; immutable image tags; OIDC instead of static keys; progressive rollout and rollback; separate infra and app pipelines; state locking.
- To move up: Draw the path from commit to production with the control at each step.
