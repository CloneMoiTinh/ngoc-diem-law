"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from 'next/navigation';
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, Filter, BookMarked } from 'lucide-react';
import Navbar from "@/components/navbar";
import { useRouter } from 'next/navigation';

interface Document {
  id: string;
  title: string;
  description: string;
  category_id: string;
  created_at: string;
  tinh_trang_hieu_luc: string;
  categories?: {
    name: string;
  };
}

interface Category {
  id: string;
  name: string;
}

function DocumentsPageContent() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    const categoryParam = searchParams.get("category");
    if (categoryParam) {
      setSelectedCategory(categoryParam);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchDocuments();
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    const supabase = createClient();
    const { data } = await supabase.from("categories").select("id, name");
    setCategories(data || []);
  };

  const fetchDocuments = async () => {
    setIsLoading(true);
    const supabase = createClient();

    let query = supabase
      .from("documents")
      .select("id, title, description, category_id, created_at, tinh_trang_hieu_luc, categories(name)")
      .order("created_at", { ascending: false });

    // Filter by category if selected
    if (selectedCategory) {
      const categoryId = categories.find((c) => c.name === selectedCategory)?.id;
      if (categoryId) {
        query = query.eq("category_id", categoryId);
      }
    }

    // Search by title or description
    if (searchQuery) {
      query = query.or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`);
    }

    const { data } = await query;
    setDocuments(data || []);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchDocuments();
  }, [searchQuery, selectedCategory, categories]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Còn hiệu lực":
        return "bg-green-100 text-green-800";
      case "Hết hiệu lực":
        return "bg-red-100 text-red-800";
      case "Sắp hết hiệu lực":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Search and Filter Section */}
        <div className="mb-8 space-y-4">
          <h1 className="text-3xl font-bold text-gray-900">Tìm kiếm văn bản pháp luật</h1>

          {/* Search Bar */}
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                placeholder="Tìm kiếm theo tiêu đề hoặc nội dung..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-11"
              />
            </div>
          </div>

          {/* Category Filter */}
          <div className="flex flex-wrap gap-2">
            <Button
              variant={selectedCategory === null ? "default" : "outline"}
              onClick={() => setSelectedCategory(null)}
            >
              Tất cả
            </Button>
            {categories.map((cat) => (
              <Button
                key={cat.id}
                variant={selectedCategory === cat.name ? "default" : "outline"}
                onClick={() => setSelectedCategory(cat.name)}
              >
                {cat.name}
              </Button>
            ))}
          </div>
        </div>

        {/* Results */}
        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-gray-600">Đang tải...</p>
          </div>
        ) : documents.length > 0 ? (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Tìm thấy {documents.length} kết quả</p>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {documents.map((doc) => (
                <Link key={doc.id} href={`/documents/${doc.id}`}>
                  <Card className="h-full cursor-pointer transition-all hover:shadow-lg hover:border-blue-400">
                    <CardHeader>
                      <div className="flex gap-2 mb-2">
                        <div className="inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-600">
                          {doc.categories?.name || "Không xác định"}
                        </div>
                        {doc.tinh_trang_hieu_luc && (
                          <div className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${getStatusColor(doc.tinh_trang_hieu_luc)}`}>
                            {doc.tinh_trang_hieu_luc}
                          </div>
                        )}
                      </div>
                      <CardTitle className="line-clamp-2 text-lg">{doc.title}</CardTitle>
                      <CardDescription className="line-clamp-3">{doc.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs text-gray-500">
                        Cập nhật: {new Date(doc.created_at).toLocaleDateString('vi-VN')}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-600">Không tìm thấy văn bản phù hợp</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function DocumentsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50">
          <Navbar />
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <p className="text-gray-600">Đang tải...</p>
          </div>
        </div>
      }
    >
      <DocumentsPageContent />
    </Suspense>
  );
}
