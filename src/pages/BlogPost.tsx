/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import SEO from '../components/SEO';
import { ArrowLeft } from 'lucide-react';
import { formatImageUrl } from '../utils/formatImage';

export default function BlogPost() {
  const { id } = useParams<{ id: string }>();
  const [post, setPost] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPost = async () => {
      if (!id) return;
      try {
        const docRef = doc(db, 'blog_posts', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setPost({ id: docSnap.id, ...docSnap.data() });
        } else {
          setPost(null);
        }
      } catch (error) {
        console.error('Error fetching blog post:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchPost();
  }, [id]);

  if (loading) {
    return <div className="py-20 text-center text-muted text-sm">লোড হচ্ছে...</div>;
  }

  if (!post) {
    return (
      <div className="py-20 text-center text-muted">
        <p className="mb-4 text-sm">পোস্টটি পাওয়া যায়নি</p>
        <Link to="/blog" className="text-brand font-bold text-sm hover:underline">
          ব্লগে ফিরে যান
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-surface min-h-screen text-ink">
      <SEO
        title={`${post.title} | Dulhan BD`}
        description={post.excerpt}
        image={formatImageUrl(post.image || '')}
        url={`https://dulhanbd.com/blog/${post.id}`}
      />

      <div className="bg-canvas py-10 sm:py-14 border-b border-border-subtle">
        <div className="max-w-4xl mx-auto px-4">
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 text-brand hover:text-brand-hover font-semibold text-sm mb-5 transition-colors"
          >
            <ArrowLeft size={17} />
            ব্লগে ফিরে যান
          </Link>

          <div className="text-xs text-muted mb-3">
            {post.createdAt?.toDate
              ? post.createdAt.toDate().toLocaleDateString('bn-BD', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })
              : ''}
          </div>

          <h1 className="text-2xl sm:text-4xl font-bold text-ink mb-6 leading-snug">
            {post.title}
          </h1>

          {post.image && (
            <div className="aspect-video w-full rounded-lg overflow-hidden border border-border-subtle mt-6">
              <img
                src={formatImageUrl(post.image)}
                alt={post.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>
      </div>

      <div className="py-10 sm:py-14">
        <div className="max-w-3xl mx-auto px-4">
          <div
            className="prose prose-base sm:prose-lg prose-img:rounded-lg prose-a:text-brand max-w-none text-ink"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />
        </div>
      </div>
    </div>
  );
}
