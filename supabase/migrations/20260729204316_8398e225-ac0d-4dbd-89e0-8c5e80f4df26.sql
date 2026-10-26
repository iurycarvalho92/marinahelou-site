-- Admin-only read access for lead tables
CREATE POLICY "Admins leem voluntarios"
ON public.voluntarios FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins leem inscricoes newsletter"
ON public.newsletter_inscricoes FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Prevent anonymous listing of the public cover bucket.
-- Public buckets still serve files over their public URLs without this policy.
DROP POLICY IF EXISTS "Capas sao publicas" ON storage.objects;

CREATE POLICY "Admins listam capas"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'post-covers' AND public.has_role(auth.uid(), 'admin'::app_role));

-- Tighten execute rights on the security definer helper
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;