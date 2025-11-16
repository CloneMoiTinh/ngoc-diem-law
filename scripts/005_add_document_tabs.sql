-- Create tabbed content storage for legal documents
CREATE TABLE IF NOT EXISTS public.document_tabs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  tab_key TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Improve lookup performance
CREATE INDEX IF NOT EXISTS idx_document_tabs_document ON public.document_tabs(document_id);
CREATE INDEX IF NOT EXISTS idx_document_tabs_sort ON public.document_tabs(document_id, sort_order);

-- Enable row level security
ALTER TABLE public.document_tabs ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read tabbed content
CREATE POLICY IF NOT EXISTS "document_tabs_select_all"
  ON public.document_tabs FOR SELECT
  USING (true);

-- Restrict write operations to admins
CREATE POLICY IF NOT EXISTS "document_tabs_insert_admin"
  ON public.document_tabs FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY IF NOT EXISTS "document_tabs_update_admin"
  ON public.document_tabs FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY IF NOT EXISTS "document_tabs_delete_admin"
  ON public.document_tabs FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
