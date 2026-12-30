-- Mango Intelligence: private per-user file storage
-- Run against Supabase project qljrovvqgvcyfoztmghk.
insert into storage.buckets (id, name, public) values ('mango-user-files','mango-user-files',false) on conflict (id) do update set public=false;
drop policy if exists "mango_files_select_owner_or_gm" on storage.objects;
drop policy if exists "mango_files_insert_owner_or_gm" on storage.objects;
drop policy if exists "mango_files_update_owner_or_gm" on storage.objects;
drop policy if exists "mango_files_delete_owner_or_gm" on storage.objects;
create policy "mango_files_select_owner_or_gm" on storage.objects for select to authenticated using (bucket_id='mango-user-files' and (private.is_gm() or ((storage.foldername(name))[1]='USUARIO' and (storage.foldername(name))[3]=(select auth.uid())::text) or ((storage.foldername(name))[1]='GM' and (storage.foldername(name))[2]=(select auth.uid())::text)));
create policy "mango_files_insert_owner_or_gm" on storage.objects for insert to authenticated with check (bucket_id='mango-user-files' and (private.is_gm() or ((storage.foldername(name))[1]='USUARIO' and (storage.foldername(name))[2]=(select auth.jwt()->>'email') and (storage.foldername(name))[3]=(select auth.uid())::text)));
create policy "mango_files_update_owner_or_gm" on storage.objects for update to authenticated using (bucket_id='mango-user-files' and (private.is_gm() or (storage.foldername(name))[3]=(select auth.uid())::text)) with check (bucket_id='mango-user-files' and (private.is_gm() or (storage.foldername(name))[3]=(select auth.uid())::text));
create policy "mango_files_delete_owner_or_gm" on storage.objects for delete to authenticated using (bucket_id='mango-user-files' and (private.is_gm() or ((storage.foldername(name))[3]=(select auth.uid())::text) or ((storage.foldername(name))[1]='GM' and (storage.foldername(name))[2]=(select auth.uid())::text)));
