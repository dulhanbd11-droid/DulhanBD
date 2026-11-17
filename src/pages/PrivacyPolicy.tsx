import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import SEO from '../components/SEO';

export default function PrivacyPolicy() {
  const [content, setContent] = useState(
    'Dulhan BD (dulhanbd.com) আপনার ব্যক্তিগত তথ্য যেমন নাম, মোবাইল নম্বর এবং ডেলিভারি ঠিকানা শুধুমাত্র অর্ডার প্রসেসিং ও ডেলিভারির কাজে ব্যবহার করে।'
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
          if (data?.data?.privacyPolicy) {
            setContent(data.data.privacyPolicy);
          }
        }
      } catch (error) {
        console.error('Error fetching privacy policy:', error);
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
      <SEO title="প্রাইভেসি পলিসি - Dulhan BD" url="https://dulhanbd.com/privacy" />
      <div className="max-w-4xl mx-auto bg-surface rounded-lg border border-border-subtle p-6 sm:p-8">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-5 inline-flex gap-2 items-center text-sm text-muted hover:text-brand transition-colors"
        >
          <ArrowLeft size={17} /> <span>ফিরে যান</span>
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold mb-6">প্রাইভেসি পলিসি</h1>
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
