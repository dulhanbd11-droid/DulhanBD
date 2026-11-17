/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { db } from '../firebase';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { formatImageUrl } from '../utils/formatImage';

export default function Blog() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const q = query(collection(db, 'blog_posts'), orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setPosts(data || []);
      } catch (error) {
        console.error('Error fetching blog posts:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchPosts();
  }, []);

  return (
    <div className="bg-canvas min-h-screen py-8 sm:py-14 px-3 sm:px-6 text-ink">
      <SEO
        title="ব্লগ | Dulhan BD - ফ্যাশন, উইন্টার ওয়্যার ও ব্যাগ স্টাইল গাইড"
        description="Dulhan BD ব্লগে পড়ুন হুডি ও সোয়েটার স্টাইলিং, ব্যাকপ্যাক ও ট্রাভেল ব্যাগ বাছাই এবং উইন্টার ফ্যাশন টিপস।"
        url="https://dulhanbd.com/blog"
      />
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-2xl sm:text-4xl font-bold mb-2 text-ink">
            Dulhan BD স্টাইল ও ফ্যাশন ব্লগ
          </h1>
          <p className="text-xs sm:text-sm text-muted max-w-2xl mx-auto">
            উইন্টার ওয়্যার স্টাইলিং, প্রিমিয়াম ব্যাগ বাছাই ও যত্নের প্রয়োজনীয় টিপস ও আর্টিকেল।
          </p>
        </div>

        {loading ? (
          <div className="py-16 text-center text-muted text-sm">লোড হচ্ছে...</div>
        ) : posts.length === 0 ? (
          <div className="text-center text-muted py-12 bg-surface rounded-lg border border-border-subtle max-w-xl mx-auto text-sm">
            এখনো কোনো ব্লগ পোস্ট যুক্ত করা হয়নি।
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {posts.map((post) => (
              <Link
                to={`/blog/${post.id}`}
                key={post.id}
                className="bg-surface rounded-lg border border-border-subtle hover:border-brand/40 overflow-hidden transition-colors group flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-canvas">
                  {post.image ? (
                    <img
                      src={formatImageUrl(post.image)}
                      alt={post.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted text-xs">
                      কোনো ছবি নেই
                    </div>
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-xs text-muted mb-2">
                    {post.createdAt?.toDate
                      ? post.createdAt.toDate().toLocaleDateString('bn-BD', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })
                      : ''}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold mb-2 text-ink group-hover:text-brand line-clamp-2 transition-colors">
                    {post.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted mb-4 line-clamp-3 flex-1">
                    {post.excerpt}
                  </p>
                  <div className="text-brand text-xs sm:text-sm font-semibold mt-auto">
                    আরও পড়ুন →
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
