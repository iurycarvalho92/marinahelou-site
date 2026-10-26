
CREATE TABLE public.voluntarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  email text NOT NULL,
  telefone text,
  cidade text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.voluntarios TO anon, authenticated;
GRANT ALL ON public.voluntarios TO service_role;
ALTER TABLE public.voluntarios ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Qualquer pessoa pode se cadastrar como voluntario"
  ON public.voluntarios FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    length(nome) BETWEEN 2 AND 120
    AND length(email) BETWEEN 5 AND 255
    AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  );

CREATE TABLE public.newsletter_inscricoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.newsletter_inscricoes TO anon, authenticated;
GRANT ALL ON public.newsletter_inscricoes TO service_role;
ALTER TABLE public.newsletter_inscricoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Qualquer pessoa pode se inscrever na newsletter"
  ON public.newsletter_inscricoes FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    length(email) BETWEEN 5 AND 255
    AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  );
