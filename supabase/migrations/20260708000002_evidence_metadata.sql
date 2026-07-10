-- ============================================================
-- EVIDENCE OS — Migration: Add Metadata Column to Evidence
-- ============================================================

-- ==== ADD metadata TO EVIDENCE ====
ALTER TABLE public.evidence ADD COLUMN IF NOT EXISTS metadata jsonb;
