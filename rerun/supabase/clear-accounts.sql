-- Wipe all Rerun accounts and data (run in SQL Editor)
-- https://supabase.com/dashboard/project/tiqtsvijliszphhkmhhj/sql/new

delete from public.rerun_user_shows;
delete from public.rerun_profiles;
delete from auth.users;
