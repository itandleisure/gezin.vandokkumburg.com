-- Gezinsapp: databaseschema
-- Plak dit in Supabase > SQL Editor > New query en klik op Run.
-- Alleen ingelogde gebruikers kunnen iets lezen of wijzigen.
-- Zet daarnaast in Authentication > Sign In / Providers "Allow new users to sign up" UIT,
-- zodat alleen de accounts die jij aanmaakt kunnen inloggen.

create extension if not exists pgcrypto;

-- Boodschappen
create table if not exists public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  qty text default '',
  category text default 'Overig',
  store text default 'Maakt niet uit',
  checked boolean default false,
  recurring boolean default false,
  source text default 'eigen',          -- 'eigen', 'menu' of 'recept'
  created_at timestamptz default now()
);

-- Eigen items voor de keuzelijst
create table if not exists public.catalog_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text default 'Overig',
  created_at timestamptz default now()
);

-- Weekmenu (één rij per persoon/menu)
create table if not exists public.menu_plan (
  id text primary key,
  plan jsonb not null,
  updated_at timestamptz default now()
);

-- Notities
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  title text default '',
  body text default '',
  pinned boolean default false,
  updated_at timestamptz default now()
);

-- Belangrijke nummers
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  category text default 'Overig',
  note text default '',
  created_at timestamptz default now()
);

-- Cadeaulijstjes
create table if not exists public.gift_lists (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_date date,
  created_at timestamptz default now()
);
create table if not exists public.gift_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid references public.gift_lists(id) on delete cascade,
  name text not null,
  note text default '',
  bought boolean default false,
  created_at timestamptz default now()
);

-- Toegang tot de Data API voor ingelogde gebruikers
-- (nodig als "Grant API access to new tables automatically" uit staat)
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.shopping_items, public.catalog_items, public.menu_plan, public.notes,
  public.contacts, public.gift_lists, public.gift_items
to authenticated;

