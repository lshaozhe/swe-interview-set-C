# CoBoard · Technical Interview Guide (Set C)

**Interviewer only. Never share this folder with the engineer.** Share `app/` (or run `npm run package:candidate`).

## 1. What this interview is for

A one-on-one technical conversation to see where an engineer stands across the six Software Engineering skills, so we can guide their growth and see where the cohort needs support. It is **not** a ranking or a performance review. The levels you record are **indicative**; any formal level is validated elsewhere.

Principles that shape everything below:

1. **Abilities, not knowledge.** "Can name a load balancer" is not evidence. "Can explain why *this* system needs one and what breaks without it" is.
2. **Ask "why" and "what breaks" about their own work first.** Tool names are easy; reasoning about a system they built is the quickest test of ability.
3. **Candidate-led.** What they notice first, how deep they go unprompted, and how they respond to a nudge tell you more than a checklist hit.
4. **A conversation between peers.** Do not correct immediately; ask a question that points the way. How they respond to guidance is evidence too.
5. **Fundamentals matter more with AI.** Engineers stay accountable for code whoever wrote it. Include the AI-review exercise (section 6) when time allows.

## 2. What is in this repo

| Path | What | Who sees it |
|---|---|---|
| `app/` | The codebase to review: CoBoard, a real-time collaborative kanban board (React + TypeScript, Zustand, TanStack Query, Express with cookie sessions, Socket.IO, embedded Postgres, Docker, Terraform on ECS Fargate, GitHub Actions). It has **no hints in it**. | Engineer |
| `interviewer/flaws.yaml` | The answer key: every planted flaw with file, tier, probe, strong answer and growth pointer. | You |
| `interviewer/PROBES.md` | Print-friendly probe sheet generated from the key. | You |
| `interviewer/proofs/` | Tests that **pass while a flaw exists**, proving it is real. They fail once someone fixes it. | You |
| `interviewer/SCORESHEET.md` | Indicative-level guide and note-taking sheet. | You |
| `interviewer/MEMO_TEMPLATE.md` | Write-up to give back to the engineer. | You |

Commands (from this folder): `npm run check` (answer key still matches the code), `npm run proofs`, `npm run package:candidate`.

## 3. Before the session

- Decide the purpose out loud with your co-interviewer: gauging standing and guiding growth, not selecting.
- Either send `app/` **24 hours ahead** (tests async reading and prioritisation) or give **10 minutes of silent exploration** at the start (tests live instincts). Say which you chose in your notes.
- Ask the engineer to **bring one system they own or have worked on** (a diagram or just their memory is fine). You will use it in the warm-up.
- Have `PROBES.md` open but out of sight. Do not read from it.
- One person asks, one person writes notes. Record observations, not adjectives.

## 4. Session plan (75 minutes)

| Phase | Min | What you are doing |
|---|---|---|
| Welcome and stance | 5 | Say what this is and is not. Remind them to think aloud. |
| Own-system warm-up | 10 | "Walk me through a system you work on. Why is it shaped like that? What breaks if I remove X?" Pick two components and ask *why is it there* and *what would break without it*. |
| Open exploration | 10 | They read the repo. You stay quiet and note where they start, what they open first, whether they look at tests, infra and CI. Then: "What have you found so far?" |
| Guided deep-dives | 30 | 3 to 4 skills (see section 5). Depth beats breadth. |
| AI-review exercise (optional) | 10 | Section 6. Swap for a deep-dive if short on time. |
| Closing | 10 | "Where do you want to grow?" and their questions. How they use this time tells you what they value. |

**The ladder for every probe.** Open prompt → "what else?" → "why does it matter in production?" → "how would you fix it, and how would you prove the fix?" → "what breaks if…?". Where they stop climbing is your evidence for the tier. Stop when you have it. Do not interrogate.

## 5. Choosing deep-dives

- Always include **their primary skill** and **one they are less sure of**. Look for how they reason when out of their depth, not whether they know the answer.
- Early-career engineers: **core build skills first (frontend, backend, data architecture)**. Treat DevSecOps and architecture as bonus signal, not a gap.
- Use `PROBES.md` by skill. The starter prompts below open each area without giving anything away:

| Skill | Starter prompt |
|---|---|
| Frontend | "Open a board in two browsers and drag a card in one. What do you notice about how it is built and how it behaves?" |
| Backend | "Walk me through what happens, on the server, when I drag a card to another column." |
| Data Architecture | "A team has used a board for two years: 50,000 cards, millions of activity rows. What concerns you about the data model?" |
| Software Architecture | "If we add notifications, webhooks and an audit trail on top of this, how does the structure cope? What would you change first?" |
| Cloud Application Engineering | "Walk me through the infrastructure and the container. We run three instances; what behaves differently from one?" |
| DevSecOps | "Imagine you are doing the security review before go-live. What do you flag, in what order, and what would you automate?" |

