'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/navbar';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Download, Bookmark, Copy, Eye, AlertCircle, FileText, MessageCircle } from 'lucide-react';

interface Document {
  id: string;
  title: string;
  description: string;
  content: string;
  so_hieu: string;
  ngay_ban_hanh: string;
  ngay_hieu_luc: string;
  ngay_het_hieu_luc: string;
  co_quan_ban_hanh: string;
  loai_van_ban: string;
  tinh_trang_hieu_luc: string;
  category_id: string;
  file_url: string;
  file_name: string;
  created_at: string;
  categories?: {
    name: string;
  };
}

interface Note {
  id: string;
  content: string;
  page_number: number;
  created_at: string;
}

export default function DocumentDetailPage() {
  const params = useParams();
  const docId = params.id as string;
  const [document, setDocument] = useState<Document | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [newNote, setNewNote] = useState('');
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const fetchUserAndData = async () => {
      const supabase = createClient();
      
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      setUser(currentUser);

      // Fetch document
      const { data: doc } = await supabase
        .from('documents')
        .select('*, categories(name)')
        .eq('id', docId)
        .single();
      
      setDocument(doc);

      if (currentUser && doc) {
        // Check if bookmarked
        const { data: bookmark } = await supabase
          .from('bookmarks')
          .select('id')
          .eq('document_id', docId)
          .eq('user_id', currentUser.id)
          .single();
        
        setIsBookmarked(!!bookmark);

        // Fetch user's notes
        const { data: userNotes } = await supabase
          .from('notes')
          .select('*')
          .eq('document_id', docId)
          .eq('user_id', currentUser.id)
          .order('created_at', { ascending: false });
        
        setNotes(userNotes || []);
      }

      // Fetch related documents
      if (doc) {
        const { data: related } = await supabase
          .from('documents')
          .select('id, title, tinh_trang_hieu_luc')
          .eq('category_id', doc.category_id)
          .neq('id', docId)
          .limit(5);
        
        setRelatedDocs(related || []);
      }

      setIsLoading(false);
    };

    fetchUserAndData();
  }, [docId]);

  const toggleBookmark = async () => {
    if (!user) return;

    const supabase = createClient();
    
    if (isBookmarked) {
      await supabase
        .from('bookmarks')
        .delete()
        .eq('document_id', docId)
        .eq('user_id', user.id);
    } else {
      await supabase
        .from('bookmarks')
        .insert({
          document_id: docId,
          user_id: user.id,
        });
    }
    
    setIsBookmarked(!isBookmarked);
  };

  const addNote = async () => {
    if (!user || !newNote.trim()) return;

    const supabase = createClient();
    
    const { data: note } = await supabase
      .from('notes')
      .insert({
        document_id: docId,
        user_id: user.id,
        content: newNote,
        page_number: 1,
      })
      .select()
      .single();
    
    if (note) {
      setNotes([note, ...notes]);
      setNewNote('');
    }
  };

  const deleteNote = async (noteId: string) => {
    const supabase = createClient();
    
    await supabase
      .from('notes')
      .delete()
      .eq('id', noteId);
    
    setNotes(notes.filter(n => n.id !== noteId));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Còn hiệu lực':
        return 'bg-green-50 border-green-200 text-green-700';
      case 'Hết hiệu lực':
        return 'bg-red-50 border-red-200 text-red-700';
      case 'Sắp hết hiệu lực':
        return 'bg-yellow-50 border-yellow-200 text-yellow-700';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-700';
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const [relatedDocs, setRelatedDocs] = useState<any[]>([]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="mx-auto max-w-5xl px-4 py-8 text-center">
          <p className="text-gray-600">Đang tải...</p>
        </div>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="mx-auto max-w-5xl px-4 py-8 text-center">
          <p className="text-gray-600">Không tìm thấy văn bản</p>
          <Link href="/documents">
            <Button className="mt-4">Quay lại tìm kiếm</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Top Action Buttons */}
        <div className="flex flex-wrap gap-2 mb-6 pb-4 border-b">
          <Button variant="outline" size="sm" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Mục lục
          </Button>
          <Button variant="outline" size="sm" className="flex items-center gap-2">
            {document.so_hieu}
          </Button>
          <Button variant="outline" size="sm" className="flex items-center gap-2">
            Số hiệu VB
          </Button>
          <Button 
            variant={isBookmarked ? 'default' : 'outline'} 
            size="sm" 
            onClick={toggleBookmark}
            disabled={!user}
            className="flex items-center gap-2"
          >
            <Bookmark className="h-4 w-4" />
            {isBookmarked ? 'Đã lưu' : 'Lưu'}
          </Button>
          {document.file_url && (
            <a href={document.file_url} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm" className="flex items-center gap-2">
                <Download className="h-4 w-4" />
                Tải VB
              </Button>
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-semibold text-gray-600">Số hiệu</label>
                  <p className="text-gray-900 mt-1">{document.so_hieu}</p>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-600">Ngày ban hành</label>
                  <p className="text-gray-900 mt-1">{formatDate(document.ngay_ban_hanh)}</p>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-600">Ngày hiệu lực</label>
                  <p className="text-gray-900 mt-1">{formatDate(document.ngay_hieu_luc)}</p>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-600">Ngày hết hiệu lực</label>
                  <p className="text-gray-900 mt-1">{document.ngay_het_hieu_luc ? formatDate(document.ngay_het_hieu_luc) : 'Chưa có'}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-semibold text-gray-600">Loại văn bản</label>
                  <p className="text-gray-900 mt-1">{document.loai_van_ban}</p>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-600">Cơ quan ban hành</label>
                  <p className="text-gray-900 mt-1">{document.co_quan_ban_hanh}</p>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-600">Danh mục pháp luật</label>
                  <p className="text-gray-900 mt-1">{document.categories?.name}</p>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-600">Tình trạng hiệu lực</label>
                  <div className={`mt-1 inline-block px-3 py-1 rounded border text-sm font-medium ${getStatusColor(document.tinh_trang_hieu_luc)}`}>
                    {document.tinh_trang_hieu_luc}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="noi-dung" className="mb-8">
          <TabsList className="grid w-full grid-cols-4 bg-gray-100">
            <TabsTrigger value="noi-dung">Nội dung</TabsTrigger>
            <TabsTrigger value="trang-thai">Tình trạng</TabsTrigger>
            <TabsTrigger value="ghi-chu">Ghi chú ({notes.length})</TabsTrigger>
            <TabsTrigger value="tham-chieu">Tham chiếu</TabsTrigger>
          </TabsList>

          <TabsContent value="noi-dung" className="mt-4">
            <Card>
              <CardContent className="pt-6">
                {document.file_url ? (
                  <div className="space-y-4">
                    <div className="rounded-lg bg-gray-50 p-6 text-center border-2 border-dashed border-gray-300">
                      <FileText className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                      <p className="text-sm text-gray-600 mb-4">Tệp: {document.file_name}</p>
                      <a href={document.file_url} target="_blank" rel="noopener noreferrer">
                        <Button>
                          <Eye className="h-4 w-4 mr-2" />
                          Xem tệp
                        </Button>
                      </a>
                    </div>
                    {document.content && (
                      <div className="prose prose-sm max-w-none">
                        <div className="bg-white p-4 rounded border whitespace-pre-wrap text-gray-700 leading-relaxed">
                          {document.content}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-white p-4 rounded border whitespace-pre-wrap text-gray-700 leading-relaxed">
                    {document.content || 'Không có nội dung'}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="trang-thai" className="mt-4">
            <Card>
              <CardContent className="pt-6">
                <div className={`border-l-4 p-4 rounded ${getStatusColor(document.tinh_trang_hieu_luc)}`}>
                  <h3 className="font-semibold mb-2">Tình trạng hiệu lực</h3>
                  <p className="mb-3">{document.tinh_trang_hieu_luc}</p>
                  <div className="space-y-2 text-sm">
                    <p><strong>Ngày hiệu lực:</strong> {formatDate(document.ngay_hieu_luc)}</p>
                    {document.ngay_het_hieu_luc && (
                      <p><strong>Ngày hết hiệu lực:</strong> {formatDate(document.ngay_het_hieu_luc)}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="ghi-chu" className="mt-4">
            <Card>
              <CardContent className="pt-6">
                {user ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <textarea
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        placeholder="Thêm ghi chú..."
                        className="w-full rounded-lg border border-gray-300 p-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        rows={3}
                      />
                      <Button onClick={addNote} disabled={!newNote.trim()} className="w-full">
                        <MessageCircle className="h-4 w-4 mr-2" />
                        Thêm ghi chú
                      </Button>
                    </div>

                    <div className="space-y-3 border-t pt-4">
                      {notes.length > 0 ? (
                        notes.map((note) => (
                          <div key={note.id} className="rounded-lg border border-gray-200 p-3 bg-gray-50">
                            <p className="text-sm text-gray-700">{note.content}</p>
                            <p className="text-xs text-gray-500 mt-2">{formatDate(note.created_at)}</p>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500 text-center py-4">Chưa có ghi chú</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-600 mb-4">Đăng nhập để thêm ghi chú</p>
                    <Link href="/auth/login">
                      <Button>Đăng nhập</Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tham-chieu" className="mt-4">
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-gray-600">Không có tham chiếu khác</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