-- Beveiliging: alleen ingelogde gebruikers
do $$
declare t text;
begin
  foreach t in array array['shopping_items','catalog_items','menu_plan','notes','contacts','gift_lists','gift_items'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "alleen gezin" on public.%I', t);
    execute format('create policy "alleen gezin" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Live bijwerken tussen telefoons
do $$
declare t text;
begin
  foreach t in array array['shopping_items','catalog_items','menu_plan','notes','contacts','gift_lists','gift_items'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- Klein 'seintje' zodat het gratis project niet gepauzeerd wordt (geeft alleen een getal terug)
create or replace function public.ping() returns integer
language sql security definer set search_path = public as $$
  select count(*)::int from public.notes;
$$;
revoke all on function public.ping() from public;
grant usage on schema public to anon;
grant execute on function public.ping() to anon, authenticated;

-- Startnummers (Spanje)
insert into public.contacts (name, phone, category, note)
select * from (values
  ('Alarmnummer', '112', 'Nood', 'Ambulance, brandweer, politie'),
  ('Medische spoed Andalucía', '061', 'Nood', ''),
  ('Guardia Civil', '062', 'Nood', ''),
  ('Policía Nacional', '091', 'Nood', '')
) as v(name, phone, category, note)
where not exists (select 1 from public.contacts);

-- Notities afvinken en archiveren (toegevoegd later)
alter table public.notes add column if not exists done boolean default false;
alter table public.notes add column if not exists done_at timestamptz;

-- Eigen volgorde van de cadeaulijsten (pijltjes omhoog/omlaag)
alter table public.gift_lists add column if not exists position integer;

-- Terugkerende taken en klusjes (tabblad Taken)
-- every_n + every_unit ('dag','week','maand','jaar') = hoe vaak; next_due = wanneer weer aan de beurt.
-- prev_due/prev_done bewaren de vorige stand, zodat een per ongeluk afgevinkte taak terug kan.
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  note text default '',
  every_n integer not null default 1 check (every_n > 0),
  every_unit text not null default 'maand' check (every_unit in ('dag','week','maand','jaar')),
  next_due date not null default current_date,
  last_done date,
  prev_due date,
  prev_done date,
  created_at timestamptz default now()
);
grant select, insert, update, delete on public.tasks to authenticated;
alter table public.tasks enable row level security;
drop policy if exists "alleen gezin" on public.tasks;
create policy "alleen gezin" on public.tasks for all to authenticated using (true) with check (true);
do $$ begin
  alter publication supabase_realtime add table public.tasks;
exception when duplicate_object then null;
end $$;
-- Een paar voorbeeldtaken (alleen als de tabel nog leeg is)
insert into public.tasks (title, note, every_n, every_unit, next_due)
select * from (values
  ('Airco-filters schoonmaken', 'Filters uitnemen, uitspoelen en goed laten drogen', 3, 'maand', current_date + 7),
  ('Rookmelders testen', 'Testknop indrukken, batterij vervangen als hij piept', 6, 'maand', current_date + 14),
  ('Afvoer op het terras vrijmaken', 'Vooral na de herfstbuien', 1, 'maand', current_date + 3),
  ('Koelkast schoonmaken', '', 1, 'maand', current_date + 10),
  ('Butaanfles controleren', 'Reservefles in huis?', 2, 'week', current_date)
) as v(title, note, every_n, every_unit, next_due)
where not exists (select 1 from public.tasks);

-- Gewicht en sport (tabblad Gezond). Iedereen ziet alleen zijn eigen gegevens.
create table if not exists public.weight_log (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day date not null,
  kg numeric(5,1) not null check (kg between 30 and 300),
  created_at timestamptz default now(),
  primary key (owner, day)
);
create table if not exists public.sport_log (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day date not null,
  kind text not null,                   -- 'padel', 'kracht', 'wandelen', 'hardlopen' (oud: 'fietsen'), of 'niets' = niets extra gedaan
  created_at timestamptz default now(),
  primary key (owner, day, kind)
);
create table if not exists public.health_settings (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  start_kg numeric(5,1) default 93.9,
  goal_kg numeric(5,1) default 78,
  height_cm integer default 179,
  reminders boolean default true,
  updated_at timestamptz default now()
);
grant select, insert, update, delete on public.weight_log, public.sport_log, public.health_settings to authenticated;
do $$
declare t text;
begin
  foreach t in array array['weight_log','sport_log','health_settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "alleen eigen gegevens" on public.%I', t);
    execute format('create policy "alleen eigen gegevens" on public.%I for all to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()))', t);
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- Pushmeldingen (Gezond): abonnementen per telefoon, logboek zodat elke melding hooguit één keer per dag gaat,
-- en het VAPID-sleutelpaar (alleen leesbaar voor de edge function gezond-push, niet voor de app).
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz default now()
);
grant select, insert, update, delete on public.push_subscriptions to authenticated;
alter table public.push_subscriptions enable row level security;
drop policy if exists "alleen eigen gegevens" on public.push_subscriptions;
create policy "alleen eigen gegevens" on public.push_subscriptions for all to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
create table if not exists public.push_log (
  owner uuid not null references auth.users(id) on delete cascade,
  day date not null,
  kind text not null,
  sent_at timestamptz default now(),
  primary key (owner, day, kind)
);
alter table public.push_log enable row level security;
create table if not exists public.push_keys (
  id integer primary key default 1 check (id = 1),
  public_key text not null,
  private_key text not null
);
alter table public.push_keys enable row level security;
revoke all on public.push_log, public.push_keys from anon, authenticated;
-- De edge function gebruikt de service_role; die heeft hier rechten nodig ("Grant API access to new tables automatically" staat uit)
grant select, insert, update, delete on public.push_keys, public.push_log, public.push_subscriptions, public.weight_log, public.sport_log to service_role;

-- Planner: elke 10 minuten kijkt de functie gezond-push of er een melding moet (pas aanzetten als de functie bestaat)
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('gezond-push') where exists (select 1 from cron.job where jobname = 'gezond-push');
select cron.schedule('gezond-push', '*/10 * * * *', $$
  select net.http_post(
    url := 'https://zopnuwnwceislikkvvsv.supabase.co/functions/v1/gezond-push?action=run',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{}'::jsonb)
$$);

-- Gezond, vijf hulpmiddelen: water en snacks per dag (health_day), mijlpalen en waterdoel (health_settings)
create table if not exists public.health_day (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day date not null,
  water integer not null default 0 check (water between 0 and 30),   -- glazen water
  snacks jsonb not null default '{}'::jsonb,                          -- {"kwark": 1, "ei": 2}
  updated_at timestamptz default now(),
  primary key (owner, day)
);
alter table public.health_day add column if not exists sleep smallint check (sleep between 1 and 3);        -- 1 slecht, 2 matig, 3 goed
alter table public.health_day add column if not exists waist_cm numeric(4,1) check (waist_cm between 40 and 200);   -- taille, 1× per week
alter table public.health_day add column if not exists sleep_hours numeric(3,1) check (sleep_hours between 0 and 16);   -- uren slaap, stappen van een half uur
alter table public.health_day add column if not exists sleep_note text check (char_length(sleep_note) <= 500);   -- optionele opmerking over de nacht
alter table public.health_settings add column if not exists water_goal integer default 8;
alter table public.health_settings add column if not exists snack_kcal integer default 400;
alter table public.sport_log add column if not exists minutes integer check (minutes between 1 and 600);   -- optioneel: hoe lang gewandeld of gelopen
alter table public.health_settings add column if not exists milestone_kg numeric(5,1);   -- laagste mijlpaal die al gevierd is
grant select, insert, update, delete on public.health_day to authenticated;
alter table public.health_day enable row level security;
drop policy if exists "alleen eigen gegevens" on public.health_day;
create policy "alleen eigen gegevens" on public.health_day for all to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
do $$ begin
  alter publication supabase_realtime add table public.health_day;
exception when duplicate_object then null;
end $$;
-- Weekoverzicht op zondag (pushmelding): de functie leest instellingen mee
grant select on public.health_settings, public.health_day to service_role;

-- Nummers: groep Nood heet voortaan Spoed (staat bovenaan met grote belknoppen)
update public.contacts set category = 'Spoed' where category = 'Nood';

-- Taken: wie doet het? (assignee = account van Frans of partner; leeg = samen)
-- family_members geeft elk account een naam voor in de app. Beide mogen beide namen aanpassen.
create table if not exists public.family_members (
  owner uuid primary key references auth.users(id) on delete cascade,
  name text not null check (length(name) between 1 and 30),
  updated_at timestamptz default now()
);
grant select, insert, update, delete on public.family_members to authenticated;
alter table public.family_members enable row level security;
drop policy if exists "alleen gezin" on public.family_members;
create policy "alleen gezin" on public.family_members for all to authenticated using (true) with check (true);
do $$ begin
  alter publication supabase_realtime add table public.family_members;
exception when duplicate_object then null;
end $$;
alter table public.tasks add column if not exists assignee uuid references auth.users(id) on delete set null;
-- Melding "taak over tijd": de functie gezond-push leest taken en namen
grant select on public.tasks, public.family_members to service_role;

-- Cadeaus: verjaardag (elk jaar terug, seintje twee weken vooraf via gezond-push) en budget per lijst, prijs per idee
alter table public.gift_lists add column if not exists yearly boolean default false;
alter table public.gift_lists add column if not exists budget numeric(8,2);
alter table public.gift_items add column if not exists price numeric(8,2);
grant select on public.gift_lists, public.gift_items to service_role;

-- Kijken: eigen kijklijst (series, films, sport), alleen voor jezelf. Formule 1 komt automatisch uit de openbare F1-kalender (jolpica).
create table if not exists public.watch_items (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  kind text not null default 'serie',          -- 'serie', 'film', 'sport', 'programma'
  service text not null default '',            -- 'Ziggo', 'Videoland', 'Disney+', 'Amazon Prime', 'NPO Start', ''
  weekday smallint check (weekday between 0 and 6),   -- elke week op deze dag (0 = maandag)
  on_date date,                                -- of één keer op deze datum
  at_time time,                                -- tijd in Spaanse tijd
  remind_min integer not null default 30 check (remind_min between 0 and 1440),   -- 0 = geen melding
  note text not null default '',               -- bijv. 'op de laptop'
  seen boolean not null default false,
  created_at timestamptz default now()
);
create table if not exists public.watch_prefs (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  f1 smallint not null default 1 check (f1 between 0 and 3),   -- 0 uit, 1 alleen race, 2 ook kwalificatie en sprint, 3 ook trainingen
  f1_service text not null default 'Ziggo',
  f1_remind_min integer not null default 30 check (f1_remind_min between 0 and 1440),
  updated_at timestamptz default now()
);
grant select, insert, update, delete on public.watch_items, public.watch_prefs to authenticated;
grant select on public.watch_items, public.watch_prefs to service_role;
alter table public.watch_items enable row level security;
alter table public.watch_prefs enable row level security;
drop policy if exists "alleen eigen gegevens" on public.watch_items;
create policy "alleen eigen gegevens" on public.watch_items for all to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
drop policy if exists "alleen eigen gegevens" on public.watch_prefs;
create policy "alleen eigen gegevens" on public.watch_prefs for all to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
create index if not exists watch_items_owner on public.watch_items (owner);
do $$ begin
  alter publication supabase_realtime add table public.watch_items;
exception when duplicate_object then null;
end $$;

-- ---------- Dagvragen: melding met de 3 vragen van de dag (antwoorden worden niet opgeslagen) ----------
create table if not exists public.dagvraag_prefs (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  push boolean not null default false,
  at_hour smallint not null default 21 check (at_hour between 0 and 23),   -- uur in Spaanse tijd
  updated_at timestamptz default now()
);
grant select, insert, update, delete on public.dagvraag_prefs to authenticated;
grant select on public.dagvraag_prefs to service_role;
alter table public.dagvraag_prefs enable row level security;
drop policy if exists "alleen eigen gegevens" on public.dagvraag_prefs;
create policy "alleen eigen gegevens" on public.dagvraag_prefs for all to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

-- ---------- Bonnetjes: aankopen met foto van de bon en einddatum van de garantie (gedeeld met het gezin) ----------
create table if not exists public.receipts (
  id uuid primary key default gen_random_uuid(),
  product text not null,
  store text not null default '',
  bought_on date not null default current_date,
  amount numeric(10,2),
  warranty_until date,                         -- standaard 3 jaar na aankoop (Spanje), aan te passen
  photo_path text,                             -- pad in de opslag-bucket 'fotos', map bonnetjes/
  note text not null default '',
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz default now()
);
grant select, insert, update, delete on public.receipts to authenticated;
grant select on public.receipts to service_role;
alter table public.receipts enable row level security;
drop policy if exists "alleen gezin" on public.receipts;
create policy "alleen gezin" on public.receipts for all to authenticated using (true) with check (true);
-- Meerdere foto's of pdf's per bon (versie 104): [{path, type: 'image'|'pdf', name}], pad bonnetjes/<id>/<uuid>.jpg|pdf.
-- photo_path blijft het eerste bestand (voor oude bonnen met alleen photo_path).
alter table public.receipts add column if not exists files jsonb not null default '[]'::jsonb;
do $$ begin
  alter publication supabase_realtime add table public.receipts;
exception when duplicate_object then null;
end $$;

-- ---------- Vaste lasten: terugkerende uitgaven (IBI, IVTM, basura, verzekeringen, abonnementen) ----------
-- every_months = hoe vaak (1 maand, 3 kwartaal, 6 halfjaar, 12 jaar, 24 twee jaar); next_date = eerstvolgende afschrijving.
-- De app rekent de volgende keren zelf door, dus next_date hoeft niet elke keer bijgewerkt te worden.
-- remind_days = seintje zoveel dagen vooraf via gezond-push (0 = geen seintje). Gedeeld met het hele gezin.
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 80),
  cat text not null default 'Overig',              -- 'Huis', 'Auto', 'Verzekering', 'Abonnement', 'Overig'
  amount numeric(9,2) not null default 0 check (amount >= 0),
  every_months smallint not null default 12 check (every_months in (1, 2, 3, 6, 12, 24)),
  next_date date not null default current_date,
  remind_days smallint not null default 7 check (remind_days between 0 and 60),
  note text not null default '',
  created_at timestamptz default now()
);
grant select, insert, update, delete on public.expenses to authenticated;
grant select on public.expenses to service_role;
alter table public.expenses enable row level security;
drop policy if exists "alleen gezin" on public.expenses;
create policy "alleen gezin" on public.expenses for all to authenticated using (true) with check (true);
do $$ begin
  alter publication supabase_realtime add table public.expenses;
