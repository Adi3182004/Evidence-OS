
-- ==== ENUMS ====
create type public.app_role as enum ('administrator','investigator','analyst','viewer','guest');
create type public.case_priority as enum ('low','medium','high','critical');
create type public.case_status as enum ('open','active','pending','closed','archived');
create type public.evidence_status as enum ('new','verified','flagged','chain-broken');
create type public.processing_stage as enum ('uploaded','queued','processing','completed','failed','cancelled');
create type public.file_kind as enum ('image','video','audio','pdf','document','spreadsheet','email','archive','log','text','other');
create type public.task_status as enum ('todo','in-progress','review','done');
create type public.report_status as enum ('draft','generating','ready');

-- ==== SHARED FUNCTIONS ====
create or replace function public.update_updated_at_column()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

-- ==== PROFILES ====
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  email text,
  organization text,
  avatar_url text,
  initials text,
  avatar_color text default '#3B82F6',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Profiles are viewable by authenticated users" on public.profiles for select to authenticated using (true);
create policy "Users can insert own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update to authenticated using (auth.uid() = id);
create trigger profiles_updated_at before update on public.profiles for each row execute function public.update_updated_at_column();

-- ==== USER ROLES ====
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can view own roles" on public.user_roles for select to authenticated using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role);
$$;

create or replace function public.is_admin(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = 'administrator');
$$;

