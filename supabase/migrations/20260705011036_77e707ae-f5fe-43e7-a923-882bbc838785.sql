
ALTER TABLE public.evidence ADD COLUMN IF NOT EXISTS transcript TEXT;
ALTER TABLE public.evidence ADD COLUMN IF NOT EXISTS ocr_text TEXT;
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS storage_path TEXT;
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS summary TEXT;