exception when duplicate_object then null;
end $$;

-- ---------- Klussen in huis (tabblad Klussen onder Meer) ----------
-- Eenmalige klussen die ooit nog moeten (schilderen, de goot), dus geen herhaling: dat is Taken.
-- Gedeeld tussen beide accounts. Foto optioneel, in de Storage-bucket 'fotos' onder klussen/.
create table if not exists public.house_jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  place text not null default '',                 -- ruimte of plek, bijv. 'Terras', 'Dak'
  priority smallint not null default 2 check (priority between 1 and 3),   -- 1 = snel, 2 = binnenkort, 3 = ooit
  cost numeric(10,2) check (cost is null or cost >= 0),   -- geschatte prijs in euro
  who text not null default 'zelf' check (who in ('zelf','vakman')),
  contact_id uuid references public.contacts(id) on delete set null,   -- vakman uit Nummers
  note text not null default '',
  photo text,                                      -- pad in de bucket 'fotos', bijv. klussen/<id>.jpg
  done boolean not null default false,
  done_at timestamptz,
  created_at timestamptz default now()
);
grant select, insert, update, delete on public.house_jobs to authenticated;
alter table public.house_jobs enable row level security;
drop policy if exists "alleen gezin" on public.house_jobs;
create policy "alleen gezin" on public.house_jobs for all to authenticated using (true) with check (true);
create index if not exists house_jobs_contact on public.house_jobs (contact_id);
do $$ begin
  alter publication supabase_realtime add table public.house_jobs;