-- ==== SIGNUP TRIGGER ====
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare _initials text;
begin
  _initials := upper(substr(coalesce(new.raw_user_meta_data->>'display_name', new.email), 1, 2));
  insert into public.profiles (id, display_name, email, initials)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)), new.email, _initials);
  insert into public.user_roles (user_id, role) values (new.id, 'investigator');
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ==== CASES ====
create table public.cases (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  description text default '',
  priority public.case_priority not null default 'medium',
  status public.case_status not null default 'open',
  owner_id uuid references auth.users(id) on delete set null,
  location text,
  tags text[] not null default '{}',
  start_date date default current_date,
  end_date date,
  progress int not null default 0,
  risk int not null default 0,
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.cases to authenticated;
grant all on public.cases to service_role;
alter table public.cases enable row level security;
create trigger cases_updated_at before update on public.cases for each row execute function public.update_updated_at_column();

-- ==== CASE MEMBERS ====
create table public.case_members (
  case_id uuid not null references public.cases(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member',
  added_at timestamptz not null default now(),
  primary key (case_id, user_id)
);
grant select, insert, update, delete on public.case_members to authenticated;
grant all on public.case_members to service_role;
alter table public.case_members enable row level security;

create or replace function public.is_case_member(_case_id uuid, _user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.case_members where case_id = _case_id and user_id = _user_id
  ) or exists (
    select 1 from public.cases where id = _case_id and owner_id = _user_id
  ) or public.is_admin(_user_id);
$$;

-- Case policies (defined after helper)
create policy "View cases you belong to" on public.cases for select to authenticated
  using (public.is_case_member(id, auth.uid()));
create policy "Authenticated can create cases" on public.cases for insert to authenticated
  with check (auth.uid() = owner_id);
create policy "Members can update cases" on public.cases for update to authenticated
  using (public.is_case_member(id, auth.uid()));
create policy "Owner or admin can delete cases" on public.cases for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin(auth.uid()));

-- Case members policies
create policy "View members of your cases" on public.case_members for select to authenticated
  using (public.is_case_member(case_id, auth.uid()));
create policy "Members can add members" on public.case_members for insert to authenticated
  with check (public.is_case_member(case_id, auth.uid()));
create policy "Members can remove members" on public.case_members for delete to authenticated
  using (public.is_case_member(case_id, auth.uid()));

-- ==== EVIDENCE ====
create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  name text not null,
  kind public.file_kind not null default 'other',
  size bigint not null default 0,
  hash text,
  storage_path text,
  uploaded_by uuid references auth.users(id) on delete set null,
  status public.evidence_status not null default 'new',
  processing public.processing_stage not null default 'uploaded',
  progress int not null default 0,
  tags text[] not null default '{}',
  labels text[] not null default '{}',
  bookmarked boolean not null default false,
  version int not null default 1,
  ai_summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.evidence to authenticated;
grant all on public.evidence to service_role;
alter table public.evidence enable row level security;
create trigger evidence_updated_at before update on public.evidence for each row execute function public.update_updated_at_column();
create policy "Members view evidence" on public.evidence for select to authenticated using (public.is_case_member(case_id, auth.uid()));
create policy "Members insert evidence" on public.evidence for insert to authenticated with check (public.is_case_member(case_id, auth.uid()));
create policy "Members update evidence" on public.evidence for update to authenticated using (public.is_case_member(case_id, auth.uid()));
create policy "Members delete evidence" on public.evidence for delete to authenticated using (public.is_case_member(case_id, auth.uid()));

-- ==== TIMELINE EVENTS ====
create table public.timeline_events (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  ts timestamptz not null,
  title text not null,
  kind text not null default 'note',
  actor text,
  location text,
  description text,
  confidence numeric,
  linked_files uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.timeline_events to authenticated;
grant all on public.timeline_events to service_role;
alter table public.timeline_events enable row level security;
create policy "Members view timeline" on public.timeline_events for select to authenticated using (public.is_case_member(case_id, auth.uid()));
create policy "Members write timeline" on public.timeline_events for all to authenticated using (public.is_case_member(case_id, auth.uid())) with check (public.is_case_member(case_id, auth.uid()));

-- ==== PEOPLE ====
create table public.people (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  name text not null, alias text, role text, risk int default 0,
  phone text, email text, location text, organization text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.people to authenticated;
grant all on public.people to service_role;
alter table public.people enable row level security;
create policy "Members access people" on public.people for all to authenticated using (public.is_case_member(case_id, auth.uid())) with check (public.is_case_member(case_id, auth.uid()));

-- ==== VEHICLES ====
create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  plate text not null, make text, model text, color text, year int,
  owner text, sightings int default 0,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.vehicles to authenticated;
grant all on public.vehicles to service_role;
alter table public.vehicles enable row level security;
create policy "Members access vehicles" on public.vehicles for all to authenticated using (public.is_case_member(case_id, auth.uid())) with check (public.is_case_member(case_id, auth.uid()));

-- ==== ORGANIZATIONS ====
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  name text not null, type text, country text, risk int default 0,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.organizations to authenticated;
grant all on public.organizations to service_role;
alter table public.organizations enable row level security;
create policy "Members access orgs" on public.organizations for all to authenticated using (public.is_case_member(case_id, auth.uid())) with check (public.is_case_member(case_id, auth.uid()));

-- ==== TASKS ====
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  title text not null, description text,
  status public.task_status not null default 'todo',
  priority public.case_priority not null default 'medium',
  assignee_id uuid references auth.users(id) on delete set null,
  due_date timestamptz,
  checklist jsonb not null default '[]'::jsonb,
  comments_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.tasks to authenticated;
grant all on public.tasks to service_role;
alter table public.tasks enable row level security;
create trigger tasks_updated_at before update on public.tasks for each row execute function public.update_updated_at_column();
create policy "Members access tasks" on public.tasks for all to authenticated using (public.is_case_member(case_id, auth.uid())) with check (public.is_case_member(case_id, auth.uid()));

-- ==== REPORTS ====
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  title text not null, template text not null,
  status public.report_status not null default 'draft',
  author_id uuid references auth.users(id) on delete set null,
  pages int default 0,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.reports to authenticated;
grant all on public.reports to service_role;
alter table public.reports enable row level security;
create policy "Members access reports" on public.reports for all to authenticated using (public.is_case_member(case_id, auth.uid())) with check (public.is_case_member(case_id, auth.uid()));

-- ==== NOTIFICATIONS ====
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  case_id uuid references public.cases(id) on delete set null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "Users view own notifications" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "Users update own notifications" on public.notifications for update to authenticated using (user_id = auth.uid());
create policy "Users insert own notifications" on public.notifications for insert to authenticated with check (user_id = auth.uid());
create policy "Users delete own notifications" on public.notifications for delete to authenticated using (user_id = auth.uid());

-- ==== AUDIT LOG ====
create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  verb text not null,
  target text not null,
  case_id uuid references public.cases(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
grant select, insert on public.audit_log to authenticated;
grant all on public.audit_log to service_role;
alter table public.audit_log enable row level security;
create policy "Members view case audit" on public.audit_log for select to authenticated using (case_id is null or public.is_case_member(case_id, auth.uid()));
create policy "Authenticated write audit" on public.audit_log for insert to authenticated with check (actor_id = auth.uid());

-- ==== STORAGE POLICIES on evidence bucket ====
create policy "Case members can read evidence files"
on storage.objects for select to authenticated
using (
  bucket_id = 'evidence' and
  public.is_case_member(
    (split_part(name, '/', 1))::uuid,
    auth.uid()
  )
);
create policy "Case members can upload evidence files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'evidence' and
  public.is_case_member(
    (split_part(name, '/', 1))::uuid,
    auth.uid()
  )
);
create policy "Case members can update evidence files"
on storage.objects for update to authenticated
using (
  bucket_id = 'evidence' and
  public.is_case_member(
    (split_part(name, '/', 1))::uuid,
    auth.uid()
  )
);
create policy "Case members can delete evidence files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'evidence' and
  public.is_case_member(
    (split_part(name, '/', 1))::uuid,
    auth.uid()
  )
);
