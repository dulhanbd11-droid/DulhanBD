import React, { useEffect, useState } from 'react';
import { db } from '../../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';
import RichTextEditor from './RichTextEditor';

export default function PagesSettingsManager() {
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    privacyPolicy: 'এখানে আপনার প্রাইভেসি পলিসি লিখুন...',
    returnPolicy: 'এখানে আপনার রিটার্ন পলিসি লিখুন...',
    contactInfo: 'এখানে আপনার যোগাযোগ তথ্য লিখুন...',
  });

  useEffect(() => {
    let isMounted = true;
    const fetchSettings = async () => {
      try {
        const docRef = doc(db, 'settings', 'pages');
        const docSnap = await getDoc(docRef);
        if (!isMounted) return;
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data?.data) {
            setFormData((prev) => ({
              ...prev,
              ...data.data,
            }));
          }
        }
      } catch (error) {
        console.error('Error fetching pages settings:', error);
        if (isMounted) toast.error('সেটিং লোড করতে সমস্যা হয়েছে');
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchSettings();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await setDoc(doc(db, 'settings', 'pages'), { data: formData }, { merge: true });
      toast.success('পেইজ সেটিং সেভ হয়েছে!');
    } catch (error) {
      console.error('Error saving pages settings:', error);
      toast.error('সেটিং সেভ করতে সমস্যা হয়েছে');
    }
  };

  if (loading) return <div className="py-20 text-center text-muted text-sm">লোড হচ্ছে...</div>;

  return (
    <div className="bg-surface p-5 sm:p-6 rounded-lg border border-border-subtle text-ink">
      <h2 className="text-xl font-bold mb-6 pb-3 border-b border-border-soft">
        পেইজ কাস্টমাইজেশন (Policy & Contact)
      </h2>

      <form onSubmit={handleSave} className="space-y-5">
        <div className="bg-canvas p-4 rounded-lg border border-border-subtle">
          <label className="block text-sm text-ink font-bold mb-2">প্রাইভেসি পলিসি</label>
          <RichTextEditor
            content={formData.privacyPolicy}
            onChange={(c) => setFormData({ ...formData, privacyPolicy: c })}
            placeholder="প্রাইভেসি পলিসি লিখুন..."
          />
        </div>

        <div className="bg-canvas p-4 rounded-lg border border-border-subtle">
          <label className="block text-sm text-ink font-bold mb-2">রিটার্ন ও এক্সচেঞ্জ পলিসি</label>
          <RichTextEditor
            content={formData.returnPolicy}
            onChange={(c) => setFormData({ ...formData, returnPolicy: c })}
            placeholder="রিটার্ন পলিসি লিখুন..."
          />
        </div>

        <div className="bg-canvas p-4 rounded-lg border border-border-subtle">
          <label className="block text-sm text-ink font-bold mb-2">যোগাযোগ তথ্য</label>
          <RichTextEditor
            content={formData.contactInfo}
            onChange={(c) => setFormData({ ...formData, contactInfo: c })}
            placeholder="যোগাযোগ তথ্য লিখুন..."
          />
        </div>

        <button
          type="submit"
          className="bg-brand hover:bg-brand-hover text-white w-full py-3 rounded-md font-bold text-sm transition-colors"
        >
          পেইজ সেটিং সেভ করুন
        </button>
      </form>
    </div>
  );
}
