CREATE POLICY "Capas sao publicas"
ON storage.objects FOR SELECT
USING (bucket_id = 'post-covers');

CREATE POLICY "Admins enviam capas"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'post-covers' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins atualizam capas"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'post-covers' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins apagam capas"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'post-covers' AND public.has_role(auth.uid(), 'admin'));