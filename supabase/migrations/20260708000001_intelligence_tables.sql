-- ============================================================
-- EVIDENCE OS — Migration: New Intelligence Tables
-- communication_events, analysis_findings, timeline_gaps,
-- contradictions, recommendations, entity_resolution_candidates,
-- custody_events, assistant_conversations, assistant_messages
-- ============================================================

-- ==== COMMUNICATION EVENTS ====
create table if not exists public.communication_events (
  id            uuid primary key default gen_random_uuid(),
  case_id       uuid not null references public.cases(id) on delete cascade,
  evidence_id   uuid references public.evidence(id) on delete set null,
  sender        text not null,
  recipients    text[] not null default '{}',
  channel       text not null default 'unknown',
  ts            timestamptz not null,
  message_text  text,
  subject       text,
  thread_id     text,
  attachment_count int not null default 0,
  duration      text,
  audio_url     text,
  meta          jsonb not null default '{}',
  created_at    timestamptz not null default now()
);
create index if not exists comm_events_case_id_idx on public.communication_events(case_id);
create index if not exists comm_events_sender_idx on public.communication_events(sender);
create index if not exists comm_events_ts_idx on public.communication_events(ts);
grant select, insert, update, delete on public.communication_events to authenticated;
grant all on public.communication_events to service_role;
alter table public.communication_events enable row level security;
create policy "Case members can manage communication events" on public.communication_events
  for all to authenticated using (
    exists (select 1 from public.case_members where case_id = communication_events.case_id and user_id = auth.uid())
    or exists (select 1 from public.cases where id = communication_events.case_id and owner_id = auth.uid())
  );

-- ==== ANALYSIS FINDINGS ====
create type public.finding_kind as enum (
  'gap', 'contradiction', 'spike', 'silence', 'anomaly', 'duplicate',
  'new_connection', 'suspicious_sequence', 'risk_flag', 'recommendation'
);

