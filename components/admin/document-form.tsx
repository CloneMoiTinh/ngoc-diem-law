'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import useSWR from 'swr';
import { Upload } from 'lucide-react';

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
}

interface DocumentFormProps {
  document?: Document | null;
  onClose: () => void;
  onSuccess: () => void;
}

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
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const uploadData = new FormData();
      uploadData.append('file', file);
      uploadData.append('upload_preset', 'ngocdiemlaw');

      const response = await fetch(
        'https://api.cloudinary.com/v1_1/YOUR_CLOUDINARY_CLOUD_NAME/auto/upload',
        {
          method: 'POST',
          body: uploadData,
        }
      );

      const data = await response.json();
      setFormData((prev) => ({
        ...prev,
        file_url: data.secure_url,
        file_name: file.name,
        content: data.secure_url, // Store URL as content reference
      }));
    } catch (error) {
      console.error('Upload error:', error);
      alert('Lỗi khi tải lên tệp');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const supabase = createClient();

      if (document?.id) {
        await supabase.from('documents').update(formData).eq('id', document.id);
      } else {
        await supabase.from('documents').insert([formData]);
      }

      onSuccess();
    } catch (error) {
      console.error('Error saving document:', error);
      alert('Lỗi khi lưu tài liệu');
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
                <span className="text-xs text-muted-foreground">
                  {formData.file_name && `Tệp: ${formData.file_name}`}
                </span>
              </div>
              {uploading && <p className="text-sm text-blue-500 mt-2">Đang tải lên...</p>}
            </div>
          </div>

          <div className="border-t pt-6">
            <h3 className="font-semibold mb-4">Thông tin chung</h3>
            <div>
              <label className="block text-sm font-medium mb-1">Tiêu đề</label>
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
                placeholder="Nội dung chính của tài liệu..."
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
              <label className="block text-sm font-medium mb-1">Danh mục pháp luật</label>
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

          <div className="flex gap-2 justify-end border-t pt-6">
            <Button type="button" variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" disabled={loading || uploading}>
              {loading ? 'Đang lưu...' : 'Lưu tài liệu'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
