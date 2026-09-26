-- Supabase grants execute on new public functions to anon by default.
-- The community functions already return nothing without a signed-in user;
-- this also refuses signed-out callers at the permission level.

revoke execute on function public.rerun_get_show_community_reviews(integer, integer) from anon;
revoke execute on function public.rerun_get_show_community_stats(integer) from anon;
revoke execute on function public.rerun_get_community_rankings(text, integer) from anon;
