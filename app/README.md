# CoBoard

A small collaborative kanban board for teams. Boards have columns and cards; several people can work on the same board at once and see each other's changes as they happen.

> **Your task.** Treat this as a code review of a codebase you have just inherited from another team. Explore it however you like and tell us what you notice: what concerns you, what you would change first, and why. There are no trick questions. We are interested in how you think, not whether you reach a particular answer.

## Stack

- **Frontend:** React 19, TypeScript, Vite, React Router, TanStack Query, Zustand, marked (markdown)
- **Backend:** Node.js, Express 5, express-session (cookie sessions), Socket.IO, Zod, Drizzle ORM
- **Database:** Postgres 16 semantics (an embedded Postgres is used so the app runs with no setup)
- **Tests:** Vitest, Testing Library, Supertest, socket.io-client
- **Delivery:** Docker, Terraform (AWS ECS Fargate behind an ALB), GitHub Actions

## User stories

- **Member:** *"I want to see the boards I belong to, with their columns and cards."*
- **Member:** *"I want to add, edit (markdown), move and delete cards, so the board reflects the state of our work."*
- **Member:** *"I want to see my teammates' changes as they happen, without refreshing."*
- **Member:** *"I want to search for cards across my boards."*
- **Member:** *"I want an activity history for each board."*

## Run it

```bash
npm install
npm run dev:server   # API and websockets on http://localhost:3001
npm run dev:client   # UI on http://localhost:5173
npm test
npm run typecheck
```

Demo accounts (password `password123`): `alice@coboard.test`, `bob@coboard.test`, `carol@coboard.test`. A large board ("Backlog (large)", 400 cards) is seeded for Alice.

## Layout

```
src/client/    React app (pages, components, hooks, store)
src/server/    Express API, Socket.IO, services, db
src/shared/    Schemas and types shared by client and server
tests/         Server and client tests
infra/         Terraform for the ECS service and load balancer
```
