
CREATE POLICY "case members read reports" ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'reports'
    AND public.is_case_member(((storage.foldername(name))[1])::uuid, auth.uid())
  );
CREATE POLICY "case members write reports" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'reports'
    AND public.is_case_member(((storage.foldername(name))[1])::uuid, auth.uid())
  );
CREATE POLICY "case members update reports" ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'reports'
    AND public.is_case_member(((storage.foldername(name))[1])::uuid, auth.uid())
  );
