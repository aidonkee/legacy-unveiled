-- Шаги 2.1–2.3 плана: схема данных, RLS, профиль и счёт кредитов при регистрации.
--
-- Принципы:
--   * каждая таблица под RLS; пользователь видит только свои строки;
--   * результаты работы (файлы, анализ, агенты, проверки) пишет только воркер ролью с обходом RLS;
--   * кредиты и платежи меняются только серверными функциями (фаза 8), журнал кредитов неизменяем;
--   * роль anon не имеет доступа ни к одной таблице.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Общие функции
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Профили
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  github_login text,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Проекты и исходники
-- ---------------------------------------------------------------------------

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  status text not null default 'created'
    check (status in ('created', 'importing', 'ready', 'failed')),
  status_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_owner_id_idx on public.projects (owner_id, created_at desc);

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

/** Владелец проекта: используется в политиках дочерних таблиц. */
create or replace function public.owns_project(target_project_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1 from public.projects p
    where p.id = target_project_id and p.owner_id = (select auth.uid())
  );
$$;

create table public.project_sources (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null check (kind in ('github', 'zip')),
  github_owner text,
  github_repo text,
  git_ref text,
  commit_sha text check (commit_sha is null or commit_sha ~ '^[0-9a-f]{40}$'),
  storage_path text,
  created_at timestamptz not null default now(),
  constraint project_sources_github_fields check (
    kind <> 'github' or (github_owner is not null and github_repo is not null)
  ),
  constraint project_sources_zip_fields check (kind <> 'zip' or storage_path is not null)
);
create index project_sources_project_id_idx on public.project_sources (project_id);

create table public.project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  path text not null check (char_length(path) between 1 and 1024),
  language text not null,
  encoding text not null,
  size_bytes integer not null check (size_bytes >= 0),
  line_count integer not null check (line_count >= 0),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  content text not null,
  created_at timestamptz not null default now(),
  unique (project_id, path)
);

-- ---------------------------------------------------------------------------
-- Статический анализ (фаза 4)
-- ---------------------------------------------------------------------------

create table public.analysis_runs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  status text not null default 'queued'
    check (status in ('queued', 'running', 'succeeded', 'failed', 'cancelled')),
  error text,
  metrics jsonb,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create index analysis_runs_project_id_idx on public.analysis_runs (project_id, created_at desc);

