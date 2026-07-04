
-- relationships (graph edges)
CREATE TABLE public.relationships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  source_type text NOT NULL,
  source_id uuid NOT NULL,
  target_type text NOT NULL,
  target_id uuid NOT NULL,
  label text,
  weight numeric DEFAULT 1,
  confidence numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.relationships TO authenticated;
GRANT ALL ON public.relationships TO service_role;
ALTER TABLE public.relationships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Case members manage relationships" ON public.relationships
  FOR ALL USING (public.is_case_member(case_id, auth.uid()))
  WITH CHECK (public.is_case_member(case_id, auth.uid()));
CREATE INDEX ON public.relationships(case_id);

-- processing_jobs (AI pipeline)
CREATE TABLE public.processing_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  evidence_id uuid NOT NULL REFERENCES public.evidence(id) ON DELETE CASCADE,
  stage text NOT NULL,
  status text NOT NULL DEFAULT 'queued',
  progress numeric NOT NULL DEFAULT 0,
  message text,
  result jsonb,
  error text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.processing_jobs TO authenticated;
GRANT ALL ON public.processing_jobs TO service_role;
ALTER TABLE public.processing_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Case members read processing jobs" ON public.processing_jobs
  FOR SELECT USING (public.is_case_member(case_id, auth.uid()));
CREATE POLICY "Case members write processing jobs" ON public.processing_jobs
  FOR INSERT WITH CHECK (public.is_case_member(case_id, auth.uid()));
CREATE POLICY "Case members update processing jobs" ON public.processing_jobs
  FOR UPDATE USING (public.is_case_member(case_id, auth.uid()))
  WITH CHECK (public.is_case_member(case_id, auth.uid()));
CREATE INDEX ON public.processing_jobs(case_id);
CREATE INDEX ON public.processing_jobs(evidence_id);
CREATE TRIGGER trg_processing_jobs_updated BEFORE UPDATE ON public.processing_jobs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- locations
CREATE TABLE public.locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  name text NOT NULL,
  address text,
  lat numeric,
  lng numeric,
  kind text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.locations TO authenticated;
GRANT ALL ON public.locations TO service_role;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Case members manage locations" ON public.locations
  FOR ALL USING (public.is_case_member(case_id, auth.uid()))
  WITH CHECK (public.is_case_member(case_id, auth.uid()));
CREATE INDEX ON public.locations(case_id);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.evidence;
ALTER PUBLICATION supabase_realtime ADD TABLE public.timeline_events;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.tasks;
ALTER PUBLICATION supabase_realtime ADD TABLE public.processing_jobs;
