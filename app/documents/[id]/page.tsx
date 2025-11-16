'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/navbar';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Heart, Download, Share2, FileText, Calendar, Building2, File, Folder, BookmarkIcon, MessageCircle, LinkIcon, ArrowRight } from 'lucide-react';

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
  file_size?: number;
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
  so_hieu: string;
  ngay_ban_hanh: string;
  tinh_trang_hieu_luc: string;
}

interface RelatedDocWithType {
  id: string;
  document_id: string;
  related_document_id: string;
  relationship_type: string;
  description: string | null;
  documents_related?: RelatedDoc;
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
  const [relatedDocs, setRelatedDocs] = useState<RelatedDocWithType[]>([]);
  const [documentTabs, setDocumentTabs] = useState<DocumentTab[]>([]);
  const [newNote, setNewNote] = useState('');
  const [user, setUser] = useState<any>(null);
  const [textPreview, setTextPreview] = useState('');
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');

  useEffect(() => {
    const fetchUserAndData = async () => {
      const supabase = createClient();
      
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      setUser(currentUser);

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
        const { data: bookmark } = await supabase
          .from('bookmarks')
          .select('id')
          .eq('document_id', docId)
          .eq('user_id', currentUser.id)
          .single();
        
        setIsBookmarked(!!bookmark);

        const { data: userNotes } = await supabase
          .from('notes')
          .select('*')
          .eq('document_id', docId)
          .eq('user_id', currentUser.id)
          .order('created_at', { ascending: false });
        
        setNotes(userNotes || []);
      }

      if (doc) {
        const { data: related } = await supabase
          .from('related_documents')
          .select(`
            *,
            documents_related:related_document_id(id, title, so_hieu, ngay_ban_hanh, tinh_trang_hieu_luc)
          `)
          .eq('document_id', docId)
          .order('display_order', { ascending: true });
        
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

  const renderRelatedDocuments = () => {
    const grouped = relatedDocs.reduce((acc, rel) => {
      if (!acc[rel.relationship_type]) {
        acc[rel.relationship_type] = [];
      }
      acc[rel.relationship_type].push(rel);
      return acc;
    }, {} as Record<string, RelatedDocWithType[]>);

    return (
      <div className="space-y-6">
        {Object.entries(grouped).map(([type, docs]) => (
          <div key={type}>
            <h3 className="text-sm font-semibold text-gray-700 mb-3 pb-2 border-b">{type}</h3>
            <div className="space-y-2">
              {docs.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/documents/${rel.related_document_id}`}
                  className="flex items-center gap-3 rounded-lg p-3 hover:bg-gray-100 transition-colors group"
                >
                  <FileText className="h-4 w-4 text-gray-400 flex-shrink-0 group-hover:text-gray-600" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{rel.documents_related?.title}</p>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {rel.documents_related?.so_hieu && (
                        <span className="text-xs text-gray-500">{rel.documents_related.so_hieu}</span>
                      )}
                      {rel.documents_related?.ngay_ban_hanh && (
                        <span className="text-xs text-gray-500">
                          {new Date(rel.documents_related.ngay_ban_hanh).toLocaleDateString('vi-VN')}
                        </span>
                      )}
                    </div>
                  </div>
                  {rel.documents_related?.tinh_trang_hieu_luc && (
                    <span className={`text-xs px-2 py-1 rounded whitespace-nowrap ${getStatusColor(rel.documents_related.tinh_trang_hieu_luc)}`}>
                      {rel.documents_related.tinh_trang_hieu_luc}
                    </span>
                  )}
                  <ArrowRight className="h-4 w-4 text-gray-300 group-hover:text-gray-400" />
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderDocumentMap = () => {
    if (relatedDocs.length === 0) {
      return <p className="text-sm text-gray-500 py-4">Chưa có tài liệu liên quan để tạo lược đồ.</p>;
    }

    const timeline = [
      {
        label: 'Văn bản trước',
        docs: relatedDocs.filter(r => r.relationship_type === 'VB trước'),
        icon: '←',
      },
      {
        label: 'Văn bản hiện tại',
        docs: [{ id: docId, documents_related: { title: document?.title || '', so_hieu: document?.so_hieu || '' } }],
        icon: '●',
      },
      {
        label: 'Văn bản sau',
        docs: relatedDocs.filter(r => r.relationship_type === 'VB sau'),
        icon: '→',
      },
    ];

    return (
      <div className="space-y-6">
        {timeline.map((section) => (
          section.docs.length > 0 && (
            <div key={section.label}>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-lg font-semibold text-gray-700">{section.icon}</span>
                <h3 className="font-semibold text-gray-700">{section.label}</h3>
              </div>
              <div className="space-y-2 ml-6 border-l-2 border-blue-300 pl-4">
                {section.docs.map((doc) => (
                  <div key={doc.id} className="flex items-start gap-2">
                    <span className="text-blue-400 mt-1">▪</span>
                    <Link href={`/documents/${doc.related_document_id || doc.id}`} className="flex-1">
                      <p className="text-sm font-medium text-blue-600 hover:underline truncate">
                        {doc.documents_related?.title}
                      </p>
                      {doc.documents_related?.so_hieu && (
                        <p className="text-xs text-gray-500">{doc.documents_related.so_hieu}</p>
                      )}
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )
        ))}
      </div>
    );
  };

  const renderTabContent = (tab: DocumentTab) => {
    if (!document) return null;

    switch (tab.tab_key) {
      case 'tom-tat':
        return (
          <div className="prose prose-sm max-w-none">
            <p className="whitespace-pre-wrap text-gray-700">{document.description || 'Không có tóm tắt'}</p>
          </div>
        );
      case 'noi-dung':
        return (
          <div className="prose prose-sm max-w-none">
            <div 
              dangerouslySetInnerHTML={{ 
                __html: tab.content || document.content || '<p className="text-gray-500">Không có nội dung</p>'
              }}
              className="text-gray-700 [&_table]:border-collapse [&_table]:w-full [&_th]:border [&_th]:border-gray-300 [&_th]:bg-gray-100 [&_th]:p-2 [&_td]:border [&_td]:border-gray-300 [&_td]:p-2 [&_img]:max-w-full [&_img]:h-auto [&_a]:text-blue-600 [&_a]:underline"
            />
          </div>
        );
      case 'vb-goc':
        return document.file_url ? (
          <FilePreview
            doc={document}
            textPreview={textPreview}
            isPreviewLoading={isPreviewLoading}
            previewError={previewError}
          />
        ) : (
          <p className="text-sm text-gray-500">Chưa có tệp đính kèm.</p>
        );
      case 'tieng-anh':
        return (
          <div className="prose prose-sm max-w-none">
            <p className="whitespace-pre-wrap text-gray-700">{tab.content || 'Chưa có bản dịch tiếng Anh'}</p>
          </div>
        );
      case 'hieu-luc':
        return renderMetadataContent();
      case 'vb-lien-quan':
        return relatedDocs.length > 0 ? (
          renderRelatedDocuments()
        ) : (
          <p className="text-sm text-gray-500">Chưa có văn bản liên quan.</p>
        );
      case 'luoc-do':
        return renderDocumentMap();
      case 'noi-dung-hop-nhat':
        return (
          <div className="prose prose-sm max-w-none">
            <div 
              dangerouslySetInnerHTML={{ 
                __html: tab.content || '<p className="text-gray-500">Chưa có nội dung hợp nhất</p>'
              }}
              className="text-gray-700 [&_table]:border-collapse [&_table]:w-full [&_th]:border [&_th]:border-gray-300 [&_th]:bg-gray-100 [&_th]:p-2 [&_td]:border [&_td]:border-gray-300 [&_td]:p-2 [&_img]:max-w-full [&_img]:h-auto [&_a]:text-blue-600 [&_a]:underline"
            />
          </div>
        );
      default:
        return (
          <div className="prose prose-sm max-w-none">
            <div 
              dangerouslySetInnerHTML={{ 
                __html: tab.content || '<p className="text-gray-500">Chưa có nội dung cho thẻ này</p>'
              }}
              className="text-gray-700 [&_table]:border-collapse [&_table]:w-full [&_th]:border [&_th]:border-gray-300 [&_th]:bg-gray-100 [&_th]:p-2 [&_td]:border [&_td]:border-gray-300 [&_td]:p-2 [&_img]:max-w-full [&_img]:h-auto [&_a]:text-blue-600 [&_a]:underline"
            />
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

  const defaultTabs: DocumentTab[] = [
    { id: 'tom-tat', document_id: docId, tab_key: 'tom-tat', title: 'Tóm tắt', content: null, sort_order: 1 },
    { id: 'noi-dung', document_id: docId, tab_key: 'noi-dung', title: 'Nội dung', content: null, sort_order: 2 },
    { id: 'vb-goc', document_id: docId, tab_key: 'vb-goc', title: 'VB góc', content: null, sort_order: 3 },
    { id: 'tieng-anh', document_id: docId, tab_key: 'tieng-anh', title: 'Tiếng Anh', content: null, sort_order: 4 },
    { id: 'hieu-luc', document_id: docId, tab_key: 'hieu-luc', title: 'Hiệu lực', content: null, sort_order: 5 },
    { id: 'vb-lien-quan', document_id: docId, tab_key: 'vb-lien-quan', title: 'VB liên quan', content: null, sort_order: 6 },
    { id: 'luoc-do', document_id: docId, tab_key: 'luoc-do', title: 'Lược đồ', content: null, sort_order: 7 },
    { id: 'noi-dung-hop-nhat', document_id: docId, tab_key: 'noi-dung-hop-nhat', title: 'Nội dung hợp nhất', content: null, sort_order: 8 },
  ];

  const tabsToRender = documentTabs.length > 0 ? documentTabs : defaultTabs;
  const initialTab = tabsToRender[0]?.tab_key || 'tom-tat';

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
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
              
              {document.file_url && (
                <a href={document.file_url} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Tải về
                  </Button>
                </a>
              )}
            </div>
          </div>
        </div>

        <Tabs defaultValue={initialTab} className="mb-8">
          <TabsList className="flex w-full flex-wrap gap-1 overflow-x-auto pb-2">
            {tabsToRender.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.tab_key} className="whitespace-nowrap">
                {tab.title}
              </TabsTrigger>
            ))}
            <TabsTrigger value="notes" className="whitespace-nowrap">
              Ghi chú ({notes.length})
            </TabsTrigger>
            <TabsTrigger value="tai-ve" className="whitespace-nowrap">
              Tải về
            </TabsTrigger>
          </TabsList>

          {tabsToRender.map((tab) => (
            <TabsContent key={tab.id} value={tab.tab_key} className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>{tab.title}</CardTitle>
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

          {/* Download Tab */}
          <TabsContent value="tai-ve" className="mt-4">
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  {document.file_url ? (
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border">
                      <div className="flex items-center gap-3">
                        <File className="h-6 w-6 text-gray-400" />
                        <div>
                          <p className="font-medium text-sm">{document.file_name || 'Tài liệu'}</p>
                          <p className="text-xs text-gray-500">
                            {document.file_size ? `${(document.file_size / 1024 / 1024).toFixed(2)} MB` : 'Kích thước không xác định'}
                          </p>
                        </div>
                      </div>
                      <a href={document.file_url} download target="_blank" rel="noopener noreferrer">
                        <Button size="sm">
                          <Download className="h-4 w-4 mr-2" />
                          Tải xuống
                        </Button>
                      </a>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 py-8 text-center">Chưa có tệp đính kèm để tải xuống</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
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
        <img src={fileUrl || "/placeholder.svg"} alt={doc.file_name || 'Tài liệu'} className="max-h-[600px] rounded-lg shadow" />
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