create table public.issues (
  id uuid primary key default gen_random_uuid(),
  analysis_run_id uuid not null references public.analysis_runs (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  file_id uuid not null references public.project_files (id) on delete cascade,
  rule_id text not null,
  severity text not null check (severity in ('critical', 'high', 'medium', 'low', 'info')),
  message text not null,
  start_line integer not null check (start_line >= 1),
  end_line integer not null,
  evidence jsonb,
  created_at timestamptz not null default now(),
  check (end_line >= start_line)
);
create index issues_run_idx on public.issues (analysis_run_id);
create index issues_file_idx on public.issues (file_id);
create index issues_project_idx on public.issues (project_id);

create table public.graph_nodes (
  id uuid primary key default gen_random_uuid(),
  analysis_run_id uuid not null references public.analysis_runs (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null check (kind in ('file', 'function', 'class', 'method', 'table', 'endpoint', 'page', 'form')),
  key text not null,
  label text not null,
  file_id uuid references public.project_files (id) on delete cascade,
  start_line integer check (start_line is null or start_line >= 1),
  end_line integer,
  data jsonb,
  unique (analysis_run_id, key),
  check (end_line is null or (start_line is not null and end_line >= start_line))
);
create index graph_nodes_project_idx on public.graph_nodes (project_id);

create table public.graph_edges (
  id uuid primary key default gen_random_uuid(),
  analysis_run_id uuid not null references public.analysis_runs (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null check (kind in ('includes', 'calls', 'reads_table', 'writes_table', 'requests', 'submits', 'defines')),
  source_node_id uuid not null references public.graph_nodes (id) on delete cascade,
  target_node_id uuid not null references public.graph_nodes (id) on delete cascade,
  file_id uuid not null references public.project_files (id) on delete cascade,
  start_line integer not null check (start_line >= 1),
  end_line integer not null,
  check (end_line >= start_line)
);
create index graph_edges_run_idx on public.graph_edges (analysis_run_id);
create index graph_edges_source_idx on public.graph_edges (source_node_id);
create index graph_edges_target_idx on public.graph_edges (target_node_id);
create index graph_edges_project_idx on public.graph_edges (project_id);

-- ---------------------------------------------------------------------------
-- Миграция агентами (фазы 6–7)
-- ---------------------------------------------------------------------------

create table public.migration_runs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  analysis_run_id uuid references public.analysis_runs (id) on delete set null,
  status text not null default 'queued'
    check (status in ('queued', 'running', 'succeeded', 'failed', 'cancelled')),
  estimated_credits bigint check (estimated_credits is null or estimated_credits >= 0),
  reserved_credits bigint not null default 0 check (reserved_credits >= 0),
  spent_credits bigint not null default 0 check (spent_credits >= 0),
  error text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create index migration_runs_project_idx on public.migration_runs (project_id, created_at desc);

create table public.agent_steps (
  id uuid primary key default gen_random_uuid(),
  migration_run_id uuid not null references public.migration_runs (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  role text not null check (role in ('architect', 'validator', 'planner', 'orchestrator', 'coder', 'reviewer', 'chat')),
  provider text,
  model text,
  status text not null check (status in ('running', 'succeeded', 'failed', 'rejected')),
  input jsonb,
  output jsonb,
  error text,
  input_tokens integer not null default 0 check (input_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0),
  cache_read_tokens integer not null default 0 check (cache_read_tokens >= 0),
  cache_write_tokens integer not null default 0 check (cache_write_tokens >= 0),
  cost_usd numeric(12, 6) not null default 0 check (cost_usd >= 0),
  duration_ms integer check (duration_ms is null or duration_ms >= 0),
  created_at timestamptz not null default now()
);
create index agent_steps_run_idx on public.agent_steps (migration_run_id, created_at);
create index agent_steps_project_idx on public.agent_steps (project_id);

create table public.generated_files (
  id uuid primary key default gen_random_uuid(),
  migration_run_id uuid not null references public.migration_runs (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  path text not null check (char_length(path) between 1 and 1024),
  module text,
  content text not null,
  created_at timestamptz not null default now(),
  unique (migration_run_id, path)
);
create index generated_files_project_idx on public.generated_files (project_id);

create table public.verification_results (
  id uuid primary key default gen_random_uuid(),
  migration_run_id uuid not null references public.migration_runs (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  check_name text not null,
  status text not null check (status in ('passed', 'failed', 'error', 'skipped')),
  output text,
  duration_ms integer check (duration_ms is null or duration_ms >= 0),
  created_at timestamptz not null default now()
);
create index verification_results_run_idx on public.verification_results (migration_run_id);
create index verification_results_project_idx on public.verification_results (project_id);

-- ---------------------------------------------------------------------------
-- События задач (фаза 5)
-- ---------------------------------------------------------------------------

create table public.jobs_events (
  id bigint generated always as identity primary key,
  job_id uuid not null,
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null check (kind in ('import', 'analyze', 'migrate', 'verify', 'export')),
  level text not null default 'info' check (level in ('debug', 'info', 'warn', 'error')),
  message text not null,
  progress numeric(5, 2) check (progress is null or (progress >= 0 and progress <= 100)),
  data jsonb,
  created_at timestamptz not null default now()
);
create index jobs_events_job_idx on public.jobs_events (job_id, id);
create index jobs_events_project_idx on public.jobs_events (project_id);

-- ---------------------------------------------------------------------------
-- Кредиты и платежи (фаза 8)
-- ---------------------------------------------------------------------------

/** Строка-замок счёта: функции списания блокируют её, баланс считается из журнала. */
create table public.credit_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.credit_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.credit_accounts (user_id) on delete cascade,
  amount bigint not null check (amount <> 0),
  kind text not null check (kind in ('purchase', 'reserve', 'release', 'settle', 'grant', 'adjustment')),
  reference_type text check (reference_type in ('payment', 'migration_run', 'admin')),
  reference_id uuid,
  idempotency_key text unique,
  description text,
  created_at timestamptz not null default now()
);
create index credit_ledger_user_idx on public.credit_ledger (user_id, id desc);

create or replace function public.forbid_ledger_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Удаление допускается только каскадом от удаления счёта (удаление пользователя):
  -- тогда триггер вызывается из ссылочного триггера внешнего ключа и глубина больше 1.
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then
    return old;
  end if;
  raise exception 'credit_ledger неизменяем: записи нельзя изменять или удалять'
    using errcode = 'restrict_violation';
end;
$$;

create trigger credit_ledger_immutable
  before update or delete on public.credit_ledger
  for each row execute function public.forbid_ledger_changes();

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null,
  provider_payment_id text,
  status text not null default 'created'
    check (status in ('created', 'pending', 'succeeded', 'failed', 'cancelled', 'refunded')),
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  credits bigint not null check (credits > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_payment_id)
);
create index payments_user_idx on public.payments (user_id, created_at desc);

create trigger payments_set_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Чат «Спросить ИИ» (фаза 6.10)
-- ---------------------------------------------------------------------------

create table public.chat_threads (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  file_id uuid references public.project_files (id) on delete set null,
  start_line integer check (start_line is null or start_line >= 1),
  end_line integer,
  title text not null check (char_length(title) between 1 and 200),
  created_at timestamptz not null default now(),
  check (end_line is null or (start_line is not null and end_line >= start_line))
);
create index chat_threads_project_idx on public.chat_threads (project_id, created_at desc);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.chat_threads (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 20000),
  code_references jsonb,
  created_at timestamptz not null default now()
);
create index chat_messages_thread_idx on public.chat_messages (thread_id, created_at);

-- ---------------------------------------------------------------------------
-- Права и RLS
-- ---------------------------------------------------------------------------

-- anon не получает ничего; authenticated получает только то, что явно разрешено ниже,
-- и дальше всё равно ограничен политиками RLS.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated, public;

grant execute on function public.owns_project(uuid) to authenticated;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'projects', 'project_sources', 'project_files', 'analysis_runs', 'issues',
    'graph_nodes', 'graph_edges', 'migration_runs', 'agent_steps', 'generated_files',
    'verification_results', 'jobs_events', 'credit_accounts', 'credit_ledger', 'payments',
    'chat_threads', 'chat_messages'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('alter table public.%I force row level security', table_name);
  end loop;
end;
$$;

-- Профиль: читать и менять своё (кроме идентификатора и даты создания).
grant select on public.profiles to authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Проекты: полный доступ к своим. Статус меняет только воркер.
grant select, insert, delete on public.projects to authenticated;
grant update (name) on public.projects to authenticated;
create policy projects_select_own on public.projects
  for select to authenticated using (owner_id = (select auth.uid()));
create policy projects_insert_own on public.projects
  for insert to authenticated with check (owner_id = (select auth.uid()) and status = 'created');
create policy projects_update_own on public.projects
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy projects_delete_own on public.projects
  for delete to authenticated using (owner_id = (select auth.uid()));

-- Источник проекта пользователь создаёт сам (при создании проекта), дальше только читает.
grant select, insert on public.project_sources to authenticated;
create policy project_sources_select_own on public.project_sources
  for select to authenticated using ((select public.owns_project(project_id)));
create policy project_sources_insert_own on public.project_sources
  for insert to authenticated with check ((select public.owns_project(project_id)) and commit_sha is null);

-- Результаты работы воркера: только чтение своих.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'project_files', 'analysis_runs', 'issues', 'graph_nodes', 'graph_edges', 'migration_runs',
    'agent_steps', 'generated_files', 'verification_results', 'jobs_events'
  ] loop
    execute format('grant select on public.%I to authenticated', table_name);
    execute format(
      'create policy %I on public.%I for select to authenticated using ((select public.owns_project(project_id)))',
      table_name || '_select_own', table_name
    );
  end loop;
end;
$$;

-- Кредиты и платежи: только чтение своих. Изменения только серверными функциями (фаза 8).
grant select on public.credit_accounts, public.credit_ledger, public.payments to authenticated;
create policy credit_accounts_select_own on public.credit_accounts
  for select to authenticated using (user_id = (select auth.uid()));
create policy credit_ledger_select_own on public.credit_ledger
  for select to authenticated using (user_id = (select auth.uid()));
create policy payments_select_own on public.payments
  for select to authenticated using (user_id = (select auth.uid()));

-- Чат: свои треды; сообщения пользователь пишет только от своей роли, ответы ассистента пишет сервер.
grant select, insert, delete on public.chat_threads to authenticated;
create policy chat_threads_select_own on public.chat_threads
  for select to authenticated using (owner_id = (select auth.uid()));
create policy chat_threads_insert_own on public.chat_threads
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select public.owns_project(project_id)));
create policy chat_threads_delete_own on public.chat_threads
  for delete to authenticated using (owner_id = (select auth.uid()));

grant select, insert on public.chat_messages to authenticated;
create policy chat_messages_select_own on public.chat_messages
  for select to authenticated using (owner_id = (select auth.uid()));
create policy chat_messages_insert_own on public.chat_messages
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and role = 'user'
    and exists (
      select 1 from public.chat_threads t
      where t.id = thread_id and t.owner_id = (select auth.uid()) and t.project_id = chat_messages.project_id
    )
  );

-- ---------------------------------------------------------------------------
-- Регистрация пользователя: профиль и счёт кредитов (шаг 2.3)
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, github_login, display_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data ->> 'user_name',
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'user_name'),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  insert into public.credit_accounts (user_id) values (new.id);
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
