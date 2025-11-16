-- Create table for managing relationships between documents
CREATE TABLE IF NOT EXISTS public.related_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  related_document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  relationship_type TEXT NOT NULL CHECK (relationship_type IN (
    'VB trước',
    'VB sau',
    'VB sửa đổi',
    'VB bổ sung',
    'VB thay thế',
    'VB liên quan khác'
  )),
  description TEXT,
  display_order INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(document_id, related_document_id)
);

-- Enable RLS
ALTER TABLE public.related_documents ENABLE ROW LEVEL SECURITY;

-- RLS Policies - everyone can read related documents
CREATE POLICY "related_documents_select_all"
  ON public.related_documents FOR SELECT
  USING (true);

-- Only admins can insert related documents
CREATE POLICY "related_documents_insert_admin"
  ON public.related_documents FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Only admins can update related documents
CREATE POLICY "related_documents_update_admin"
  ON public.related_documents FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Only admins can delete related documents
CREATE POLICY "related_documents_delete_admin"
  ON public.related_documents FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Create indexes for better query performance
CREATE INDEX idx_related_documents_document_id ON public.related_documents(document_id);
CREATE INDEX idx_related_documents_related_document_id ON public.related_documents(related_document_id);
CREATE INDEX idx_related_documents_relationship_type ON public.related_documents(relationship_type);
