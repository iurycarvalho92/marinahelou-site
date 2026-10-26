CREATE OR REPLACE FUNCTION public.update_updated_at_column() RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$ LANGUAGE plpgsql SET search_path = public;

CREATE TABLE public.pc_axis_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  axis text NOT NULL,
  year integer NOT NULL,
  quarter text NOT NULL,
  quarter_order integer NOT NULL DEFAULT 1,
  content text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (axis, year, quarter)
);
GRANT SELECT ON public.pc_axis_entries TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pc_axis_entries TO authenticated;
GRANT ALL ON public.pc_axis_entries TO service_role;
ALTER TABLE public.pc_axis_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pc_axis_public_read" ON public.pc_axis_entries FOR SELECT USING (true);
CREATE POLICY "pc_axis_admin_write" ON public.pc_axis_entries FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER update_pc_axis_entries_updated_at BEFORE UPDATE ON public.pc_axis_entries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.pc_gallery_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section text NOT NULL,
  title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.pc_gallery_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pc_gallery_items TO authenticated;
GRANT ALL ON public.pc_gallery_items TO service_role;
ALTER TABLE public.pc_gallery_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pc_gallery_public_read" ON public.pc_gallery_items FOR SELECT USING (true);
CREATE POLICY "pc_gallery_admin_write" ON public.pc_gallery_items FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER update_pc_gallery_items_updated_at BEFORE UPDATE ON public.pc_gallery_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.pc_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL,
  value text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.pc_metrics TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pc_metrics TO authenticated;
GRANT ALL ON public.pc_metrics TO service_role;
ALTER TABLE public.pc_metrics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pc_metrics_public_read" ON public.pc_metrics FOR SELECT USING (true);
CREATE POLICY "pc_metrics_admin_write" ON public.pc_metrics FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER update_pc_metrics_updated_at BEFORE UPDATE ON public.pc_metrics FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.pc_metrics (label, value, sort_order) VALUES
('Ofícios enviados', '441', 1),
('Requerimentos', '40', 2),
('Projetos de lei', '69', 3),
('Leis aprovadas', '11', 4);