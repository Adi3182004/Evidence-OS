
revoke execute on function public.match_evidence(vector, int, uuid) from public, anon;
grant execute on function public.match_evidence(vector, int, uuid) to authenticated;
