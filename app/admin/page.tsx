import { redirect } from 'next/navigation';
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";
import { BarChart3, FileText, Users, Plus } from 'lucide-react';
import DocumentManagement from "@/components/admin/document-management";
import CategoryManagement from "@/components/admin/category-management";
import RelatedDocumentsManagement from "@/components/admin/related-documents-management";

export default async function AdminPage() {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) {
    redirect("/auth/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .single();
  console.log(profile.role);
  if (profile?.role !== "admin") {
    redirect("/dashboard");
  }

  // Get stats
  const [docs, cats, users] = await Promise.all([
    supabase.from("documents").select("*", { count: "exact", head: true }),
    supabase.from("categories").select("*", { count: "exact", head: true }),
    supabase.from("profiles").select("*", { count: "exact", head: true }),
  ]);

  return (
    <main className="flex-1 w-full flex flex-col gap-6 p-6 md:p-10">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold">Bảng điều khiển quản trị</h1>
          <p className="text-muted-foreground mt-2">Quản lý tài liệu pháp luật và hệ thống</p>
        </div>
        <Link href="/dashboard">
          <Button variant="outline">Quay lại Dashboard</Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tổng tài liệu</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{docs.count || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Legal documents</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Danh mục</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{cats.count || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Categories</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Người dùng</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{users.count || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Total users</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="documents" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="documents" className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Tài liệu
          </TabsTrigger>
          <TabsTrigger value="categories" className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            Danh mục
          </TabsTrigger>
          <TabsTrigger value="related-docs" className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            VB Liên quan
          </TabsTrigger>
        </TabsList>

        <TabsContent value="documents" className="space-y-4">
          <DocumentManagement />
        </TabsContent>

        <TabsContent value="categories" className="space-y-4">
          <CategoryManagement />
        </TabsContent>

        <TabsContent value="related-docs" className="space-y-4">
          <RelatedDocumentsManagement />
        </TabsContent>
      </Tabs>
    </main>
  );
}
