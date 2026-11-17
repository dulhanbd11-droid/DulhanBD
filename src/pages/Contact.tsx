import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Phone } from 'lucide-react';
import { useData } from '../context/DataContext';
import SEO from '../components/SEO';

export default function Contact() {
  const { siteSettings } = useData();
  const [content, setContent] = useState(
    'আমাদের যেকোনো প্রোডাক্ট, অর্ডার অথবা ডেলিভারি সংক্রান্ত সহায়তার জন্য সরাসরি কল, ইমেইল অথবা WhatsApp-এ যোগাযোগ করুন।'
  );
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const helpline = siteSettings.helplinePhone || siteSettings.whatsappNumber || '+880 1837-639776';
  const supportEmail = siteSettings.supportEmail || 'dulhanbd11@gmail.com';

  useEffect(() => {
    let isMounted = true;
    const fetchContact = async () => {
      try {
        const docRef = doc(db, 'settings', 'pages');
        const docSnap = await getDoc(docRef);
        if (!isMounted) return;
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data?.data?.contactInfo) {
            setContent(data.data.contactInfo);
          }
        }
      } catch (error) {
        console.error('Error fetching contact info:', error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchContact();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="py-10 sm:py-14 px-4 bg-canvas min-h-screen text-ink">
      <SEO title="সাহায্য ও যোগাযোগ - Dulhan BD" url="https://dulhanbd.com/contact" />
      <div className="max-w-4xl mx-auto bg-surface rounded-lg border border-border-subtle p-6 sm:p-8">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-5 inline-flex gap-2 items-center text-sm text-muted hover:text-brand transition-colors"
        >
          <ArrowLeft size={17} /> <span>ফিরে যান</span>
        </button>

        <h1 className="text-2xl sm:text-3xl font-bold mb-6">সাহায্য ও যোগাযোগ</h1>

        <div className="grid sm:grid-cols-2 gap-4 mb-8">
          <div className="p-4 rounded-md bg-canvas border border-border-subtle flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-accent text-brand flex items-center justify-center shrink-0">
              <Phone size={18} />
            </div>
            <div>
              <div className="text-xs text-muted">হেল্পলাইন নম্বর</div>
              <div className="text-sm font-bold text-ink tabular-nums">{helpline}</div>
            </div>
          </div>
          <div className="p-4 rounded-md bg-canvas border border-border-subtle flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-accent text-brand flex items-center justify-center shrink-0">
              <Mail size={18} />
            </div>
            <div>
              <div className="text-xs text-muted">সাপোর্ট ইমেইল</div>
              <div className="text-sm font-bold text-ink">{supportEmail}</div>
            </div>
          </div>
        </div>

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
