'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Trash2, Edit2, Plus } from 'lucide-react';

interface Category {
  id: string;
  name: string;
  description: string;
}

const fetcher = async () => {
  const supabase = createClient();
  const { data } = await supabase.from('categories').select('*').order('name');
  return data || [];
};

export default function CategoryManagement() {
  const { data: categories = [], mutate } = useSWR('categories', fetcher);
  const [showForm, setShowForm] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();

    try {
      if (editingCat?.id) {
        await supabase.from('categories').update(formData).eq('id', editingCat.id);
      } else {
        await supabase.from('categories').insert([formData]);
      }
      mutate();
      setShowForm(false);
      setEditingCat(null);
      setFormData({ name: '', description: '' });
    } catch (error) {
      alert('Lỗi khi lưu danh mục');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa danh mục này?')) return;
    const supabase = createClient();
    await supabase.from('categories').delete().eq('id', id);
    mutate();
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Quản lý danh mục</CardTitle>
              <CardDescription>Tổ chức tài liệu theo danh mục</CardDescription>
            </div>
            <Button
              onClick={() => {
                setEditingCat(null);
                setFormData({ name: '', description: '' });
                setShowForm(true);
              }}
              className="gap-2"
            >
              <Plus className="w-4 h-4" />
              Thêm danh mục
            </Button>
          </div>
        </CardHeader>
      </Card>

      {showForm && (
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Tên danh mục</label>
                <Input
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Vd: Luật Dân sự"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Mô tả</label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Mô tả danh mục"
                />
              </div>

              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Hủy
                </Button>
                <Button type="submit">
                  {editingCat ? 'Cập nhật' : 'Tạo mới'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {categories.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
              Không có danh mục nào. Hãy tạo danh mục đầu tiên.
            </CardContent>
          </Card>
        ) : (
          categories.map((cat: Category) => (
            <Card key={cat.id}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold">{cat.name}</h3>
                    <p className="text-sm text-muted-foreground mt-1">{cat.description}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingCat(cat);
                        setFormData({ name: cat.name, description: cat.description });
                        setShowForm(true);
                      }}
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(cat.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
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
