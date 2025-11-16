'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, CheckCircle2, Trash2, Plus } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import useSWR from 'swr';

interface Document {
  id: string;
  title: string;
  so_hieu: string;
}

interface RelatedDocument {
  id: string;
  document_id: string;
  related_document_id: string;
  relationship_type: string;
  description: string | null;
  documents_main?: Document;
  documents_related?: Document;
}

const RELATIONSHIP_TYPES = [
  'VB trước',
  'VB sau',
  'VB sửa đổi',
  'VB bổ sung',
  'VB thay thế',
  'VB liên quan khác'
];

const fetcher = async (url: string) => {
  const supabase = createClient();
  if (url === 'documents') {
    const { data } = await supabase
      .from('documents')
      .select('id, title, so_hieu')
      .order('title');
    return data || [];
  }
  return null;
};

export default function RelatedDocumentsManagement() {
  const { data: documents = [] } = useSWR<Document[]>('documents', fetcher);
  const [selectedDocument, setSelectedDocument] = useState<string>('');
  const [relatedDocs, setRelatedDocs] = useState<RelatedDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [newRelation, setNewRelation] = useState({
    related_document_id: '',
    relationship_type: 'VB liên quan khác',
    description: '',
  });

  useEffect(() => {
    if (selectedDocument) {
      fetchRelatedDocuments(selectedDocument);
    }
  }, [selectedDocument]);

  const fetchRelatedDocuments = async (docId: string) => {
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from('related_documents')
        .select(`
          *,
          documents_main:document_id(id, title, so_hieu),
          documents_related:related_document_id(id, title, so_hieu)
        `)
        .eq('document_id', docId)
        .order('display_order', { ascending: true });

      setRelatedDocs(data || []);
    } catch (err) {
      console.error('Error fetching related documents:', err);
    }
  };

  const handleAddRelation = async () => {
    if (!selectedDocument || !newRelation.related_document_id) {
      setError('Vui lòng chọn văn bản chính và văn bản liên quan');
      return;
    }

    if (selectedDocument === newRelation.related_document_id) {
      setError('Văn bản không thể liên quan với chính nó');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const supabase = createClient();
      
      // Check if relation already exists
      const { data: existing } = await supabase
        .from('related_documents')
        .select('id')
        .eq('document_id', selectedDocument)
        .eq('related_document_id', newRelation.related_document_id)
        .single();

      if (existing) {
        setError('Quan hệ này đã tồn tại');
        return;
      }

      const { error: insertError } = await supabase
        .from('related_documents')
        .insert({
          document_id: selectedDocument,
          related_document_id: newRelation.related_document_id,
          relationship_type: newRelation.relationship_type,
          description: newRelation.description || null,
          display_order: relatedDocs.length,
        });

      if (insertError) throw insertError;

      setSuccess('Thêm quan hệ thành công');
      setNewRelation({
        related_document_id: '',
        relationship_type: 'VB liên quan khác',
        description: '',
      });
      fetchRelatedDocuments(selectedDocument);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi khi thêm quan hệ');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRelation = async (relationId: string) => {
    if (!window.confirm('Xác nhận xóa quan hệ này?')) return;

    try {
      const supabase = createClient();
      await supabase
        .from('related_documents')
        .delete()
        .eq('id', relationId);

      setSuccess('Xóa quan hệ thành công');
      if (selectedDocument) {
        fetchRelatedDocuments(selectedDocument);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi khi xóa quan hệ');
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Quản lý Văn bản Liên quan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert className="bg-green-50 border-green-200">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">{success}</AlertDescription>
            </Alert>
          )}

          <div>
            <label className="block text-sm font-medium mb-2">Chọn Văn bản Chính</label>
            <Select value={selectedDocument} onValueChange={setSelectedDocument}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn văn bản" />
              </SelectTrigger>
              <SelectContent className="max-h-[300px]">
                {documents.map((doc) => (
                  <SelectItem key={doc.id} value={doc.id}>
                    {doc.title} {doc.so_hieu ? `(${doc.so_hieu})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedDocument && (
            <div className="border-t pt-6 space-y-4">
              <h3 className="font-semibold">Thêm Văn bản Liên quan</h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium mb-2">Văn bản Liên quan</label>
                  <Select value={newRelation.related_document_id} onValueChange={(value) => setNewRelation({ ...newRelation, related_document_id: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn văn bản liên quan" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {documents
                        .filter((doc) => doc.id !== selectedDocument)
                        .map((doc) => (
                          <SelectItem key={doc.id} value={doc.id}>
                            {doc.title} {doc.so_hieu ? `(${doc.so_hieu})` : ''}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Loại Quan hệ</label>
                  <Select value={newRelation.relationship_type} onValueChange={(value) => setNewRelation({ ...newRelation, relationship_type: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {RELATIONSHIP_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Mô tả (Tùy chọn)</label>
                <Input
                  placeholder="Mô tả chi tiết quan hệ giữa các văn bản"
                  value={newRelation.description}
                  onChange={(e) => setNewRelation({ ...newRelation, description: e.target.value })}
                />
              </div>

              <Button onClick={handleAddRelation} disabled={loading || !newRelation.related_document_id}>
                <Plus className="h-4 w-4 mr-2" />
                Thêm Quan hệ
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedDocument && relatedDocs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Các Văn bản Liên quan Hiện tại</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {relatedDocs.map((relation) => (
                <div key={relation.id} className="flex items-start justify-between p-3 bg-gray-50 rounded-lg border">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{relation.documents_related?.title}</p>
                    {relation.documents_related?.so_hieu && (
                      <p className="text-xs text-gray-500">{relation.documents_related.so_hieu}</p>
                    )}
                    <div className="flex gap-2 mt-2">
                      <span className="inline-block px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded">
                        {relation.relationship_type}
                      </span>
                      {relation.description && (
                        <span className="text-xs text-gray-600 italic">{relation.description}</span>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteRelation(relation.id)}
                    className="text-red-600 hover:text-red-700 ml-2"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {selectedDocument && relatedDocs.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-500 text-center py-8">Chưa có văn bản liên quan cho tài liệu này</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
