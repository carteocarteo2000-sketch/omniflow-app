-- ============================================================================
-- PHASE 1 — MIGRATION INITIALE MULTI-TENANT (SUPABASE POSTGRESQL + RLS)
-- Plateforme SaaS omnicanale (marchés africains et internationaux)
-- Isolation stricte par organization_id via Row Level Security (RLS)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. ENUMS
create type public.member_role as enum ('owner', 'admin', 'agent');
create type public.agent_availability as enum ('online', 'busy', 'offline');
create type public.plan_code as enum ('starter', 'growth', 'business', 'enterprise');
create type public.subscription_status as enum ('trialing', 'active', 'past_due', 'canceled', 'paused');
create type public.billing_provider as enum ('stripe', 'flutterwave', 'paystack', 'manual');
create type public.channel_type as enum ('whatsapp', 'instagram', 'messenger', 'email', 'web_chat', 'tiktok');
create type public.channel_status as enum ('connected', 'disconnected', 'error', 'pending_approval');
create type public.conversation_status as enum ('open', 'pending', 'resolved');
create type public.conversation_priority as enum ('low', 'normal', 'high', 'urgent');
create type public.message_sender_type as enum ('contact', 'agent', 'system', 'note');
create type public.delivery_status as enum ('queued', 'sent', 'delivered', 'read', 'failed');

-- 2. FONCTION UTILITAIRE updated_at
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 3. IDENTITÉ & MULTI-TENANCY
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  is_super_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.handle_updated_at();

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  country text not null default 'CD',
  currency text not null default 'USD',
  timezone text not null default 'Africa/Lubumbashi',
  status text not null default 'active' check (status in ('active', 'suspended', 'archived')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_organizations_updated_at
before update on public.organizations
for each row execute function public.handle_updated_at();

create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.member_role not null default 'agent',
  availability public.agent_availability not null default 'offline',
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create trigger trg_org_members_updated_at
before update on public.organization_members
for each row execute function public.handle_updated_at();

-- Création automatique du profil lors de l'inscription Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- 4. FONCTIONS RLS D'ISOLATION TENANT (SECURITY DEFINER)
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_super_admin = true
  );
$$;

