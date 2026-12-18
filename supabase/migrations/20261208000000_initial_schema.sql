create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(btrim(nickname)) between 2 and 24),
  created_at timestamptz not null default now()
);

create unique index profiles_nickname_ci_key
  on public.profiles (lower(nickname));

create sequence public.generated_nickname_seq;

create table public.hunts (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 2 and 60),
  district text not null check (char_length(btrim(district)) between 2 and 60),
  clue text not null check (char_length(btrim(clue)) between 20 and 400),
  description text not null check (char_length(btrim(description)) between 2 and 100),
  image_path text,
  status text not null default 'active'
    check (status in ('active', 'claimed', 'hidden')),
  created_at timestamptz not null default now()
);

create index hunts_public_created_at_idx
  on public.hunts (created_at desc)
  where status in ('active', 'claimed');

create table public.hunt_claims (
  id uuid primary key default gen_random_uuid(),
  hunt_id uuid not null unique references public.hunts (id) on delete cascade,
  finder_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.hunt_reports (
  id uuid primary key default gen_random_uuid(),
  hunt_id uuid not null references public.hunts (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (
    reason in ('unsafe_location', 'private_information', 'inappropriate', 'other')
  ),
  details text check (details is null or char_length(details) <= 500),
  created_at timestamptz not null default now(),
  unique (hunt_id, reporter_id)
);

create function public.ensure_user_profile(user_id uuid, preferred_nickname text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_nickname text;
  generated_nickname text;
begin
  requested_nickname := left(
    btrim(coalesce(preferred_nickname, '')),
    24
  );

  if char_length(requested_nickname) >= 2 then
    begin
      insert into public.profiles (id, nickname)
      values (user_id, requested_nickname)
      on conflict (id) do nothing;
      return;
    exception when unique_violation then
      null;
    end;
  end if;

  loop
    generated_nickname :=
      'Найз ' || nextval('public.generated_nickname_seq')::text;

    begin
      insert into public.profiles (id, nickname)
      values (user_id, generated_nickname)
      on conflict (id) do nothing;
      return;
    exception when unique_violation then
      null;
    end;
  end loop;
end;
$$;

revoke all on function public.ensure_user_profile(uuid, text)
  from public, anon, authenticated;

create function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.ensure_user_profile(
    new.id,
    new.raw_user_meta_data ->> 'nickname'
  );

  return new;
end;
$$;

revoke all on function public.create_profile_for_new_user()
  from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

do $$
declare
  existing_user record;
begin
  for existing_user in
    select id, raw_user_meta_data
    from auth.users
  loop
    perform public.ensure_user_profile(
      existing_user.id,
      existing_user.raw_user_meta_data ->> 'nickname'
    );
  end loop;
end;
$$;

create function public.set_hunt_claimed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.hunts
  set status = 'claimed'
  where id = new.hunt_id
    and status = 'active';

  return new;
end;
$$;

create trigger on_hunt_claim_created
  after insert on public.hunt_claims
  for each row execute function public.set_hunt_claimed();

revoke all on function public.set_hunt_claimed()
  from public, anon, authenticated;

alter table public.profiles enable row level security;
alter table public.hunts enable row level security;
alter table public.hunt_claims enable row level security;
alter table public.hunt_reports enable row level security;

grant select on public.profiles to anon, authenticated;
grant update (nickname) on public.profiles to authenticated;
grant select on public.hunts to anon, authenticated;
grant insert (creator_id, title, district, clue, description, image_path)
  on public.hunts to authenticated;
grant update (title, district, clue, description, image_path)
  on public.hunts to authenticated;
grant select on public.hunt_claims to anon, authenticated;
grant insert (hunt_id, finder_id) on public.hunt_claims to authenticated;
grant insert (hunt_id, reporter_id, reason, details)
  on public.hunt_reports to authenticated;

create policy "Nicknames are public"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "Users update their own nickname"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Public can read visible hunts"
  on public.hunts for select
  to anon, authenticated
  using (
    status in ('active', 'claimed')
    or (select auth.uid()) = creator_id
  );

create policy "Users create their own hunts"
  on public.hunts for insert
  to authenticated
  with check ((select auth.uid()) = creator_id and status = 'active');

create policy "Users edit their own hunts"
  on public.hunts for update
  to authenticated
  using ((select auth.uid()) = creator_id and status = 'active')
  with check ((select auth.uid()) = creator_id and status = 'active');

create policy "Public can read hunt claims"
  on public.hunt_claims for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.hunts
      where hunts.id = hunt_id
        and hunts.status in ('active', 'claimed')
    )
  );

create policy "Users claim active hunts they did not create"
  on public.hunt_claims for insert
  to authenticated
  with check (
    (select auth.uid()) = finder_id
    and exists (
      select 1
      from public.hunts
      where hunts.id = hunt_id
        and hunts.creator_id <> (select auth.uid())
        and hunts.status = 'active'
    )
  );

create policy "Users report visible hunts"
  on public.hunt_reports for insert
  to authenticated
  with check (
    (select auth.uid()) = reporter_id
    and exists (
      select 1
      from public.hunts
      where hunts.id = hunt_id
        and hunts.status in ('active', 'claimed')
    )
  );

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'hunt-images',
  'hunt-images',
  true,
  4194304,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Public can view hunt images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'hunt-images');

create policy "Users upload images into their own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'hunt-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users update images in their own folder"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'hunt-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'hunt-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users delete images in their own folder"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'hunt-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
