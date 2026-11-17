/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react';
import { db } from '../../firebase';
import {
  collection,
  query,
  orderBy,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
} from 'firebase/firestore';
import toast from 'react-hot-toast';
import { Plus, X, Edit2, Trash2, Check } from 'lucide-react';
import RichTextEditor from './RichTextEditor';
import ImageUploader from './ImageUploader';
import { formatImageUrl } from '../../utils/formatImage';

export default function BlogManager() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    excerpt: '',
    content: '',
    image: '',
  });

  const fetchPosts = async () => {
    try {
      const q = query(collection(db, 'blog_posts'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const data = querySnapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setPosts(data || []);
    } catch (error) {
      console.error('Error fetching blog posts:', error);
      toast.error('ব্লগ পোস্ট লোড করতে সমস্যা হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const resetForm = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({ title: '', excerpt: '', content: '', image: '' });
  };

  const handleEdit = (post: any) => {
    setFormData({
      title: post.title || '',
      excerpt: post.excerpt || '',
      content: post.content || '',
      image: post.image || '',
    });
    setEditingId(post.id);
    setIsAdding(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.content) {
      toast.error('বিস্তারিত কিছু লিখুন');
      return;
    }

    try {
      if (editingId) {
        await updateDoc(doc(db, 'blog_posts', editingId), {
          ...formData,
          image: formatImageUrl(formData.image.trim()),
          updatedAt: new Date(),
        });
        toast.success('ব্লগ পোস্ট আপডেট করা হয়েছে');
      } else {
        await addDoc(collection(db, 'blog_posts'), {
          ...formData,
          image: formatImageUrl(formData.image.trim()),
          createdAt: new Date(),
        });
        toast.success('নতুন ব্লগ পোস্ট যোগ করা হয়েছে');
      }
      resetForm();
      fetchPosts();
    } catch (error) {
      console.error('Error saving blog post:', error);
      toast.error('ব্লগ পোস্ট সেভ করতে সমস্যা হয়েছে');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'blog_posts', id));
      toast.success('ব্লগ পোস্ট ডিলিট করা হয়েছে');
      setPosts((prev) => prev.filter((p) => p.id !== id));
      setConfirmDeleteId(null);
    } catch (error) {
      console.error('Error deleting post:', error);
      toast.error('ব্লগ পোস্ট ডিলিট করতে সমস্যা হয়েছে');
    }
  };

  if (loading) return <div className="py-20 text-center text-muted text-sm">লোড হচ্ছে...</div>;

  return (
    <div className="bg-surface p-5 sm:p-6 rounded-lg border border-border-subtle text-ink space-y-6">
      <div className="flex justify-between items-center pb-4 border-b border-border-soft">
        <h2 className="text-xl font-bold">ব্লগ ম্যানেজমেন্ট</h2>
        <button
          type="button"
          onClick={() => (isAdding ? resetForm() : setIsAdding(true))}
          className="bg-brand hover:bg-brand-hover text-white px-4 py-2 rounded-md font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors"
        >
          {isAdding ? <X size={15} /> : <Plus size={15} />}
          <span>{isAdding ? 'বাতিল' : 'নতুন পোস্ট'}</span>
        </button>
      </div>

      {isAdding && (
        <form
          onSubmit={handleSave}
          className="p-5 bg-canvas rounded-lg border border-border-subtle space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">পোস্টের শিরোনাম</label>
            <input
              required
              type="text"
              className="w-full bg-surface border border-border-subtle p-2.5 rounded-md text-sm outline-none focus:border-brand"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              সারসংক্ষেপ (সর্বোচ্চ ১৫০ অক্ষর)
            </label>
            <textarea
              maxLength={150}
              required
              className="w-full bg-surface border border-border-subtle p-2.5 rounded-md text-sm outline-none h-16 focus:border-brand"
              value={formData.excerpt}
              onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
            />
          </div>
          <ImageUploader
            value={formData.image}
            onChange={(url) => setFormData({ ...formData, image: url })}
            label="কভার ছবি (ইউআরএল বা ফাইল আপলোড)"
          />
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">বিস্তারিত বিবরণ</label>
            <RichTextEditor
              content={formData.content}
              onChange={(content) => setFormData({ ...formData, content })}
            />
          </div>
          <button
            type="submit"
            className="bg-brand hover:bg-brand-hover text-white w-full py-2.5 rounded-md font-bold text-sm transition-colors"
          >
            {editingId ? 'আপডেট করুন' : 'সেভ করুন'}
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {posts.map((post) => (
          <div
            key={post.id}
            className="bg-canvas rounded-lg border border-border-subtle overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="aspect-video bg-surface">
                {post.image ? (
                  <img
                    src={formatImageUrl(post.image)}
                    alt={post.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted text-xs">
                    কোনো ছবি নেই
                  </div>
                )}
              </div>
              <div className="p-4">
                <div className="text-[11px] text-muted mb-1">
                  {post.createdAt?.toDate ? post.createdAt.toDate().toLocaleDateString('bn-BD') : ''}
                </div>
                <h3 className="font-bold text-sm text-ink mb-1.5 line-clamp-2">{post.title}</h3>
                <p className="text-xs text-muted line-clamp-2">{post.excerpt}</p>
              </div>
            </div>

            <div className="px-4 pb-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleEdit(post)}
                className="flex-1 py-1.5 rounded-md bg-surface border border-border-subtle text-xs font-semibold text-ink hover:text-brand inline-flex items-center justify-center gap-1"
              >
                <Edit2 size={13} /> এডিট
              </button>
              {confirmDeleteId === post.id ? (
                <button
                  type="button"
                  onClick={() => handleDelete(post.id)}
                  className="px-3 py-1.5 rounded-md bg-terracotta text-white text-xs font-bold inline-flex items-center gap-1"
                >
                  <Check size={13} /> নিশ্চিত
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(post.id)}
                  className="p-1.5 rounded-md bg-surface border border-border-subtle text-terracotta hover:bg-terracotta hover:text-white"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      {posts.length === 0 && !isAdding && (
        <div className="text-center text-muted py-10 text-sm">কোনো ব্লগ পোস্ট নেই</div>
      )}
    </div>
  );
}
