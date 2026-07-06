CREATE TABLE public.annotations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  evidence_id uuid NOT NULL REFERENCES public.evidence(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'region',
  page integer,
  timestamp_ms integer,
  region jsonb,
  color text DEFAULT '#22d3ee',
  label text,
  body text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_annotations_evidence ON public.annotations(evidence_id);
CREATE INDEX idx_annotations_case ON public.annotations(case_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.annotations TO authenticated;
GRANT ALL ON public.annotations TO service_role;

ALTER TABLE public.annotations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Case members can view annotations"
  ON public.annotations FOR SELECT TO authenticated
  USING (public.is_case_member(case_id, auth.uid()));

CREATE POLICY "Case members can create annotations"
  ON public.annotations FOR INSERT TO authenticated
  WITH CHECK (public.is_case_member(case_id, auth.uid()) AND author_id = auth.uid());

CREATE POLICY "Authors can update own annotations"
  ON public.annotations FOR UPDATE TO authenticated
  USING (author_id = auth.uid())
  WITH CHECK (author_id = auth.uid());

CREATE POLICY "Authors or admins can delete annotations"
  ON public.annotations FOR DELETE TO authenticated
  USING (author_id = auth.uid() OR public.is_admin(auth.uid()));

CREATE TRIGGER update_annotations_updated_at
  BEFORE UPDATE ON public.annotations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER PUBLICATION supabase_realtime ADD TABLE public.annotations;