exception when duplicate_object then null;
end $$;

-- ---------- Uitjes in de buurt (wandelroutes, stranden, restaurants, fiesta's, speeltuinen) ----------
-- Gedeeld met het gezin. Foto: eigen foto in bucket 'fotos' onder uitjes/ of een link naar een foto op internet.
create table if not exists public.outings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  kind text not null default 'Overig' check (kind in ('Wandelen','Strand','Restaurant','Fiesta','Speeltuin','Overig')),
  place text not null default '',                  -- plaats, bijv. 'Cómpeta', 'Chilches'
  description text not null default '',
  age_min smallint check (age_min is null or age_min between 0 and 99),   -- leeg = vanaf 0
  age_max smallint check (age_max is null or age_max between 0 and 99),   -- leeg = geen grens
  map_url text not null default '',                -- deellink uit Apple Kaarten
  photo text,                                      -- pad in de bucket 'fotos', bijv. uitjes/<id>.jpg
  photo_url text not null default '',              -- of: https-link naar een foto op internet
  rating smallint not null default 0 check (rating between 0 and 5),     -- wat vonden we ervan, 0 = nog niet
  review text not null default '',
  visited_on date,
  created_at timestamptz default now()
);
grant select, insert, update, delete on public.outings to authenticated;
alter table public.outings enable row level security;
drop policy if exists "alleen gezin" on public.outings;
create policy "alleen gezin" on public.outings for all to authenticated using (true) with check (true);
do $$ begin
  alter publication supabase_realtime add table public.outings;
exception when duplicate_object then null;
end $$;

-- ---------- Foto's (Storage) ----------
-- Eén private bucket 'fotos' voor de hele app, met een map per onderdeel (klussen/, bonnetjes/).
-- Niet openbaar: de app toont foto's via een tijdelijke link (createSignedUrl).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg','image/png','image/webp','image/heic','application/pdf'])
on conflict (id) do nothing;
-- Bonnetjes mogen ook een pdf zijn (bonnetjes/<id>.pdf), versie 103
update storage.buckets set allowed_mime_types = array['image/jpeg','image/png','image/webp','image/heic','application/pdf']
where id = 'fotos' and not ('application/pdf' = any(coalesce(allowed_mime_types, '{}')));
drop policy if exists "fotos: gezin lezen" on storage.objects;
create policy "fotos: gezin lezen" on storage.objects for select to authenticated using (bucket_id = 'fotos');
drop policy if exists "fotos: gezin schrijven" on storage.objects;
create policy "fotos: gezin schrijven" on storage.objects for insert to authenticated with check (bucket_id = 'fotos');
drop policy if exists "fotos: gezin wijzigen" on storage.objects;
create policy "fotos: gezin wijzigen" on storage.objects for update to authenticated using (bucket_id = 'fotos') with check (bucket_id = 'fotos');
drop policy if exists "fotos: gezin verwijderen" on storage.objects;
create policy "fotos: gezin verwijderen" on storage.objects for delete to authenticated using (bucket_id = 'fotos');

-- ---------- Weer: regenseintje voor Cómpeta (per persoon aan/uit en het uur) ----------
create table if not exists public.weer_prefs (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  rain_push boolean not null default false,
  at_hour smallint not null default 7 check (at_hour between 0 and 23),   -- uur in Spaanse tijd
  updated_at timestamptz default now()
);
grant select, insert, update, delete on public.weer_prefs to authenticated;
grant select on public.weer_prefs to service_role;
alter table public.weer_prefs enable row level security;
drop policy if exists "alleen eigen gegevens" on public.weer_prefs;
create policy "alleen eigen gegevens" on public.weer_prefs for all to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
-- Weer: seintje om in te smeren bij hoge UV (per persoon aan/uit en vanaf welke UV-index)
alter table public.weer_prefs add column if not exists uv_push boolean not null default false;
alter table public.weer_prefs add column if not exists uv_min smallint not null default 6 check (uv_min between 1 and 11);

