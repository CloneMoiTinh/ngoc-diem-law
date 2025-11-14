import { redirect } from 'next/navigation';
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import { FileText, Bookmark, MessageSquare, BarChart3, LogOut } from 'lucide-react';

export default async function DashboardPage() {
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

  // Get user stats
  const [bookmarks, notes, consultations] = await Promise.all([
    supabase.from("bookmarks").select("*", { count: "exact", head: true }).eq("user_id", data.user.id),
    supabase.from("notes").select("*", { count: "exact", head: true }).eq("user_id", data.user.id),
    supabase.from("consultations").select("*", { count: "exact", head: true }).eq("user_id", data.user.id),
  ]);

  return (
    <main className="flex-1 w-full flex flex-col gap-6 p-6 md:p-10">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold text-foreground">Chào mừng bạn trở lại</h1>
          <p className="text-muted-foreground mt-2">
            {profile?.full_name || data.user.email}
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tài liệu đã lưu</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{bookmarks.count || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Bookmarks</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Ghi chú của tôi</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{notes.count || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Notes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tư vấn pháp lý</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{consultations.count || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Consultations</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Vai trò</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{profile?.role === "admin" ? "Quản trị viên" : "Người dùng"}</div>
            <p className="text-xs text-muted-foreground mt-1">{profile?.role}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              <CardTitle>Tài liệu</CardTitle>
            </div>
            <CardDescription>Duyệt thư viện pháp luật</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/documents">
              <Button className="w-full">Xem tài liệu</Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-amber-600" />
              <CardTitle>Tài liệu đã lưu</CardTitle>
            </div>
            <CardDescription>Các tài liệu yêu thích của tôi</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/bookmarks">
              <Button className="w-full" variant="outline">Xem bookmarks</Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-green-600" />
              <CardTitle>Tư vấn pháp lý</CardTitle>
            </div>
            <CardDescription>Hỏi các câu hỏi pháp luật</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/consultation">
              <Button className="w-full" variant="outline">Bắt đầu tư vấn</Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {profile?.role === "admin" && (
        <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950/20 dark:border-blue-900">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-blue-600" />
                <div>
                  <CardTitle>Bảng điều khiển quản trị</CardTitle>
                  <CardDescription>Quản lý tài liệu và người dùng</CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Link href="/admin">
              <Button className="w-full">Đi tới Admin Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
