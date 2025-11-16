'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import useSWR from 'swr';

interface Category {
  id: string;
  name: string;
}

interface Document {
  id: string;
  title: string;
  description: string;
  category_id: string;
  so_hieu: string;
  ngay_ban_hanh: string;
  ngay_hieu_luc: string;
  ngay_het_hieu_luc: string;
  co_quan_ban_hanh: string;
  loai_van_ban: string;
  tinh_trang_hieu_luc: string;
  content: string;
  file_url: string;
  file_name: string;
  file_public_id?: string | null;
  uploaded_by: string;
}

interface DocumentFormProps {
  document?: Document | null;
  onClose: () => void;
  onSuccess: () => void;
}

const CLOUDINARY_CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_UPLOAD_PRESET =
  process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'ngocdiem_law';

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50MB

const fetcher = async () => {
  const supabase = createClient();
  const { data } = await supabase.from('categories').select('*').order('name');
  return data || [];
};

const DOCUMENT_TYPES = [
  'Hiến pháp',
  'Luật',
  'Nghị định',
  'Thông tư',
  'Quyết định',
  'Chỉ thị',
  'Sắc lệnh',
  'Quy chuẩn kỹ thuật',
  'Tiêu chuẩn',
  'Khác'
];

export default function DocumentForm({ document, onClose, onSuccess }: DocumentFormProps) {
  const { data: categories = [] } = useSWR<Category[]>('categories', fetcher);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    title: document?.title || '',
    description: document?.description || '',
    category_id: document?.category_id || '',
    so_hieu: document?.so_hieu || '',
    ngay_ban_hanh: document?.ngay_ban_hanh || '',
    ngay_hieu_luc: document?.ngay_hieu_luc || '',
    ngay_het_hieu_luc: document?.ngay_het_hieu_luc || '',
    co_quan_ban_hanh: document?.co_quan_ban_hanh || '',
    loai_van_ban: document?.loai_van_ban || '',
    tinh_trang_hieu_luc: document?.tinh_trang_hieu_luc || 'Còn hiệu lực',
    content: document?.content || '',
    file_url: document?.file_url || '',
    file_name: document?.file_name || '',
    file_public_id: document?.file_public_id || '',
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      if (!CLOUDINARY_CLOUD_NAME) {
        throw new Error('Thiếu cấu hình Cloudinary. Vui lòng kiểm tra biến môi trường.');
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        throw new Error('Tệp vượt quá dung lượng tối đa 50MB');
      }

      const uploadData = new FormData();
      uploadData.append('file', file);
      uploadData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

      console.log(' Starting direct Cloudinary upload:', file.name);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/raw/upload`,
        {
          method: 'POST',
          body: uploadData,
        }
      );

      console.log(' Upload response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error || 'Upload failed';
        console.error(' Upload error response:', errorMessage);
        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log(' Upload successful:', data.secure_url);
      
      setFormData((prev) => ({
        ...prev,
        file_url: data.secure_url,
        file_name: file.name,
        file_public_id: data.public_id || '',
        content: data.secure_url,
      }));
      
      setUploadSuccess(`Tải lên thành công: ${file.name}`);
      setTimeout(() => setUploadSuccess(null), 3000);
    } catch (error) {
      console.error(' Upload error:', error);
      setUploadError(error instanceof Error ? error.message : 'Lỗi khi tải lên tệp. Vui lòng thử lại.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSaveError(null);
    setSaveSuccess(null);

    try {
      // Validate required fields
      if (!formData.title.trim()) {
        throw new Error('Tiêu đề không được để trống');
      }
      if (!formData.category_id) {
        throw new Error('Vui lòng chọn danh mục');
      }

      const supabase = createClient();

      // Get current user for uploaded_by field
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Không thể xác thực người dùng');

      const docData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        category_id: formData.category_id,
        so_hieu: formData.so_hieu.trim() || null,
        ngay_ban_hanh: formData.ngay_ban_hanh || null,
        ngay_hieu_luc: formData.ngay_hieu_luc || null,
        ngay_het_hieu_luc: formData.ngay_het_hieu_luc || null,
        co_quan_ban_hanh: formData.co_quan_ban_hanh.trim() || null,
        loai_van_ban: formData.loai_van_ban || null,
        tinh_trang_hieu_luc: formData.tinh_trang_hieu_luc,
        content: formData.content.trim() || null,
        file_url: formData.file_url || null,
        file_name: formData.file_name || null,
        file_public_id: formData.file_public_id || null,
        uploaded_by: user.id,
      };

      if (document?.id) {
        // Update existing document
        const { error } = await supabase
          .from('documents')
          .update(docData)
          .eq('id', document.id);

        if (error) throw error;
        setSaveSuccess('Cập nhật tài liệu thành công');
      } else {
        // Create new document
        const { error } = await supabase
          .from('documents')
          .insert([docData]);

        if (error) throw error;
        setSaveSuccess('Tạo tài liệu mới thành công');
      }

      setTimeout(() => {
        onSuccess();
      }, 1500);
    } catch (error) {
      console.error(' Save error:', error);
      setSaveError(error instanceof Error ? error.message : 'Lỗi khi lưu tài liệu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{document ? 'Chỉnh sửa tài liệu' : 'Thêm tài liệu mới'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">

          <div className="border-t pt-6">
            <h3 className="font-semibold mb-4">Tải lên tệp</h3>
            
            {uploadError && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{uploadError}</AlertDescription>
              </Alert>
            )}
            
            {uploadSuccess && (
              <Alert className="mb-4 bg-green-50 border-green-200">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">{uploadSuccess}</AlertDescription>
              </Alert>
            )}

            <div>
              <label className="block text-sm font-medium mb-2">Tệp tài liệu (PDF, Word, Ảnh, Text)</label>
              <div className="flex items-center gap-2">
                <Input
                  type="file"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="flex-1"
                />
                {uploading && <span className="text-xs text-blue-500">Đang tải lên...</span>}
                {formData.file_name && !uploading && (
                  <span className="text-xs text-green-600 font-medium">✓ {formData.file_name}</span>
                )}
              </div>
            </div>
          </div>

          <div className="border-t pt-6">
            <h3 className="font-semibold mb-4">Thông tin chung</h3>
            <div>
              <label className="block text-sm font-medium mb-1">Tiêu đề <span className="text-red-500">*</span></label>
              <Input
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Tên tài liệu pháp luật"
              />
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium mb-1">Mô tả</label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Mô tả chi tiết về tài liệu"
                rows={3}
              />
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium mb-1">Nội dung luật (tóm tắt)</label>
              <Textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="Nội dung chính của tài liệu hoặc để trống nếu tệp đã tải lên..."
                rows={4}
              />
            </div>
          </div>

          <div className="border-t pt-6">
            <h3 className="font-semibold mb-4">Thông tin pháp luật</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Số hiệu</label>
                <Input
                  value={formData.so_hieu}
                  onChange={(e) => setFormData({ ...formData, so_hieu: e.target.value })}
                  placeholder="VD: 01/2024/QH15"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Loại văn bản</label>
                <Select value={formData.loai_van_ban} onValueChange={(value) => setFormData({ ...formData, loai_van_ban: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn loại" />
                  </SelectTrigger>
                  <SelectContent>
                    {DOCUMENT_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Cơ quan ban hành</label>
                <Input
                  value={formData.co_quan_ban_hanh}
                  onChange={(e) => setFormData({ ...formData, co_quan_ban_hanh: e.target.value })}
                  placeholder="VD: Quốc hội"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Ngày ban hành</label>
                <Input
                  type="date"
                  value={formData.ngay_ban_hanh}
                  onChange={(e) => setFormData({ ...formData, ngay_ban_hanh: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Ngày hiệu lực</label>
                <Input
                  type="date"
                  value={formData.ngay_hieu_luc}
                  onChange={(e) => setFormData({ ...formData, ngay_hieu_luc: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Ngày hết hiệu lực</label>
                <Input
                  type="date"
                  value={formData.ngay_het_hieu_luc}
                  onChange={(e) => setFormData({ ...formData, ngay_het_hieu_luc: e.target.value })}
                />
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1">Tình trạng hiệu lực</label>
                <Select value={formData.tinh_trang_hieu_luc} onValueChange={(value) => setFormData({ ...formData, tinh_trang_hieu_luc: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Còn hiệu lực">Còn hiệu lực</SelectItem>
                    <SelectItem value="Hết hiệu lực">Hết hiệu lực</SelectItem>
                    <SelectItem value="Sửa đổi, bổ sung">Sửa đổi, bổ sung</SelectItem>
                    <SelectItem value="Chưa có hiệu lực">Chưa có hiệu lực</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="border-t pt-6">
            <h3 className="font-semibold mb-4">Phân loại</h3>
            <div>
              <label className="block text-sm font-medium mb-1">Danh mục pháp luật <span className="text-red-500">*</span></label>
              <Select value={formData.category_id} onValueChange={(value) => setFormData({ ...formData, category_id: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn danh mục" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {saveError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{saveError}</AlertDescription>
            </Alert>
          )}
          
          {saveSuccess && (
            <Alert className="bg-green-50 border-green-200">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">{saveSuccess}</AlertDescription>
            </Alert>
          )}

          <div className="flex gap-2 justify-end border-t pt-6">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading || uploading}>
              Hủy
            </Button>
            <Button type="submit" disabled={loading || uploading}>
              {loading ? 'Đang lưu...' : document ? 'Cập nhật' : 'Tạo mới'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
