import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import SEO from '../components/SEO';

export default function ReturnPolicy() {
  const [content, setContent] = useState(
    'ডেলিভারি পাওয়ার পর পণ্যে কোনো ত্রুটি বা সাইজ পরিবর্তনের প্রয়োজন হলে ৩ দিনের মধ্যে আমাদের সাপোর্ট টিমে যোগাযোগ করে সহজেই রিটার্ন বা এক্সচেঞ্জ করতে পারবেন।'
  );
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;
    const fetchPolicy = async () => {
      try {
        const docRef = doc(db, 'settings', 'pages');
        const docSnap = await getDoc(docRef);
        if (!isMounted) return;
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data?.data?.returnPolicy) {
            setContent(data.data.returnPolicy);
          }
        }
      } catch (error) {
        console.error('Error fetching return policy:', error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchPolicy();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="py-10 sm:py-14 px-4 bg-canvas min-h-screen text-ink">
      <SEO title="রিটার্ন পলিসি - Dulhan BD" url="https://dulhanbd.com/return" />
      <div className="max-w-4xl mx-auto bg-surface rounded-lg border border-border-subtle p-6 sm:p-8">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-5 inline-flex gap-2 items-center text-sm text-muted hover:text-brand transition-colors"
        >
          <ArrowLeft size={17} /> <span>ফিরে যান</span>
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold mb-6">রিটার্ন ও এক্সচেঞ্জ পলিসি</h1>
        {loading ? (
          <div className="py-12 text-center text-muted text-sm">লোড হচ্ছে...</div>
        ) : (
          <div
            className="prose prose-sm sm:prose-base max-w-none text-left text-ink"
            dangerouslySetInnerHTML={{ __html: content }}
          />
        )}
      </div>
    </div>
  );
}
