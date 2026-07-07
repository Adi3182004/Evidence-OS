
create extension if not exists vector;

alter table public.evidence
  add column if not exists embedding vector(1536),
  add column if not exists detections_status text default 'pending',
  add column if not exists ai_entities jsonb default '[]'::jsonb;

create index if not exists evidence_embedding_idx
  on public.evidence using hnsw (embedding vector_cosine_ops);

create table if not exists public.detections (
  id uuid primary key default gen_random_uuid(),
  evidence_id uuid not null references public.evidence(id) on delete cascade,
  case_id uuid not null references public.cases(id) on delete cascade,
  kind text not null check (kind in ('face','object','license_plate','text_region')),
  label text,
  confidence numeric,
  bbox jsonb,
  metadata jsonb default '{}'::jsonb,
  linked_entity_type text,
  linked_entity_id uuid,
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on public.detections to authenticated;
grant all on public.detections to service_role;

alter table public.detections enable row level security;

create policy "case members view detections" on public.detections for select to authenticated
  using (public.is_case_member(case_id, auth.uid()));
create policy "case members insert detections" on public.detections for insert to authenticated
  with check (public.is_case_member(case_id, auth.uid()));
create policy "case members update detections" on public.detections for update to authenticated
  using (public.is_case_member(case_id, auth.uid()));
create policy "case members delete detections" on public.detections for delete to authenticated
  using (public.is_case_member(case_id, auth.uid()));

create index if not exists detections_evidence_idx on public.detections(evidence_id);
create index if not exists detections_case_idx on public.detections(case_id);
create index if not exists detections_kind_idx on public.detections(kind);

create or replace function public.match_evidence(
  query_embedding vector(1536),
  match_count int default 10,
  exclude_id uuid default null
)
returns table (
  id uuid,
  case_id uuid,
  name text,
  kind text,
  similarity float
)
language sql stable security definer set search_path = public
as $$
  select e.id, e.case_id, e.name, e.kind::text,
    1 - (e.embedding <=> query_embedding) as similarity
  from public.evidence e
  where e.embedding is not null
    and (exclude_id is null or e.id <> exclude_id)
    and public.is_case_member(e.case_id, auth.uid())
  order by e.embedding <=> query_embedding
  limit match_count;
$$;
