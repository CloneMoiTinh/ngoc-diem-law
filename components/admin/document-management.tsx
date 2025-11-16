'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Trash2, Edit2, Plus, FileText } from 'lucide-react';
import DocumentForm from './document-form';

interface Document {
  id: string;
  title: string;
  description: string;
  category_id: string;
  file_name: string;
  file_size: number;
  file_public_id?: string | null;
  created_at: string;
  so_hieu: string;
  ngay_ban_hanh: string;
  ngay_hieu_luc: string;
  ngay_het_hieu_luc: string;
  co_quan_ban_hanh: string;
  loai_van_ban: string;
  tinh_trang_hieu_luc: string;
}

const fetcher = async () => {
  const supabase = createClient();
  const { data } = await supabase
    .from('documents')
    .select('*')
    .order('created_at', { ascending: false });
  return data || [];
};

export default function DocumentManagement() {
  const { data: documents = [], mutate } = useSWR('documents', fetcher);
  const [showForm, setShowForm] = useState(false);
  const [editingDoc, setEditingDoc] = useState<Document | null>(null);
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredDocs = documents.filter((doc: Document) =>
    doc.title.toLowerCase().includes(search.toLowerCase()) ||
    doc.so_hieu?.toLowerCase().includes(search.toLowerCase()) ||
    doc.loai_van_ban?.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async (doc: Document) => {
    if (!confirm('Bạn có chắc chắn muốn xóa tài liệu này?')) return;

    const supabase = createClient();
    setDeletingId(doc.id);

    try {
      if (doc.file_public_id) {
        const response = await fetch('/api/cloudinary/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ publicId: doc.file_public_id, resourceType: 'raw' }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || 'Không thể xóa tệp trên Cloudinary');
        }
      }

      const { error } = await supabase.from('documents').delete().eq('id', doc.id);
      if (error) throw error;
      mutate();
    } catch (error) {
      console.error(' Delete document error:', error);
      alert(error instanceof Error ? error.message : 'Lỗi khi xóa tài liệu');
    } finally {
      setDeletingId(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Còn hiệu lực':
        return 'bg-green-100 text-green-800';
      case 'Hết hiệu lực':
        return 'bg-red-100 text-red-800';
      case 'Sửa đổi, bổ sung':
        return 'bg-yellow-100 text-yellow-800';
      case 'Chưa có hiệu lực':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Quản lý tài liệu pháp luật</CardTitle>
              <CardDescription>Thêm, chỉnh sửa hoặc xóa tài liệu</CardDescription>
            </div>
            <Button
              onClick={() => {
                setEditingDoc(null);
                setShowForm(true);
              }}
              className="gap-2"
            >
              <Plus className="w-4 h-4" />
              Thêm tài liệu
            </Button>
          </div>
        </CardHeader>
      </Card>

      {showForm && (
        <DocumentForm
          document={editingDoc}
          onClose={() => {
            setShowForm(false);
            setEditingDoc(null);
          }}
          onSuccess={() => {
            mutate();
            setShowForm(false);
            setEditingDoc(null);
          }}
        />
      )}

      <div className="flex gap-2 mb-4">
        <Input
          placeholder="Tìm kiếm theo tiêu đề, số hiệu, loại văn bản..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1"
        />
      </div>

      <div className="space-y-3">
        {filteredDocs.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
              Không có tài liệu nào. Hãy tạo tài liệu đầu tiên.
            </CardContent>
          </Card>
        ) : (
          filteredDocs.map((doc: Document) => (
            <Card key={doc.id} className="hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <FileText className="w-5 h-5 text-blue-500" />
                        <h3 className="font-semibold text-lg">{doc.title}</h3>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{doc.description}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingDoc(doc);
                          setShowForm(true);
                        }}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(doc)}
                        disabled={deletingId === doc.id}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-3 border-t">
                    <div className="text-sm">
                      <span className="font-medium text-muted-foreground">Số hiệu:</span>
                      <p className="text-foreground">{doc.so_hieu || '—'}</p>
                    </div>
                    <div className="text-sm">
                      <span className="font-medium text-muted-foreground">Loại văn bản:</span>
                      <p className="text-foreground">{doc.loai_van_ban || '—'}</p>
                    </div>
                    <div className="text-sm">
                      <span className="font-medium text-muted-foreground">Cơ quan ban hành:</span>
                      <p className="text-foreground">{doc.co_quan_ban_hanh || '—'}</p>
                    </div>
                    <div className="text-sm">
                      <span className="font-medium text-muted-foreground">Ngày ban hành:</span>
                      <p className="text-foreground">{doc.ngay_ban_hanh || '—'}</p>
                    </div>
                    <div className="text-sm">
                      <span className="font-medium text-muted-foreground">Ngày hiệu lực:</span>
                      <p className="text-foreground">{doc.ngay_hieu_luc || '—'}</p>
                    </div>
                    <div className="text-sm">
                      <span className="font-medium text-muted-foreground">Tình trạng:</span>
                      <span className={`inline-block mt-1 px-2 py-1 rounded text-xs font-semibold ${getStatusColor(doc.tinh_trang_hieu_luc)}`}>
                        {doc.tinh_trang_hieu_luc || 'Không xác định'}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
