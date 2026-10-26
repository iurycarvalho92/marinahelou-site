ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS secondary_themes text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS source_url text,
  ADD COLUMN IF NOT EXISTS reading_minutes integer;

CREATE TABLE public.post_images (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 1,
  url text NOT NULL,
  alt text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'corpo',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX post_images_post_id_idx ON public.post_images(post_id, sort_order);

GRANT SELECT ON public.post_images TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.post_images TO authenticated;
GRANT ALL ON public.post_images TO service_role;

ALTER TABLE public.post_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Qualquer pessoa ve imagens de noticias publicadas"
ON public.post_images FOR SELECT TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_images.post_id AND p.published = true));

CREATE POLICY "Admins leem todas as imagens"
ON public.post_images FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins gerenciam imagens"
ON public.post_images FOR ALL TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_post_images_updated_at
BEFORE UPDATE ON public.post_images
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();