-- Add legal metadata columns to documents table
ALTER TABLE documents ADD COLUMN IF NOT EXISTS so_hieu VARCHAR(100);
ALTER TABLE documents ADD COLUMN IF NOT EXISTS ngay_ban_hanh DATE;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS ngay_hieu_luc DATE;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS ngay_het_hieu_luc DATE;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS co_quan_ban_hanh VARCHAR(255);
ALTER TABLE documents ADD COLUMN IF NOT EXISTS loai_van_ban VARCHAR(100);
ALTER TABLE documents ADD COLUMN IF NOT EXISTS tinh_trang_hieu_luc VARCHAR(50) DEFAULT 'Còn hiệu lực';

-- Create index for frequently searched fields
CREATE INDEX IF NOT EXISTS idx_documents_so_hieu ON documents(so_hieu);
CREATE INDEX IF NOT EXISTS idx_documents_loai_van_ban ON documents(loai_van_ban);
CREATE INDEX IF NOT EXISTS idx_documents_tinh_trang ON documents(tinh_trang_hieu_luc);
