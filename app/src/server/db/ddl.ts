// INTERVIEWER-ANNOTATION-START
// [DA-01 · T1 · performance] No indexes on cards.board_id, cards.column_id, board_members(user_id, board_id) or activity.board_id; the board load and every membership check scan tables.
//     Look near: CREATE TABLE IF NOT EXISTS cards
// [DA-02 · T1 · data-integrity] Email uniqueness is case-sensitive, so 'Dave@x' and 'dave@x' are two accounts; board_members has no primary key, so a user can be added to a board twice.
//     Look near: email TEXT NOT NULL UNIQUE
// [DA-05 · T2 · data-integrity] The activity table grows forever, every card change is stored as a full JSON snapshot in a text column, with no retention, partitioning or index for its reads.
//     Look near: payload TEXT NOT NULL
// [DA-06 · T2 · delivery] Schema is created by CREATE IF NOT EXISTS on every start, with no migrations; with three instances starting together they all race to run it, and changes to existing tables cannot be expressed.
//     Look near: // Runs on every start-up.
// [DA-07 · T3 · performance] Ordering is stored as dense integers, so inserting or moving a card means renumbering its neighbours (and all those writes conflict under concurrency).
//     Look near: position INTEGER NOT NULL
// INTERVIEWER-ANNOTATION-END
// Runs on every start-up.
export const DDL = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS boards (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS board_members (
  board_id INTEGER NOT NULL REFERENCES boards(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  role TEXT NOT NULL DEFAULT 'member'
);

CREATE TABLE IF NOT EXISTS columns (
  id SERIAL PRIMARY KEY,
  board_id INTEGER NOT NULL REFERENCES boards(id),
  title TEXT NOT NULL,
  position INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS cards (
  id SERIAL PRIMARY KEY,
  board_id INTEGER NOT NULL REFERENCES boards(id),
  column_id INTEGER NOT NULL REFERENCES columns(id),
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL,
  assignee_id INTEGER REFERENCES users(id),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS activity (
  id SERIAL PRIMARY KEY,
  board_id INTEGER NOT NULL REFERENCES boards(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
`