## 5b. Cross-file chains (the best signal)

Engineers who connect issues across files are showing S3 thinking. If they notice one end of a chain, ask what it combines with.

- **Acting as someone else:** FE-01 (unsanitised markdown, stored XSS) → DSO-04 (any origin may make credentialed requests) → BE-01 (no ownership check on cards). Ask: *"I write a card that someone else opens. What can my card do, and to whom?"*
- **Three ways to read another board:** BE-02 (search) + BE-03 (unauthenticated room join) + BE-04 (global broadcast). Ask: *"List every way I could read cards from a board I am not on."* (Strong engineers think about REST, search, and websockets as separate surfaces.)
- **Drag corrupts order:** FE-06 (no rollback) + BE-07 (non-atomic shifts) + DA-07 (integer positions) + DA-08 (duplicate positions). Ask: *"Two people reorder the same column. Follow it from the drag to the database and back."*
- **Split brain at three instances:** CL-09 + SA-06 (in-memory sessions, presence, rooms) + CL-08 (idle timeout and ping) + FE-10 (no resync). Ask: *"We scaled to three instances and users report random logouts and missing updates. Why?"*
- **Green tests, broken product:** SA-07 + SA-08 + SA-09 + DSO-06. Ask: *"The suite is green and CI is green. Why might both be misleading?"*

## 5c. Closing discussion (pick one, 7 to 10 minutes)

- **Scale:** *"A customer wants 2,000 people on one board. What breaks first, and how would you find out before they do?"*
- **Security incident:** *"A user says they saw a card from a team they are not in. Where do you start, and what do you do in the first hour?"*
- **Performance:** *"Dragging feels slow for some users. Walk me through how you would establish where the time goes, on the client and the server."*
- **Operations:** *"We need to deploy during the working day without anyone losing their place. What has to be true of this system?"*

## 6. AI-review exercise (optional, 10 minutes)

*"An AI agent produced this change and the tests pass. Review it as if a teammate sent it."*

Hand over this diff (it adds "optimistic locking" to card edits; the agent's own summary says *"Prevents lost updates by rejecting stale saves. Tests pass."*):

```ts
cardsRouter.patch('/:id', async (req, res) => {
  const id = Number(req.params.id)
  const [current] = await db.select().from(cards).where(eq(cards.id, id))
  if (new Date(req.body.updatedAt) < current.updatedAt) {
    return res.status(409).json({ error: 'Card was changed by someone else' })
  }
  const card = await updateCard(id, req.session.userId!, req.body)
  res.json(card)
})
```

Strong reviewers notice: if `updatedAt` is missing or malformed, `new Date(undefined) < x` is `false` so the check is silently skipped (a client can bypass it by omitting the field); it still checks then writes in separate statements, so two concurrent saves both pass (a conditional `UPDATE ... WHERE version = $n` is the safe form); timestamps are a weak version (precision, clock and rounding), a version column is better; there is still no membership check; the client has no conflict UI so the 409 is a dead end; and the passing tests only exercise the sequential case. They ask how they would prove it with a concurrent test.

What to look for: do they read behaviour, not lines; do they ask what would prove it works; do they notice what the tests do not cover; would they merge it, and under what conditions. Strong engineers specify how they would verify it, not just what looks wrong.

## 7. Scoring

Record **one indicative level per skill**, plus Communication. Use `SCORESHEET.md`. In short:

| Level | Evidence |
|---|---|
| Below S1 | Misses most T1 issues, or spots them but cannot explain the impact. |
| **S1** | Spots most T1 issues in the skill and explains why they matter. Needs direction to fix. |
| **S2** | T1 clean and most T2 in the skill. Designs a fix, explains why and what breaks in production, and says how they would prove it. Works independently. |
| **S3** | Reaches T3: failure modes, trade-offs, cross-cutting impact. Can teach it back. |

Evidence over feel: each level needs a sentence of **what we saw** in observable terms, and each skill gets a **"to move up"** pointer taken from the `grow` field of the flaws they stumbled on. Do not average skills into one score.

**Red flags worth noting (as observations, not verdicts):** cannot reason about things they have not seen; proposes a rewrite before understanding the system; lists tools rather than principles; spots issues but cannot say what they cost in production.

**Green flags:** quantifies impact ("that is 101 queries for a page of 100"); proposes trade-offs, not only fixes; asks clarifying questions before redesigning; notices what is **missing** (no tests for money movement, no alarms, no audit trail); can explain AI-generated code without the AI.

## 8. After the session

1. Within 24 hours, fill in `MEMO_TEMPLATE.md` for the engineer. Three focus areas maximum; each must be something they can do in the next two weeks.
2. Record one row per skill per engineer in the team's score sheet so the cohort view is a formula, not a re-read of memos.
3. Note anything that suggests the **question** was unfair (everyone misses it, or it hinges on one library) and tell the maintainer. Adjust the key, not the person.