-- ---------- Financieel (tegel onder Meer, financieel.js) ----------
-- Vermogen van het gezin. Gedeeld met iedereen die een account heeft, alleen na inloggen (RLS "alleen gezin").
-- De repo is openbaar: hier staat alleen de opbouw. De gegevens zelf komen uit een apart .sql-bestand dat Frans zelf plakt.
create table if not exists public.fin_sources (
  id text primary key default gen_random_uuid()::text,
  name text not null check (length(name) between 1 and 80),
  institution text not null default '',
  category text not null default 'sparen' check (category in ('pensioen', 'kind', 'beleggen', 'sparen', 'lopend')),
  member text not null default 'ouders',          -- sleutel uit fin_settings.data.members, bijv. 'ouders'
  owner_label text not null default '',            -- op naam van, vrije tekst
  balance numeric(12,2),
  as_of date,
  unlock_date date,                                -- vrij opneembaar vanaf (leeg = nu al)
  birth_date date,                                 -- alleen bij rekening kind: vrij op de 18e verjaardag
  monthly_contribution numeric(10,2) not null default 0,
  next_contribution numeric(10,2),                 -- geplande nieuwe maandinleg ...
  next_contribution_from text check (next_contribution_from is null or next_contribution_from ~ '^\d{4}-\d{2}$'),   -- ... vanaf JJJJ-MM
  yearly_contribution numeric(10,2) not null default 0,   -- inleg elke januari
  expected_return_pct numeric(5,2),                -- leeg = 4%
  payout_rate_pct numeric(5,2),                    -- pensioen: rente bij uitkering, leeg = 2,5%
  include_in_projection boolean not null default true,
  note text not null default '',
  position smallint not null default 0,
  created_at timestamptz default now()
);
create table if not exists public.fin_mortgage (
  id smallint primary key default 1 check (id = 1),
  house_value numeric(12,2),
  principal numeric(12,2),
  rate_pct numeric(5,3),
  start_date date,
  years smallint default 20,
  override numeric(12,2),                          -- restschuld volgens de bank; leeg = zelf berekenen
  as_of date
);
create table if not exists public.fin_snapshots (
  month text primary key check (month ~ '^\d{4}-\d{2}$'),
  assets numeric(12,2) not null,
  debt numeric(12,2) not null default 0,
  net numeric(12,2) not null,
  by_cat jsonb not null default '{}',
  by_member jsonb not null default '{}',
  saved_at date not null default current_date
);
create table if not exists public.fin_settings (
  id smallint primary key default 1 check (id = 1),
  data jsonb not null default '{}'                 -- members, plan (maandverdeling), goal (pensioendoel), remind_day
);
create table if not exists public.fin_todos (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 120),
  note text not null default '',
  done boolean not null default false,
  done_at timestamptz,
  remind_on date,                                  -- seintje op die dag (gezond-push, runFin)
  position smallint not null default 0,
  created_at timestamptz default now()
);
do $$
declare t text;
begin
  foreach t in array array['fin_sources','fin_mortgage','fin_snapshots','fin_settings','fin_todos'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "alleen gezin" on public.%I', t);
    execute format('create policy "alleen gezin" on public.%I for all to authenticated using (true) with check (true)', t);
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- Taken: optioneel een vast tijdstip voor een pushmelding (remind_at, Spaanse tijd) en een einddatum voor tijdelijke taken
-- (until_date: na die dag verdwijnt de taak uit de lijst en uit de meldingen). gezond-push stuurt de melding (runTaakTijd()).
alter table public.tasks add column if not exists remind_at time;
alter table public.tasks add column if not exists until_date date;

-- ---------- Documenten: paspoorten, NIE/TIE, rijbewijzen, zorgpassen, verzekeringen (gevoelig) ----------
-- Gedeeld met het gezin, alleen na inloggen. Per document één of meer bestanden (foto's of pdf) in de private bucket 'documenten'.
-- Optioneel een verloopdatum; gezond-push stuurt remind_days vooraf een seintje (runDocs()), zonder documentnummer.
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 120),
  kind text not null default 'Overig',             -- Paspoort, ID-kaart, NIE / TIE, Rijbewijs, Zorgpas, Verzekering, ...
  person text not null default 'Samen',            -- gezinslid (naam) of Samen
  doc_number text not null default '',
  expires_on date,
  remind_days smallint not null default 90 check (remind_days between 0 and 365),   -- 0 = geen seintje
  files jsonb not null default '[]'::jsonb,        -- [{ path, type: 'image'|'pdf', name }]
  note text not null default '',
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz default now()
);
grant select, insert, update, delete on public.documents to authenticated;
revoke all on public.documents from anon;
grant select on public.documents to service_role;
alter table public.documents enable row level security;
drop policy if exists "alleen gezin" on public.documents;
create policy "alleen gezin" on public.documents for all to authenticated using (true) with check (true);
do $$ begin
  alter publication supabase_realtime add table public.documents;
exception when duplicate_object then null;
end $$;