create or replace function public.is_org_member(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_super_admin() or exists (
    select 1 from public.organization_members
    where organization_id = target_org_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.has_org_role(target_org_id uuid, allowed_roles public.member_role[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_super_admin() or exists (
    select 1 from public.organization_members
    where organization_id = target_org_id
      and user_id = auth.uid()
      and role = any(allowed_roles)
  );
$$;

-- 5. ABONNEMENTS & FACTURATION
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  code public.plan_code not null unique,
  name text not null,
  price_monthly_usd integer, -- NULL pour Enterprise (sur devis)
  max_agents integer not null,
  max_channels integer not null,
  features jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references public.organizations(id) on delete cascade,
  plan_id uuid not null references public.plans(id),
  provider public.billing_provider not null default 'manual',
  provider_customer_id text,
  provider_subscription_id text,
  status public.subscription_status not null default 'trialing',
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_subscriptions_updated_at
before update on public.subscriptions
for each row execute function public.handle_updated_at();

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  amount_cents integer not null,
  currency text not null default 'USD',
  status text not null check (status in ('draft', 'open', 'paid', 'void', 'failed')),
  provider public.billing_provider not null default 'manual',
  provider_ref text,
  issued_at timestamptz not null default now(),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

-- Seed des plans initiaux
insert into public.plans (code, name, price_monthly_usd, max_agents, max_channels, features)
values
  ('starter', 'Starter', 9, 1, 2, '{"inbox": true, "basic_automations": false, "advanced_analytics": false}'::jsonb),
  ('growth', 'Growth', 29, 3, 4, '{"inbox": true, "basic_automations": true, "advanced_analytics": false}'::jsonb),
  ('business', 'Business', 59, 10, 8, '{"inbox": true, "basic_automations": true, "advanced_analytics": true, "teams": true}'::jsonb),
  ('enterprise', 'Enterprise', null, 999, 99, '{"inbox": true, "basic_automations": true, "advanced_analytics": true, "teams": true, "sla": true, "dedicated_support": true}'::jsonb)
on conflict (code) do nothing;

-- 6. CANAUX & SECRETS D'INTÉGRATION
create table public.channels (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  type public.channel_type not null,
  display_name text not null,
  status public.channel_status not null default 'disconnected',
  external_id text,
  config jsonb not null default '{}'::jsonb, -- paramètres publics uniquement (jamais de token ici)
  last_error text,
  connected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_channels_updated_at
before update on public.channels
for each row execute function public.handle_updated_at();

-- Table strictement serveur : AUCUN accès SELECT/INSERT/UPDATE/DELETE depuis le client authentifié
create table public.channel_credentials (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  channel_id uuid not null unique references public.channels(id) on delete cascade,
  encrypted_payload text not null, -- chiffré côté serveur (AES-256-GCM / Vault)
  key_version text not null default 'v1',
  updated_at timestamptz not null default now()
);

-- 7. CONTACTS, CONVERSATIONS & MESSAGES
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  full_name text not null,
  email text,
  phone text,
  avatar_url text,
  tags text[] not null default '{}',
  custom_attributes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_contacts_updated_at
before update on public.contacts
for each row execute function public.handle_updated_at();

create table public.contact_identities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  contact_id uuid not null references public.contacts(id) on delete cascade,
  channel_type public.channel_type not null,
  external_handle text not null,
  created_at timestamptz not null default now(),
  unique (organization_id, channel_type, external_handle)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  channel_id uuid not null references public.channels(id) on delete restrict,
  contact_id uuid not null references public.contacts(id) on delete cascade,
  assignee_id uuid references auth.users(id) on delete set null,
  status public.conversation_status not null default 'open',
  priority public.conversation_priority not null default 'normal',
  unread_count integer not null default 0,
  last_message_preview text,
  last_message_at timestamptz not null default now(),
  external_thread_id text,
  first_response_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_conversations_updated_at
before update on public.conversations
for each row execute function public.handle_updated_at();

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_type public.message_sender_type not null,
  sender_id uuid references auth.users(id) on delete set null,
  body text not null,
  attachments jsonb not null default '[]'::jsonb,
  delivery_status public.delivery_status not null default 'sent',
  external_message_id text,
  created_at timestamptz not null default now()
);

-- 8. COLLABORATION, AUTOMATISATIONS & AUDIT
create table public.canned_responses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  shortcut text not null,
  content text not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (organization_id, shortcut)
);

create table public.automation_rules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  trigger_event text not null,
  conditions jsonb not null default '[]'::jsonb,
  actions jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  resource_type text not null,
  resource_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 9. INDEX DE PERFORMANCE
create index idx_org_members_user on public.organization_members(user_id);
create index idx_org_members_org on public.organization_members(organization_id);
create index idx_channels_org on public.channels(organization_id, type);
create index idx_contacts_org on public.contacts(organization_id, created_at desc);
create index idx_contacts_attrs_gin on public.contacts using gin(custom_attributes);
create index idx_conversations_org_status on public.conversations(organization_id, status, last_message_at desc);
create index idx_conversations_assignee on public.conversations(organization_id, assignee_id, status);
create index idx_messages_conv_created on public.messages(conversation_id, created_at asc);
create index idx_messages_org on public.messages(organization_id);
create index idx_audit_org_created on public.audit_logs(organization_id, created_at desc);

-- 10. ACTIVATION DU RLS SUR TOUTES LES TABLES
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.invoices enable row level security;
alter table public.channels enable row level security;
alter table public.channel_credentials enable row level security;
alter table public.contacts enable row level security;
alter table public.contact_identities enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.canned_responses enable row level security;
alter table public.automation_rules enable row level security;
alter table public.audit_logs enable row level security;

-- 11. POLITIQUES RLS

-- profiles
create policy "profiles_select_self_or_admin"
  on public.profiles for select
  using (id = auth.uid() or public.is_super_admin());

create policy "profiles_update_self"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid() and is_super_admin = (select p.is_super_admin from public.profiles p where p.id = auth.uid()));

-- organizations
create policy "orgs_select_member"
  on public.organizations for select
  using (public.is_org_member(id));

create policy "orgs_insert_authenticated"
  on public.organizations for insert
  with check (auth.uid() is not null);

create policy "orgs_update_owner_or_admin"
  on public.organizations for update
  using (public.has_org_role(id, array['owner'::public.member_role, 'admin'::public.member_role]))
  with check (public.has_org_role(id, array['owner'::public.member_role, 'admin'::public.member_role]));

-- organization_members
create policy "members_select_same_org"
  on public.organization_members for select
  using (public.is_org_member(organization_id));

create policy "members_manage_owner_or_admin"
  on public.organization_members for all
  using (public.has_org_role(organization_id, array['owner'::public.member_role, 'admin'::public.member_role]))
  with check (public.has_org_role(organization_id, array['owner'::public.member_role, 'admin'::public.member_role]));

-- plans (lecture publique pour la page Tarifs)
create policy "plans_select_all"
  on public.plans for select
  using (is_active = true or public.is_super_admin());

-- subscriptions & invoices (lecture membre, modification réservée au serveur / super admin)
create policy "subscriptions_select_member"
  on public.subscriptions for select
  using (public.is_org_member(organization_id));

create policy "invoices_select_owner_or_admin"
  on public.invoices for select
  using (public.has_org_role(organization_id, array['owner'::public.member_role, 'admin'::public.member_role]));

-- channels (lecture membre, écriture owner/admin)
create policy "channels_select_member"
  on public.channels for select
  using (public.is_org_member(organization_id));

create policy "channels_manage_owner_or_admin"
  on public.channels for all
  using (public.has_org_role(organization_id, array['owner'::public.member_role, 'admin'::public.member_role]))
  with check (public.has_org_role(organization_id, array['owner'::public.member_role, 'admin'::public.member_role]));

-- channel_credentials : AUCUNE politique client (accessible uniquement via service_role côté serveur)

-- contacts & contact_identities
create policy "contacts_select_member"
  on public.contacts for select
  using (public.is_org_member(organization_id));

create policy "contacts_insert_member"
  on public.contacts for insert
  with check (public.is_org_member(organization_id));

create policy "contacts_update_member"
  on public.contacts for update
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

create policy "contacts_delete_admin"
  on public.contacts for delete
  using (public.has_org_role(organization_id, array['owner'::public.member_role, 'admin'::public.member_role]));

create policy "contact_identities_all_member"
  on public.contact_identities for all
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

-- conversations & messages
create policy "conversations_select_member"
  on public.conversations for select
  using (public.is_org_member(organization_id));

create policy "conversations_insert_member"
  on public.conversations for insert
  with check (public.is_org_member(organization_id));

create policy "conversations_update_member"
  on public.conversations for update
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

create policy "messages_select_member"
  on public.messages for select
  using (public.is_org_member(organization_id));

create policy "messages_insert_member"
  on public.messages for insert
  with check (public.is_org_member(organization_id));

-- canned_responses & automation_rules
create policy "canned_select_member"
  on public.canned_responses for select
  using (public.is_org_member(organization_id));

create policy "canned_manage_admin"
  on public.canned_responses for all
  using (public.has_org_role(organization_id, array['owner'::public.member_role, 'admin'::public.member_role]))
  with check (public.has_org_role(organization_id, array['owner'::public.member_role, 'admin'::public.member_role]));

create policy "automations_select_member"
  on public.automation_rules for select
  using (public.is_org_member(organization_id));

create policy "automations_manage_admin"
  on public.automation_rules for all
  using (public.has_org_role(organization_id, array['owner'::public.member_role, 'admin'::public.member_role]))
  with check (public.has_org_role(organization_id, array['owner'::public.member_role, 'admin'::public.member_role]));

-- audit_logs (lecture owner/admin ou super admin ; insertion serveur / membre)
create policy "audit_select_owner_or_admin"
  on public.audit_logs for select
  using (
    (organization_id is not null and public.has_org_role(organization_id, array['owner'::public.member_role, 'admin'::public.member_role]))
    or public.is_super_admin()
  );

create policy "audit_insert_member"
  on public.audit_logs for insert
  with check (
    (organization_id is not null and public.is_org_member(organization_id))
    or public.is_super_admin()
  );

-- 12. RPC TRANSACTIONNELLE : CRÉER UN WORKSPACE + MEMBRE OWNER + ESSAI STARTER
create or replace function public.create_workspace(
  p_name text,
  p_slug text,
  p_country text default 'CD',
  p_currency text default 'USD',
  p_timezone text default 'Africa/Lubumbashi'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org_id uuid;
  v_starter_plan_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentification requise';
  end if;

  insert into public.organizations (name, slug, country, currency, timezone, created_by)
  values (p_name, lower(trim(p_slug)), p_country, p_currency, p_timezone, auth.uid())
  returning id into v_org_id;

  insert into public.organization_members (organization_id, user_id, role, availability)
  values (v_org_id, auth.uid(), 'owner', 'online');

  select id into v_starter_plan_id from public.plans where code = 'starter' limit 1;
  if v_starter_plan_id is not null then
    insert into public.subscriptions (organization_id, plan_id, status, current_period_end)
    values (v_org_id, v_starter_plan_id, 'trialing', now() + interval '14 days');
  end if;

  insert into public.audit_logs (organization_id, actor_id, action, resource_type, resource_id)
  values (v_org_id, auth.uid(), 'workspace.created', 'organization', v_org_id);

  return v_org_id;
end;
$$;

-- 13. PUBLICATION SUPABASE REALTIME
alter publication supabase_realtime add table public.conversations;
alter publication supabase_realtime add table public.messages;
