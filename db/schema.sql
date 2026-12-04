create table if not exists notes (
  id int primary key, -- index in sorted file order; the graph and /api/chat refer to notes by it
  label text not null,
  grp text not null,
  excerpt text not null
);
create table if not exists links (
  source int not null references notes(id) on delete cascade,
  target int not null references notes(id) on delete cascade,
  primary key (source, target),
  check (source < target)
);
create table if not exists messages ( -- chat history, replaces the in-memory deque
  id bigserial primary key,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
