import Link from "next/link";
import { Search, BookMarked, Scale, FileText } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function HomePage() {
  const categories = [
    { id: 1, name: "Luật Dân Sự", count: 245, icon: "📋" },
    { id: 2, name: "Luật Hình Sự", count: 187, icon: "⚖️" },
    { id: 3, name: "Luật Lao Động", count: 156, icon: "👨‍💼" },
    { id: 4, name: "Luật Giao Dịch", count: 203, icon: "📄" },
    { id: 5, name: "Luật Đất Đai", count: 134, icon: "🏘️" },
    { id: 6, name: "Luật Kinh Tế", count: 198, icon: "💼" },
  ];

  const featuredDocs = [
    {
      id: 1,
      title: "Bộ Luật Dân Sự 2015 (sửa đổi 2024)",
      description: "Quy định về quyền dân sự, nghĩa vụ và các quyền lợi cơ bản",
      category: "Luật Dân Sự",
      date: "15/11/2024",
    },
    {
      id: 2,
      title: "Nghị Định 293/2025/NĐ-CP về Tuyển Dụng",
      description: "Hướng dẫn quy trình tuyển dụng công chức và viên chức năm 2025",
      category: "Luật Lao Động",
      date: "14/11/2024",
    },
    {
      id: 3,
      title: "Luật Bảo Vệ Môi Trường 2020",
      description: "Quy định bảo vệ, quản lý và phát triển bền vững tài nguyên môi trường",
      category: "Luật Môi Trường",
      date: "13/11/2024",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg">
              <Scale className="h-6 w-6 text-blue-600" />
              <span className="text-blue-600">Ngọc Diêm Law</span>
            </Link>
            <div className="flex items-center gap-2">
              <Link href="/auth/login">
                <Button variant="outline">Đăng nhập</Button>
              </Link>
              <Link href="/auth/sign-up">
                <Button>Đăng ký</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="border-b bg-gradient-to-r from-blue-50 to-indigo-50 py-12 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="space-y-6 text-center">
            <h1 className="text-3xl font-bold text-gray-900 md:text-5xl">
              Thư Viện Pháp Luật Ngọc Diêm
            </h1>
            <p className="mx-auto max-w-2xl text-lg text-gray-600">
              Truy cập hơn 2000+ văn bản pháp luật Việt Nam, được cập nhật hàng ngày. Tìm kiếm, tra cứu và tư vấn pháp lý miễn phí.
            </p>
            <div className="mx-auto max-w-2xl">
              <div className="flex gap-2">
                <Input
                  placeholder="Tìm kiếm luật, nghị định, thông tư..."
                  className="h-12 text-base"
                />
                <Button className="h-12 px-8">
                  <Search className="mr-2 h-4 w-4" />
                  Tìm kiếm
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Stats */}
      <section className="border-b py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border bg-white p-6 text-center">
              <p className="text-3xl font-bold text-blue-600">2,000+</p>
              <p className="text-sm text-gray-600">Văn bản pháp luật</p>
            </div>
            <div className="rounded-lg border bg-white p-6 text-center">
              <p className="text-3xl font-bold text-blue-600">15,000+</p>
              <p className="text-sm text-gray-600">Lượt tra cứu hàng ngày</p>
            </div>
            <div className="rounded-lg border bg-white p-6 text-center">
              <p className="text-3xl font-bold text-blue-600">24/7</p>
              <p className="text-sm text-gray-600">Hỗ trợ trực tuyến</p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="border-b py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-8 text-2xl font-bold text-gray-900">Danh mục pháp luật</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {categories.map((cat) => (
              <Link key={cat.id} href={`/documents?category=${cat.name}`}>
                <Card className="cursor-pointer transition-all hover:shadow-lg hover:border-blue-400">
                  <CardContent className="p-4 text-center">
                    <div className="mb-2 text-3xl">{cat.icon}</div>
                    <h3 className="font-semibold text-sm text-gray-900">{cat.name}</h3>
                    <p className="text-xs text-gray-500">{cat.count} văn bản</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Documents */}
      <section className="border-b py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-8 text-2xl font-bold text-gray-900">Văn bản mới nhất</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredDocs.map((doc) => (
              <Link key={doc.id} href={`/documents/${doc.id}`}>
                <Card className="h-full cursor-pointer transition-all hover:shadow-lg hover:border-blue-400">
                  <CardHeader>
                    <div className="mb-2 inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-600">
                      {doc.category}
                    </div>
                    <CardTitle className="line-clamp-2 text-lg">{doc.title}</CardTitle>
                    <CardDescription className="line-clamp-2">{doc.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-gray-500">Cập nhật: {doc.date}</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link href="/documents">
              <Button variant="outline" size="lg">
                Xem tất cả văn bản
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-b py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-8 text-2xl font-bold text-gray-900">Tính năng</h2>
          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardContent className="p-6">
                <FileText className="mb-3 h-8 w-8 text-blue-600" />
                <h3 className="mb-2 font-semibold">Tra cứu toàn diện</h3>
                <p className="text-sm text-gray-600">Tìm kiếm nhanh chóng trong hơn 2000+ văn bản pháp luật</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <BookMarked className="mb-3 h-8 w-8 text-blue-600" />
                <h3 className="mb-2 font-semibold">Lưu yêu thích</h3>
                <p className="text-sm text-gray-600">Đánh dấu và lưu trữ các văn bản quan trọng</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <Search className="mb-3 h-8 w-8 text-blue-600" />
                <h3 className="mb-2 font-semibold">Tư vấn AI</h3>
                <p className="text-sm text-gray-600">Nhận tư vấn pháp lý tức thì từ AI</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-blue-600 py-12">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="mb-4 text-3xl font-bold text-white">
            Bắt đầu tra cứu pháp luật ngay
          </h2>
          <p className="mb-6 text-blue-100">
            Đăng ký miễn phí để lưu trữ yêu thích và nhận tư vấn pháp lý
          </p>
          <Link href="/auth/sign-up">
            <Button size="lg" variant="secondary">
              Đăng ký ngay
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-gray-900 py-8 text-gray-400">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            <div>
              <h3 className="mb-4 font-semibold text-white">Về chúng tôi</h3>
              <ul className="space-y-2 text-sm">
                <li><Link href="#" className="hover:text-white">Giới thiệu</Link></li>
                <li><Link href="#" className="hover:text-white">Liên hệ</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="mb-4 font-semibold text-white">Danh mục</h3>
              <ul className="space-y-2 text-sm">
                <li><Link href="#" className="hover:text-white">Luật Dân Sự</Link></li>
                <li><Link href="#" className="hover:text-white">Luật Hình Sự</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="mb-4 font-semibold text-white">Chính sách</h3>
              <ul className="space-y-2 text-sm">
                <li><Link href="#" className="hover:text-white">Điều khoản</Link></li>
                <li><Link href="#" className="hover:text-white">Bảo mật</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="mb-4 font-semibold text-white">Hỗ trợ</h3>
              <ul className="space-y-2 text-sm">
                <li><Link href="#" className="hover:text-white">FAQ</Link></li>
                <li><Link href="#" className="hover:text-white">Trợ giúp</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-gray-800 pt-8 text-center text-sm">
            <p>&copy; 2025 Ngọc Diêm Law. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