create table if not exists public.analysis_findings (
  id              uuid primary key default gen_random_uuid(),
  case_id         uuid not null references public.cases(id) on delete cascade,
  kind            public.finding_kind not null,
  title           text not null,
  description     text,
  confidence      numeric(5,2) not null default 0,
  severity        text not null default 'medium', -- low | medium | high | critical
  evidence_ids    uuid[] not null default '{}',
  timeline_ids    uuid[] not null default '{}',
  entity_refs     jsonb not null default '[]',
  meta            jsonb not null default '{}',
  dismissed       boolean not null default false,
  dismissed_by    uuid references auth.users(id) on delete set null,
  dismissed_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists findings_case_id_idx on public.analysis_findings(case_id);
create index if not exists findings_kind_idx on public.analysis_findings(kind);
grant select, insert, update, delete on public.analysis_findings to authenticated;
grant all on public.analysis_findings to service_role;
alter table public.analysis_findings enable row level security;
create policy "Case members can manage findings" on public.analysis_findings
  for all to authenticated using (
    exists (select 1 from public.case_members where case_id = analysis_findings.case_id and user_id = auth.uid())
    or exists (select 1 from public.cases where id = analysis_findings.case_id and owner_id = auth.uid())
  );
create trigger findings_updated_at before update on public.analysis_findings
  for each row execute function public.update_updated_at_column();

-- ==== ENTITY RESOLUTION CANDIDATES ====
create type public.resolution_decision as enum ('pending', 'merged', 'rejected');

create table if not exists public.entity_resolution_candidates (
  id              uuid primary key default gen_random_uuid(),
  case_id         uuid not null references public.cases(id) on delete cascade,
  entity_a_id     text not null,
  entity_a_kind   text not null,
  entity_a_label  text not null,
  entity_b_id     text not null,
  entity_b_kind   text not null,
  entity_b_label  text not null,
  match_score     numeric(5,3) not null,
  signals         jsonb not null default '[]',
  conflicts       jsonb not null default '[]',
  decision        public.resolution_decision not null default 'pending',
  decided_by      uuid references auth.users(id) on delete set null,
  decided_at      timestamptz,
  created_at      timestamptz not null default now()
);
create index if not exists erc_case_id_idx on public.entity_resolution_candidates(case_id);
grant select, insert, update, delete on public.entity_resolution_candidates to authenticated;
grant all on public.entity_resolution_candidates to service_role;
alter table public.entity_resolution_candidates enable row level security;
create policy "Case members can manage entity candidates" on public.entity_resolution_candidates
  for all to authenticated using (
    exists (select 1 from public.case_members where case_id = entity_resolution_candidates.case_id and user_id = auth.uid())
    or exists (select 1 from public.cases where id = entity_resolution_candidates.case_id and owner_id = auth.uid())
  );

-- ==== CUSTODY EVENTS ====
create type public.custody_verb as enum (
  'uploaded', 'viewed', 'downloaded', 'analysed', 'annotated',
  'exported', 'hash_verified', 'shared', 'redacted', 'deleted'
);

create table if not exists public.custody_events (
  id           uuid primary key default gen_random_uuid(),
  evidence_id  uuid not null references public.evidence(id) on delete cascade,
  case_id      uuid not null references public.cases(id) on delete cascade,
  actor_id     uuid references auth.users(id) on delete set null,
  verb         public.custody_verb not null,
  note         text,
  hash_match   boolean,
  ip_address   text,
  meta         jsonb not null default '{}',
  created_at   timestamptz not null default now()
);
create index if not exists custody_evidence_idx on public.custody_events(evidence_id);
create index if not exists custody_case_idx on public.custody_events(case_id);
grant select, insert on public.custody_events to authenticated;
grant all on public.custody_events to service_role;
alter table public.custody_events enable row level security;
create policy "Case members can view custody" on public.custody_events
  for select to authenticated using (
    exists (select 1 from public.case_members where case_id = custody_events.case_id and user_id = auth.uid())
    or exists (select 1 from public.cases where id = custody_events.case_id and owner_id = auth.uid())
  );
create policy "Authenticated users can insert custody" on public.custody_events
  for insert to authenticated with check (auth.uid() = actor_id);

-- ==== AI ASSISTANT CONVERSATIONS ====
create table if not exists public.assistant_conversations (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null references auth.users(id) on delete cascade,
  case_id   uuid references public.cases(id) on delete set null,
  title     text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists asst_conv_user_idx on public.assistant_conversations(user_id);
grant select, insert, update, delete on public.assistant_conversations to authenticated;
grant all on public.assistant_conversations to service_role;
alter table public.assistant_conversations enable row level security;
create policy "Users own their conversations" on public.assistant_conversations
  for all to authenticated using (auth.uid() = user_id);
create trigger asst_conv_updated_at before update on public.assistant_conversations
  for each row execute function public.update_updated_at_column();

-- ==== AI ASSISTANT MESSAGES ====
create table if not exists public.assistant_messages (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references public.assistant_conversations(id) on delete cascade,
  role             text not null check (role in ('user', 'assistant')),
  content          text not null,
  sources          jsonb not null default '[]',
  created_at       timestamptz not null default now()
);
create index if not exists asst_msg_conv_idx on public.assistant_messages(conversation_id);
grant select, insert on public.assistant_messages to authenticated;
grant all on public.assistant_messages to service_role;
alter table public.assistant_messages enable row level security;
create policy "Users own conversation messages" on public.assistant_messages
  for all to authenticated using (
    exists (select 1 from public.assistant_conversations where id = assistant_messages.conversation_id and user_id = auth.uid())
  );

-- ==== ADD lat/lng TO LOCATIONS IF MISSING ====
alter table public.locations add column if not exists lat double precision;
alter table public.locations add column if not exists lng double precision;

-- ==== ADD summary COLUMN TO REPORTS IF MISSING ====
alter table public.reports add column if not exists summary text;

-- ==== ADD error_message TO PROCESSING_JOBS IF MISSING ====
alter table public.processing_jobs add column if not exists error_message text;