-- Aparte private bucket 'documenten' (max 10 MB, foto's en pdf). Alleen ingelogde gezinsleden; tonen via tijdelijke links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documenten', 'documenten', false, 10485760, array['image/jpeg','image/png','image/webp','image/heic','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "documenten: gezin lezen" on storage.objects;
create policy "documenten: gezin lezen" on storage.objects for select to authenticated using (bucket_id = 'documenten');
drop policy if exists "documenten: gezin schrijven" on storage.objects;
create policy "documenten: gezin schrijven" on storage.objects for insert to authenticated with check (bucket_id = 'documenten');
drop policy if exists "documenten: gezin wijzigen" on storage.objects;
create policy "documenten: gezin wijzigen" on storage.objects for update to authenticated using (bucket_id = 'documenten') with check (bucket_id = 'documenten');
drop policy if exists "documenten: gezin verwijderen" on storage.objects;
create policy "documenten: gezin verwijderen" on storage.objects for delete to authenticated using (bucket_id = 'documenten');

-- ---------- Co-ouderschap: bij wie zijn de kinderen (Frans of Samantha) ----------
-- Het vaste ritme (2 op, 2 af) rekent coouder.js zelf uit. Hier staan alleen de dagen die afwijken, of een notitie.
-- parent leeg = volgens ritme, alleen een notitie. Gedeeld met het gezin.
create table if not exists public.coouder_dagen (
  day date primary key,
  parent text check (parent in ('frans', 'samantha')),
  note text not null default '' check (length(note) <= 120),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz default now()
);
grant select, insert, update, delete on public.coouder_dagen to authenticated;
revoke all on public.coouder_dagen from anon;
alter table public.coouder_dagen enable row level security;
drop policy if exists "alleen gezin" on public.coouder_dagen;
create policy "alleen gezin" on public.coouder_dagen for all to authenticated using (true) with check (true);
do $$ begin
  alter publication supabase_realtime add table public.coouder_dagen;
exception when duplicate_object then null;
end $$;
-- Co-ouderschap: wie heeft de kinderen 's ochtends (brengt om 9:00). Leeg = wie ze de nacht ervoor had.
alter table public.coouder_dagen add column if not exists morning text check (morning in ('frans', 'samantha'));

-- ---------- Co-ouderschap als agenda-abonnement (Apple Agenda) ----------
-- Edge function coouder-agenda levert een .ics-feed; de link bevat deze token. De token maakt de database zelf aan
-- en staat dus nooit in de repo. Ingelogde gezinsleden mogen hem lezen (de app toont de links in Co-ouderschap).
-- Nieuwe token (oude links werken dan niet meer): update public.agenda_feed set token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') where id = 1;
create table if not exists public.agenda_feed (
  id int primary key default 1 check (id = 1),
  token text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
insert into public.agenda_feed (id) values (1) on conflict (id) do nothing;
grant select on public.agenda_feed to authenticated;
revoke all on public.agenda_feed from anon;
alter table public.agenda_feed enable row level security;
drop policy if exists "alleen gezin lezen" on public.agenda_feed;
create policy "alleen gezin lezen" on public.agenda_feed for select to authenticated using (true);
-- De edge function leest met de service-role; die heeft hier expliciet leesrecht nodig.
grant select on public.agenda_feed to service_role;
grant select on public.coouder_dagen to service_role;

-- ---------- Co-ouderschap: overdracht (wat speelt er, wat is er gebeurd) ----------
-- Ingesproken of getypt in de app (spraak wordt meteen tekst op de telefoon zelf; er wordt geen geluid bewaard).
-- author = van wie de overdracht is. Gedeeld met het gezin.
create table if not exists public.coouder_overdracht (
  id uuid primary key default gen_random_uuid(),
  author text not null check (author in ('frans', 'samantha')),
  body text not null check (length(body) between 1 and 4000),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
grant select, insert, update, delete on public.coouder_overdracht to authenticated;
revoke all on public.coouder_overdracht from anon;
alter table public.coouder_overdracht enable row level security;
drop policy if exists "alleen gezin" on public.coouder_overdracht;
create policy "alleen gezin" on public.coouder_overdracht for all to authenticated using ((select public.mag_app('gezin'))) with check ((select public.mag_app('gezin')));
do $$ begin
  alter publication supabase_realtime add table public.coouder_overdracht;
exception when duplicate_object then null;
end $$;

-- Co-ouderschap: spraakbericht bij een overdracht (versie 118). Tekst mag dan leeg zijn.
alter table public.coouder_overdracht add column if not exists audio text;      -- pad in bucket 'overdracht', bijv. <uuid>.m4a
alter table public.coouder_overdracht add column if not exists audio_dur int;   -- lengte in seconden
alter table public.coouder_overdracht drop constraint if exists coouder_overdracht_body_check;
alter table public.coouder_overdracht add constraint coouder_overdracht_body_check check (length(body) <= 4000);
alter table public.coouder_overdracht drop constraint if exists coouder_overdracht_iets_check;
alter table public.coouder_overdracht add constraint coouder_overdracht_iets_check check (length(body) >= 1 or audio is not null);
-- Private bucket voor de spraakberichten (max 20 MB, alleen geluid), alleen met het vinkje Gezin
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('overdracht', 'overdracht', false, 20971520, array['audio/mp4', 'audio/aac', 'audio/mpeg', 'audio/webm', 'audio/ogg', 'audio/wav'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "overdracht: gezin lezen" on storage.objects;
create policy "overdracht: gezin lezen" on storage.objects for select to authenticated using (bucket_id = 'overdracht' and (select public.mag_app('gezin')));
drop policy if exists "overdracht: gezin schrijven" on storage.objects;
create policy "overdracht: gezin schrijven" on storage.objects for insert to authenticated with check (bucket_id = 'overdracht' and (select public.mag_app('gezin')));
drop policy if exists "overdracht: gezin verwijderen" on storage.objects;
create policy "overdracht: gezin verwijderen" on storage.objects for delete to authenticated using (bucket_id = 'overdracht' and (select public.mag_app('gezin')));

-- Co-ouderschap: foto's en een lijstje bij een overdracht (versie 119)
alter table public.coouder_overdracht add column if not exists photos jsonb not null default '[]'::jsonb;  -- paden in bucket 'overdracht', foto/<uuid>.jpg
alter table public.coouder_overdracht add column if not exists items jsonb not null default '[]'::jsonb;   -- [{ text, where: ''|appartement|huis, done }]
alter table public.coouder_overdracht drop constraint if exists coouder_overdracht_iets_check;
alter table public.coouder_overdracht add constraint coouder_overdracht_iets_check
  check (length(body) >= 1 or audio is not null or jsonb_array_length(photos) > 0 or jsonb_array_length(items) > 0);
-- Bucket 'overdracht' mag nu ook foto's bevatten
update storage.buckets set allowed_mime_types = array['audio/mp4', 'audio/aac', 'audio/mpeg', 'audio/webm', 'audio/ogg', 'audio/wav', 'image/jpeg', 'image/png', 'image/heic', 'image/webp']
where id = 'overdracht';

-- Co-ouderschap: overdracht wegzetten als alles klaar is (versie 121)
alter table public.coouder_overdracht add column if not exists done_at timestamptz;

-- ---------- Voorlezen: zelf ingesproken boeken voor de kinderen ----------
-- Per boek een titel, wie het voorleest, een foto van de kaft en één of meer opnames (stukjes/hoofdstukken) in `parts`.
-- Kaft en geluid staan in de private bucket 'voorlezen' onder <boek-id>/. Gedeeld met het gezin; tonen en afspelen via tijdelijke links.
create table if not exists public.read_books (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 120),
  reader text not null default '' check (length(reader) <= 60),   -- wie leest voor, bijv. Papa
  cover text,                                                      -- pad in bucket 'voorlezen', bijv. <id>/kaft-<uuid>.jpg
  parts jsonb not null default '[]'::jsonb,                        -- [{ path, name, dur (seconden) }]
  position int not null default 0,                                 -- volgorde op de plank (kleiner = eerder)
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz default now()
);
grant select, insert, update, delete on public.read_books to authenticated;
revoke all on public.read_books from anon;
alter table public.read_books enable row level security;
drop policy if exists "alleen gezin" on public.read_books;
create policy "alleen gezin" on public.read_books for all to authenticated using ((select public.mag_app('gezin'))) with check ((select public.mag_app('gezin')));
do $$ begin
  alter publication supabase_realtime add table public.read_books;
exception when duplicate_object then null;
end $$;
-- Private bucket 'voorlezen' (max 50 MB per bestand, het maximum van het gratis plan): geluid en kaftfoto's.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('voorlezen', 'voorlezen', false, 52428800, array['audio/mp4','audio/x-m4a','audio/m4a','audio/aac','audio/mpeg','audio/mp3','audio/wav','audio/x-wav','audio/webm','audio/ogg','video/mp4','image/jpeg','image/png','image/webp','image/heic'])
on conflict (id) do nothing;
drop policy if exists "voorlezen: gezin lezen" on storage.objects;
create policy "voorlezen: gezin lezen" on storage.objects for select to authenticated using (bucket_id = 'voorlezen' and (select public.mag_app('gezin')));
drop policy if exists "voorlezen: gezin schrijven" on storage.objects;
create policy "voorlezen: gezin schrijven" on storage.objects for insert to authenticated with check (bucket_id = 'voorlezen' and (select public.mag_app('gezin')));
drop policy if exists "voorlezen: gezin wijzigen" on storage.objects;
create policy "voorlezen: gezin wijzigen" on storage.objects for update to authenticated using (bucket_id = 'voorlezen' and (select public.mag_app('gezin'))) with check (bucket_id = 'voorlezen' and (select public.mag_app('gezin')));
drop policy if exists "voorlezen: gezin verwijderen" on storage.objects;
create policy "voorlezen: gezin verwijderen" on storage.objects for delete to authenticated using (bucket_id = 'voorlezen' and (select public.mag_app('gezin')));

-- ---------- Luisterboeken: de kinderen mogen voorleesboeken beluisteren (app 'luisteren') ----------
-- Lezen mag met het vinkje Gezin óf Luisterboeken; opnemen, wijzigen en verwijderen alleen met Gezin.
drop policy if exists "alleen gezin" on public.read_books;
drop policy if exists "gezin of luisteren lezen" on public.read_books;
create policy "gezin of luisteren lezen" on public.read_books for select to authenticated using ((select public.mag_app('gezin')) or (select public.mag_app('luisteren')));
drop policy if exists "gezin toevoegen" on public.read_books;
create policy "gezin toevoegen" on public.read_books for insert to authenticated with check ((select public.mag_app('gezin')));
drop policy if exists "gezin wijzigen" on public.read_books;
create policy "gezin wijzigen" on public.read_books for update to authenticated using ((select public.mag_app('gezin'))) with check ((select public.mag_app('gezin')));
drop policy if exists "gezin verwijderen" on public.read_books;
create policy "gezin verwijderen" on public.read_books for delete to authenticated using ((select public.mag_app('gezin')));
drop policy if exists "voorlezen: gezin lezen" on storage.objects;
create policy "voorlezen: gezin lezen" on storage.objects for select to authenticated using (bucket_id = 'voorlezen' and ((select public.mag_app('gezin')) or (select public.mag_app('luisteren'))));
-- De lijst met toegestane apps (toegang.app_rechten, ook in de familie-repo) krijgt 'luisteren' erbij.
alter table toegang.app_rechten drop constraint if exists app_rechten_app_check;
alter table toegang.app_rechten add constraint app_rechten_app_check check (app = any (array['filmpjes','gezin','fotoalbum','uitjeskaart','leren','eten','klusjes','games','luisteren']));
-- Vinkje Luisterboeken voor iedereen die nu een profiel heeft (ouders en kinderen); later per persoon aan/uit in beheer.
insert into toegang.app_rechten (user_id, app)
select user_id, 'luisteren' from toegang.profielen
on conflict do nothing;

-- Avondverhalen (9 december 2026): boeken van een reeks (bijv. de verhalen van Sven en Zoë) staan in Luisterboeken
-- apart bovenaan, met "Verhaal van vanavond" (het eerste verhaal dat nog niet geluisterd is) en een lijst met groene vinkjes.
alter table public.read_books add column if not exists series text check (series is null or length(series) <= 60);
-- Welke boeken helemaal geluisterd zijn. Gedeeld, zodat het vinkje bij papa en mama op elke telefoon klopt.
create table if not exists public.read_heard (
  book_id uuid primary key references public.read_books(id) on delete cascade,
  heard_at timestamptz not null default now(),
  heard_by uuid default auth.uid() references auth.users(id) on delete set null
);
grant select, insert, update, delete on public.read_heard to authenticated;
revoke all on public.read_heard from anon;
alter table public.read_heard enable row level security;
drop policy if exists "gezin of luisteren" on public.read_heard;
create policy "gezin of luisteren" on public.read_heard for all to authenticated
  using ((select public.mag_app('gezin')) or (select public.mag_app('luisteren')))
  with check ((select public.mag_app('gezin')) or (select public.mag_app('luisteren')));

-- ---------- Luisterboeken: tekst en plaatjes bij een verhaal (versie 129) ----------
-- verhaal = { alineas: [tekst per alinea], plaatjes: [{ vanaf: alinea-index, pad: pad in bucket 'voorlezen' }], tijden?: [startseconde per alinea] }
-- Zonder tijden verdeelt de app de duur van het stukje naar de lengte van de alinea's. Leeg = gewoon de kaft.
alter table public.read_books add column if not exists verhaal jsonb;
-- To-do's per project en dagstart (versie 132)
-- Notities krijgen een project (leeg = gewone notitie), een plandatum en kunnen privé zijn.
alter table public.notes add column if not exists project text;
alter table public.notes add column if not exists due_on date;
alter table public.notes add column if not exists owner uuid default auth.uid();
alter table public.notes add column if not exists private boolean not null default false;
create index if not exists notes_project_idx on public.notes (project) where not done;
-- Privé to-do's ziet alleen wie ze maakte; gewone notities blijven gedeeld met het gezin
drop policy if exists "alleen gezin" on public.notes;
create policy "alleen gezin" on public.notes for all to authenticated
  using ((select public.mag_app('gezin')) and (not private or owner = (select auth.uid())))
  with check ((select public.mag_app('gezin')) and (not private or owner = (select auth.uid())));

-- Dagstart: elke ochtend een melding met wat er per project open staat (per persoon)
create table if not exists public.dagstart_prefs (
  owner uuid primary key default auth.uid(),
  push boolean not null default true,
  at_hour int not null default 8 check (at_hour between 5 and 11),
  updated_at timestamptz default now()
);
alter table public.dagstart_prefs enable row level security;
drop policy if exists "alleen eigen gegevens" on public.dagstart_prefs;
create policy "alleen eigen gegevens" on public.dagstart_prefs for all to authenticated
  using (owner = (select auth.uid()) and (select public.mag_app('gezin')))
  with check (owner = (select auth.uid()) and (select public.mag_app('gezin')));
grant select, insert, update, delete on public.dagstart_prefs to authenticated;
do $$ begin
  alter publication supabase_realtime add table public.dagstart_prefs;
exception when duplicate_object then null; end $$;

-- Dagstart-melding: aparte edge function dagstart-push, elke 10 minuten via pg_cron
-- select cron.schedule('dagstart-push', '*/10 * * * *', $$ select net.http_post(
--   url := 'https://zopnuwnwceislikkvvsv.supabase.co/functions/v1/dagstart-push?action=run',
--   headers := '{"Content-Type":"application/json"}'::jsonb, body := '{}'::jsonb) $$);

-- ---------- Takenbord voor de ouders (onderdeel #regelbord, versie 134) ----------
-- Bord met kolommen (Te doen, Bezig, Klaar). Alleen voor accounts met het vinkje Gezin én de rol ouder.
-- De naam van het bord staat alleen in de database (regelbord_info.title), niet in deze openbare repo.
create or replace function public.regelbord_mag() returns boolean
  language sql stable security definer set search_path to ''
  as $$ select public.mag_app('gezin') and toegang.is_ouder() $$;
revoke all on function public.regelbord_mag() from public, anon;
grant execute on function public.regelbord_mag() to authenticated;

create table if not exists public.regelbord_info (
  id int primary key default 1 check (id = 1),
  title text not null check (char_length(title) between 1 and 40)
);
create table if not exists public.regelbord_taken (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  note text not null default '' check (char_length(note) <= 4000),
  kolom text not null default 'todo' check (kolom in ('todo', 'bezig', 'klaar')),
  persoon text check (persoon in ('frans', 'samantha')),   -- leeg = nog niemand
  deadline date,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
-- Voortgang: losse regels per taak, zodat twee mensen elkaars tekst niet overschrijven
create table if not exists public.regelbord_voortgang (
  id uuid primary key default gen_random_uuid(),
  taak_id uuid not null references public.regelbord_taken (id) on delete cascade,
  author text not null default '' check (char_length(author) <= 40),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists regelbord_voortgang_taak on public.regelbord_voortgang (taak_id);
do $$ declare t text; begin
  foreach t in array array['regelbord_info', 'regelbord_taken', 'regelbord_voortgang'] loop
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "alleen ouders" on public.%I', t);
    execute format('create policy "alleen ouders" on public.%I for all to authenticated using ((select public.regelbord_mag())) with check ((select public.regelbord_mag()))', t);
    begin execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null; end;
  end loop;
end $$;
