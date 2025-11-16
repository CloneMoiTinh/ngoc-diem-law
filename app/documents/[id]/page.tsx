'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/navbar';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Heart, Download, Share2, FileText, Calendar, Building2, File, Folder, BookmarkIcon, MessageCircle } from 'lucide-react';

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
  file_public_id?: string | null;
  created_at: string;
  document_tabs?: DocumentTab[];
  categories?: {
    name: string;
  };
}

interface DocumentTab {
  id: string;
  document_id: string;
  tab_key: string;
  title: string;
  content: string | null;
  sort_order: number | null;
}

interface Note {
  id: string;
  content: string;
  page_number: number;
  created_at: string;
}

interface RelatedDoc {
  id: string;
  title: string;
  tinh_trang_hieu_luc: string;
}

const getFileExtension = (fileName?: string | null) => {
  if (!fileName) return '';
  const sanitizedName = fileName.split('?')[0] || '';
  const parts = sanitizedName.split('.');
  return parts.length > 1 ? (parts.pop()?.toLowerCase() || '') : '';
};

const imageExtensions = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'];
const googleViewerExtensions = ['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx'];
const textExtensions = ['txt', 'text', 'md', 'csv', 'json'];

export default function DocumentDetailPage() {
  const params = useParams();
  const docId = params.id as string;
  const [document, setDocument] = useState<Document | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [relatedDocs, setRelatedDocs] = useState<RelatedDoc[]>([]);
  const [documentTabs, setDocumentTabs] = useState<DocumentTab[]>([]);
  const [newNote, setNewNote] = useState('');
  const [user, setUser] = useState<any>(null);
  const [textPreview, setTextPreview] = useState('');
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');

  useEffect(() => {
    const fetchUserAndData = async () => {
      const supabase = createClient();
      
      // Get current user
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      setUser(currentUser);

      // Fetch document
      const { data: doc } = await supabase
        .from('documents')
        .select('*, categories(name)')
        .eq('id', docId)
        .single();

      setDocument(doc);

      const { data: tabs } = await supabase
        .from('document_tabs')
        .select('*')
        .eq('document_id', docId)
        .order('sort_order', { ascending: true });

      setDocumentTabs(tabs || []);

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

  useEffect(() => {
    if (!document?.file_url) return;

    const extension = getFileExtension(document.file_name || document.file_url);

    if (textExtensions.includes(extension)) {
      const controller = new AbortController();
      setIsPreviewLoading(true);
      setPreviewError('');
      fetch(document.file_url, { signal: controller.signal })
        .then((response) => {
          if (!response.ok) {
            throw new Error('Failed to fetch file');
          }
          return response.text();
        })
        .then((content) => setTextPreview(content))
        .catch((error) => {
          if (error.name === 'AbortError') return;
          setPreviewError('Không thể hiển thị nội dung tệp.');
        })
        .finally(() => setIsPreviewLoading(false));

      return () => controller.abort();
    }

    setTextPreview('');
    setPreviewError('');
    setIsPreviewLoading(false);
  }, [document?.file_url, document?.file_name]);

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
        return 'bg-green-100 text-green-800';
      case 'Hết hiệu lực':
        return 'bg-red-100 text-red-800';
      case 'Sắp hết hiệu lực':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const renderMetadataContent = () => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {document?.so_hieu && (
        <div>
          <p className="text-sm font-semibold text-gray-600">Số hiệu</p>
          <p className="text-gray-900">{document.so_hieu}</p>
        </div>
      )}

      {document?.loai_van_ban && (
        <div>
          <p className="text-sm font-semibold text-gray-600">Loại văn bản</p>
          <p className="text-gray-900">{document.loai_van_ban}</p>
        </div>
      )}

      {document?.ngay_ban_hanh && (
        <div>
          <p className="text-sm font-semibold text-gray-600">Ngày ban hành</p>
          <p className="text-gray-900">{new Date(document.ngay_ban_hanh).toLocaleDateString('vi-VN')}</p>
        </div>
      )}

      {document?.ngay_hieu_luc && (
        <div>
          <p className="text-sm font-semibold text-gray-600">Ngày hiệu lực</p>
          <p className="text-gray-900">{new Date(document.ngay_hieu_luc).toLocaleDateString('vi-VN')}</p>
        </div>
      )}

      {document?.ngay_het_hieu_luc && (
        <div>
          <p className="text-sm font-semibold text-gray-600">Ngày hết hiệu lực</p>
          <p className="text-gray-900">{new Date(document.ngay_het_hieu_luc).toLocaleDateString('vi-VN')}</p>
        </div>
      )}

      {document?.co_quan_ban_hanh && (
        <div>
          <p className="text-sm font-semibold text-gray-600">Cơ quan ban hành</p>
          <p className="text-gray-900">{document.co_quan_ban_hanh}</p>
        </div>
      )}
    </div>
  );

  const renderRelatedDocuments = () => (
    <div className="space-y-2">
      {relatedDocs.map((doc) => (
        <Link
          key={doc.id}
          href={`/documents/${doc.id}`}
          className="flex items-center gap-3 rounded-lg p-3 hover:bg-gray-100 transition-colors"
        >
          <FileText className="h-4 w-4 text-gray-400 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{doc.title}</p>
            <span className={`text-xs ${getStatusColor(doc.tinh_trang_hieu_luc)}`}>
              {doc.tinh_trang_hieu_luc}
            </span>
          </div>
        </Link>
      ))}
    </div>
  );

  const renderTabContent = (tab: DocumentTab) => {
    if (!document) return null;

    switch (tab.tab_key) {
      case 'thuoc-tinh':
        return renderMetadataContent();
      case 'vb-lien-quan':
        return relatedDocs.length > 0 ? (
          renderRelatedDocuments()
        ) : (
          <p className="text-sm text-gray-500">Chưa có văn bản liên quan.</p>
        );
      case 'tai-van-ban':
        return (
          <div className="space-y-4">
            <div className="rounded-lg bg-gray-50 p-4 text-sm text-gray-700">
              <p className="font-semibold mb-2">Tệp đính kèm</p>
              {document.file_url ? (
                <div className="flex items-center gap-3">
                  <File className="h-4 w-4 text-gray-500" />
                  <div className="flex flex-col sm:flex-row sm:items-center sm:gap-4">
                    <span className="truncate max-w-xs sm:max-w-md">{document.file_name || 'Không có tên tệp'}</span>
                    <a href={document.file_url} target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" size="sm">
                        <Download className="h-4 w-4 mr-2" />
                        Mở tệp
                      </Button>
                    </a>
                  </div>
                </div>
              ) : (
                <p>Chưa có tệp đính kèm.</p>
              )}
            </div>

            {document.file_url && (
              <div className="rounded-lg border border-gray-200 bg-white p-4">
                <FilePreview
                  doc={document}
                  textPreview={textPreview}
                  isPreviewLoading={isPreviewLoading}
                  previewError={previewError}
                />
              </div>
            )}
          </div>
        );
      case 'toan-van':
        return (
          <div className="space-y-4">
            {(tab.content || document.content) && (
              <div className="prose prose-sm max-w-none">
                <p className="whitespace-pre-wrap text-gray-700">{tab.content || document.content}</p>
              </div>
            )}
            {document.file_url && (
              <div className="rounded-lg border border-gray-200 bg-white p-4">
                <FilePreview
                  doc={document}
                  textPreview={textPreview}
                  isPreviewLoading={isPreviewLoading}
                  previewError={previewError}
                />
              </div>
            )}
          </div>
        );
      default:
        return (
          <div className="prose prose-sm max-w-none">
            <p className="whitespace-pre-wrap text-gray-700">
              {tab.content || 'Chưa có nội dung cho thẻ này.'}
            </p>
          </div>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-4xl px-4 py-8 text-center">
          <p className="text-gray-600">Đang tải...</p>
        </div>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-4xl px-4 py-8 text-center">
          <p className="text-gray-600">Không tìm thấy văn bản</p>
          <Link href="/documents">
            <Button className="mt-4">Quay lại tìm kiếm</Button>
          </Link>
        </div>
      </div>
    );
  }

  const baseTabs: DocumentTab[] = documentTabs.length > 0
    ? documentTabs
    : [{
      id: 'default-toan-van',
      document_id: docId,
      tab_key: 'toan-van',
      title: 'Toàn văn',
      content: document.content || 'Không có nội dung',
      sort_order: 0,
    }];

  const hasAttributesTab = baseTabs.some((tab) => tab.tab_key === 'thuoc-tinh');
  const hasFileTab = baseTabs.some((tab) => tab.tab_key === 'tai-van-ban');
  const hasRelatedTab = baseTabs.some((tab) => tab.tab_key === 'vb-lien-quan');

  const generatedTabs: DocumentTab[] = [];

  if (!hasAttributesTab) {
    generatedTabs.push({
      id: 'generated-attributes',
      document_id: docId,
      tab_key: 'thuoc-tinh',
      title: 'Thuộc tính',
      content: null,
      sort_order: 98,
    });
  }

  if (document.file_url && !hasFileTab) {
    generatedTabs.push({
      id: 'generated-file',
      document_id: docId,
      tab_key: 'tai-van-ban',
      title: 'Tải văn bản',
      content: null,
      sort_order: 99,
    });
  }

  if (relatedDocs.length > 0 && !hasRelatedTab) {
    generatedTabs.push({
      id: 'generated-related',
      document_id: docId,
      tab_key: 'vb-lien-quan',
      title: 'VB liên quan',
      content: null,
      sort_order: 100,
    });
  }

  const tabsToRender = [...baseTabs, ...generatedTabs].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const initialTab = tabsToRender[0]?.tab_key || 'notes';

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="mx-auto max-w-8xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex-1">
              <div className="mb-3 flex flex-wrap gap-2">
                <span className="inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-600">
                  {document.categories?.name || 'Không xác định'}
                </span>
                <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${getStatusColor(document.tinh_trang_hieu_luc)}`}>
                  {document.tinh_trang_hieu_luc}
                </span>
              </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{document.title}</h1>
              <p className="text-gray-600">{document.description}</p>
            </div>
            
            {/* Action Buttons */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant={isBookmarked ? 'default' : 'outline'}
                size="sm"
                onClick={toggleBookmark}
                disabled={!user}
              >
                <BookmarkIcon className="h-4 w-4 mr-2" />
                {isBookmarked ? 'Đã lưu' : 'Lưu'}
              </Button>
              
              {/* {document.file_url && (
                <a href={document.file_url} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Tải xuống
                  </Button>
                </a>
              )} */}
            </div>
          </div>
        </div>


        <Tabs defaultValue={initialTab} className="mb-8">
          <TabsList className="flex w-full flex-wrap gap-2">
            {tabsToRender.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.tab_key}>
                {tab.title}
              </TabsTrigger>
            ))}
            <TabsTrigger value="notes">Ghi chú ({notes.length})</TabsTrigger>
          </TabsList>

          {tabsToRender.map((tab) => (
            <TabsContent key={tab.id} value={tab.tab_key} className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>{tab.title}</CardTitle>
                  {tab.tab_key === 'toan-van' && document.description && (
                    <CardDescription>{document.description}</CardDescription>
                  )}
                </CardHeader>
                <CardContent className="pt-4">
                  {renderTabContent(tab)}
                </CardContent>
              </Card>
            </TabsContent>
          ))}

          {/* Notes Tab */}
          <TabsContent value="notes" className="mt-4">
            <Card>
              <CardContent className="pt-6">
                {user ? (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <textarea
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        placeholder="Thêm ghi chú..."
                        className="flex-1 rounded-lg border border-gray-300 p-2 text-sm focus:border-blue-500 focus:ring-blue-500"
                        rows={3}
                      />
                    </div>
                    <Button onClick={addNote} disabled={!newNote.trim()}>
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Thêm ghi chú
                    </Button>

                    <div className="space-y-3 mt-6 border-t pt-4">
                      {notes.length > 0 ? (
                        notes.map((note) => (
                          <div key={note.id} className="rounded-lg border border-gray-200 p-3">
                            <p className="text-sm text-gray-700">{note.content}</p>
                            <div className="flex justify-between items-center mt-2">
                              <p className="text-xs text-gray-500">
                                {new Date(note.created_at).toLocaleDateString('vi-VN')}
                              </p>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => deleteNote(note.id)}
                                className="text-red-600 hover:text-red-700"
                              >
                                Xóa
                              </Button>
                            </div>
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
        </Tabs>


        {/* Related Documents */}
        {!hasRelatedTab && relatedDocs.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Văn bản liên quan</CardTitle>
            </CardHeader>
            <CardContent>
              {renderRelatedDocuments()}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}


interface FilePreviewProps {
  doc: Document;
  textPreview: string;
  isPreviewLoading: boolean;
  previewError: string;
}

function FilePreview({ doc, textPreview, isPreviewLoading, previewError }: FilePreviewProps) {
  const extension = getFileExtension(doc.file_name || doc.file_url);
  const fileUrl = doc.file_url;
  const isImageType = imageExtensions.includes(extension);
  const isPdf = extension === 'pdf';
  const isTextType = textExtensions.includes(extension);
  const canUseGoogleViewer = googleViewerExtensions.includes(extension);
  const googleViewerUrl = `https://docs.google.com/gview?url=${encodeURIComponent(fileUrl)}&embedded=true`;

  if (isImageType) {
    return (
      <div className="flex justify-center">
        <img src={fileUrl} alt={doc.file_name || 'Tài liệu'} className="max-h-[600px] rounded-lg shadow" />
      </div>
    );
  }

  if (isPdf) {
    return (
      <iframe
        src={fileUrl}
        className="h-[800px] w-full rounded-lg border"
        title={doc.file_name || 'PDF preview'}
      />
    );
  }

  if (isTextType) {
    return (
      <div className="h-96 overflow-auto rounded-lg bg-slate-50 p-4 font-mono text-sm text-gray-800">
        {isPreviewLoading && <p className="text-gray-500">Đang tải nội dung tệp...</p>}
        {!isPreviewLoading && previewError && <p className="text-red-600">{previewError}</p>}
        {!isPreviewLoading && !previewError && textPreview && (
          <pre className="whitespace-pre-wrap">{textPreview}</pre>
        )}
        {!isPreviewLoading && !previewError && !textPreview && (
          <p className="text-gray-500">Không có nội dung để hiển thị.</p>
        )}
      </div>
    );
  }

  if (canUseGoogleViewer) {
    return (
      <iframe
        src={googleViewerUrl}
        className="h-[800px] w-full rounded-lg border"
        title={doc.file_name || 'File preview'}
      />
    );
  }

  return <p className="text-sm text-gray-600">Không thể xem trước loại tệp này. Bạn có thể tải tệp để xem chi tiết.</p>;
}
