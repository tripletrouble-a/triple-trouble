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

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'Public can view hunt images'
  ) then
    execute $policy$
      create policy "Public can view hunt images"
        on storage.objects for select
        to anon, authenticated
        using (bucket_id = 'hunt-images')
    $policy$;
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'Users upload images into their own folder'
  ) then
    execute $policy$
      create policy "Users upload images into their own folder"
        on storage.objects for insert
        to authenticated
        with check (
          bucket_id = 'hunt-images'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        )
    $policy$;
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'Users update images in their own folder'
  ) then
    execute $policy$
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
        )
    $policy$;
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'Users delete images in their own folder'
  ) then
    execute $policy$
      create policy "Users delete images in their own folder"
        on storage.objects for delete
        to authenticated
        using (
          bucket_id = 'hunt-images'
          and (storage.foldername(name))[1] = (select auth.uid())::text
        )
    $policy$;
  end if;
end;
$$;
