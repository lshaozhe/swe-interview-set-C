# Set C · CoBoard (real-time collaboration)

Technical interview set for the Software Engineering skills: a realistic, intentionally flawed **TypeScript** web app. Interviewer-facing. See `interviewer/INTERVIEW_GUIDE.md` first.

**Theme:** shared state, websockets and scale-out. Set A is a multi-tenant dashboard and Set B a transactional payments app; Set C is a collaborative real-time app: cookie sessions, authorisation across REST and sockets, optimistic UI, ordering and conflicts, and a containerised multi-instance deployment.

## Layout

| Path | Share with the engineer? |
|---|---|
| `app/` the codebase to review (clean, no hints) | **Yes** (`npm run package:candidate`) |
| `interviewer/INTERVIEW_GUIDE.md` how to run the session | No |
| `interviewer/flaws.yaml` the answer key (55 flaws, tiered, with probes, strong answers, growth pointers) | No |
| `interviewer/PROBES.md` printable probe sheet, generated from the key | No |
| `interviewer/proofs/` tests proving flaws are real (pass while the flaw exists) | No |
| `interviewer/SCORESHEET.md`, `MEMO_TEMPLATE.md` | No |

## Commands

```bash
npm install                 # tooling for the checks (yaml)
npm run check               # answer key still matches the code; prints coverage
npm run proofs              # installs app deps if needed, runs the proof tests
npm run probes              # regenerate interviewer/PROBES.md from flaws.yaml
npm run package:candidate   # dist/swe-interview-set-C-candidate.zip (app/ only)
cd app && npm test          # the app's own tests (these should be green)
```

## Coverage

| Skill | T1 | T2 | T3 | Total |
|---|---|---|---|---|
| Frontend | 3 | 7 | 1 | 11 |
| Backend | 4 | 4 | 1 | 9 |
| Cloud Application | 4 | 3 | 2 | 9 |
| Software Architecture | 1 | 5 | 3 | 9 |
| Data Architecture | 2 | 4 | 2 | 8 |
| DevSecOps | 3 | 5 | 1 | 9 |

Run `npm run check` for the current numbers and lens coverage.

## What was verified

- `app/`: typecheck clean, 20 tests passing.
- `interviewer/proofs/`: 15 proofs pass, one per demonstrable flaw.
- `flaws.yaml`: every anchor exists in the code.
- **Not verified:** Terraform (`infra/main.tf`) and the GitHub workflow were written by hand and not executed. Dockerfile not built. Browser behaviour (drag and drop, reconnect) was not exercised in a real browser.

## Known intentional properties of the app

- The suite is green, and the realtime test uses fixed sleeps on purpose (see SA-07). On a very slow machine it may be flaky, which is part of the point.
- The large board is seeded at start-up only (not in tests) to make rendering cost visible.
- Runs on an embedded Postgres (PGlite) for zero setup; treat it as Postgres 16.
