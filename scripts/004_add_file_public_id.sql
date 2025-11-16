-- Add Cloudinary public id reference to documents table
ALTER TABLE documents
ADD COLUMN IF NOT EXISTS file_public_id TEXT;
