import React, { useEffect, useState } from 'react';
import { db } from '../../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import { formatImageUrl } from '../../utils/formatImage';
import ImageUploader from './ImageUploader';

export default function HomeSettingsManager() {
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    topBanners: [] as Array<{ image: string; link: string; title: string }>,
    categoryBanners: [] as Array<{ title: string; image: string; link: string }>,
    promoBanners: [] as Array<{ title: string; image: string; link: string }>,
    heroTitle: '',
    heroSubtitle: '',
    videoUrl: '',
    stats: {
      customers: '5000+',
      districts: '64+',
      rating: '4.9/5'
    },
    promoCards: [] as Array<{ image: string; link: string }>
  });

  useEffect(() => {
    let isMounted = true;
    const fetchSettings = async () => {
      try {
        const docRef = doc(db, 'settings', 'home');
        const docSnap = await getDoc(docRef);

        if (!isMounted) return;
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data && data.data) {
            setFormData((prev: any) => ({
              ...prev,
              ...data.data,
              topBanners: data.data.topBanners || [],
              categoryBanners: data.data.categoryBanners || [],
              promoBanners: data.data.promoBanners || [],
              stats: { ...prev.stats, ...(data.data.stats || {}) }
            }));
          }
        }
      } catch (error: any) {
        console.error('Error fetching settings:', error);
        if (isMounted) toast.error('সেটিং লোড করতে সমস্যা হয়েছে');
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchSettings();
    return () => { isMounted = false; };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const processedFormData = {
      ...formData,
      topBanners: (formData.topBanners || []).map(b => ({
        ...b,
        image: formatImageUrl(b.image)
      })),
      categoryBanners: (formData.categoryBanners || []).map(b => ({
        ...b,
        image: formatImageUrl(b.image)
      })),
      promoBanners: (formData.promoBanners || []).map(b => ({
        ...b,
        image: formatImageUrl(b.image)
      })),
      promoCards: (formData.promoCards || []).map(card => ({
        ...card,
        image: formatImageUrl(card.image)
      }))
    };
    
    try {
      await setDoc(doc(db, 'settings', 'home'), { data: processedFormData }, { merge: true });
      toast.success('হোমপেজ সেটিং সেভ হয়েছে!');
    } catch (error: any) {
      console.error('Error saving settings:', error);
      toast.error('সেটিং সেভ করতে সমস্যা হয়েছে');
    }
  };

  const addTopBanner = () => {
    setFormData(prev => ({
      ...prev,
      topBanners: [...(prev.topBanners || []), { image: '', link: '/shop', title: '' }]
    }));
  };

  const updateTopBanner = (index: number, field: string, value: string) => {
    const newBanners = [...(formData.topBanners || [])];
    newBanners[index] = { ...newBanners[index], [field]: value };
    setFormData({ ...formData, topBanners: newBanners });
  };

  const removeTopBanner = (index: number) => {
    const newBanners = (formData.topBanners || []).filter((_, i) => i !== index);
    setFormData({ ...formData, topBanners: newBanners });
  };

  const addCategoryBanner = () => {
    setFormData(prev => ({
      ...prev,
      categoryBanners: [...(prev.categoryBanners || []), { title: '', image: '', link: '/shop' }]
    }));
  };

  const updateCategoryBanner = (index: number, field: string, value: string) => {
    const newBanners = [...(formData.categoryBanners || [])];
    newBanners[index] = { ...newBanners[index], [field]: value };
    setFormData({ ...formData, categoryBanners: newBanners });
  };

  const removeCategoryBanner = (index: number) => {
    const newBanners = (formData.categoryBanners || []).filter((_, i) => i !== index);
    setFormData({ ...formData, categoryBanners: newBanners });
  };

  const addPromoBanner = () => {
    setFormData(prev => ({
      ...prev,
      promoBanners: [...(prev.promoBanners || []), { title: '', image: '', link: '/shop' }]
    }));
  };

  const updatePromoBanner = (index: number, field: string, value: string) => {
    const newBanners = [...(formData.promoBanners || [])];
    newBanners[index] = { ...newBanners[index], [field]: value };
    setFormData({ ...formData, promoBanners: newBanners });
  };

  const removePromoBanner = (index: number) => {
    const newBanners = (formData.promoBanners || []).filter((_, i) => i !== index);
    setFormData({ ...formData, promoBanners: newBanners });
  };

  const updatePromo = (index: number, field: string, value: string) => {
    const newCards = [...formData.promoCards];
    newCards[index] = { ...newCards[index], [field]: value };
    setFormData({ ...formData, promoCards: newCards });
  };

  if (loading) return <div className="py-20 text-center">লোড হচ্ছে...</div>;

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm text-gray-900">
      <h2 className="text-xl font-bold mb-6 text-gray-900">হোমপেজ কাস্টমাইজেশন</h2>
      
      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 gap-4">
          
          {/* Main Top Banner Slider Section */}
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-200 pb-2">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">মেনু/হেডারের নিচের মূল ব্যানার (Main Top Banner Slider)</h3>
                <p className="text-xs text-gray-500">হোমপেজের একদম উপরে হেডারের নিচে এই ব্যানার স্লাইড আকারে দেখাবে (যেমন বাটা ওয়েবসাইট)।</p>
              </div>
              <button
                type="button"
                onClick={addTopBanner}
                className="bg-brand text-white px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1 hover:bg-brand-hover shadow-sm transition-all"
              >
                <Plus size={16} /> ব্যানার যোগ করুন
              </button>
            </div>

            <div className="space-y-4">
              {(formData.topBanners || []).map((banner, i) => (
                <div key={i} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3 relative">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-gray-900">ব্যানার স্লাইড {i + 1}</span>
                    {(formData.topBanners || []).length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTopBanner(i)}
                        className="text-red-500 hover:text-red-700 p-1 rounded-lg hover:bg-red-50 transition-colors flex items-center gap-1 text-xs font-bold"
                        title="মুছে ফেলুন"
                      >
                        <Trash2 size={16} /> মুছুন
                      </button>
                    )}
                  </div>

                  <ImageUploader
                    value={banner.image}
                    onChange={url => updateTopBanner(i, 'image', url)}
                    label="ব্যানার ছবি (ইউআরএল বা ফাইল আপলোড)"
                    placeholder="ছবির লিংক অথবা গুগল ড্রাইভ লিংক..."
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-500 font-medium mb-1">ব্যানার ক্লিক লিংক (যেমন: /shop)</label>
                      <input
                        type="text"
                        className="w-full bg-white border border-gray-300 p-2 rounded-lg outline-none text-sm focus:ring-1 focus:ring-accent focus:border-accent"
                        value={banner.link || ''}
                        onChange={e => updateTopBanner(i, 'link', e.target.value)}
                        placeholder="/shop"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 font-medium mb-1">শিরোনাম (ঐচ্ছিক)</label>
                      <input
                        type="text"
                        className="w-full bg-white border border-gray-300 p-2 rounded-lg outline-none text-sm focus:ring-1 focus:ring-accent focus:border-accent"
                        value={banner.title || ''}
                        onChange={e => updateTopBanner(i, 'title', e.target.value)}
                        placeholder="যেমন: বিশেষ অফার চলছে"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Category Cards Grid (Bata Style) */}
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-200 pb-2">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">ক্যাটাগরি ব্যানার গ্রিড (Category Banners - Bata Style)</h3>
                <p className="text-xs text-gray-500">টপ ব্যানারের নিচে ৪টি বা তার বেশি ক্যাটাগরির ছবি দিয়ে সুন্দর গ্রিড আকারে সাজান (যেমন বাটা ওয়েবসাইট)।</p>
              </div>
              <button
                type="button"
                onClick={addCategoryBanner}
                className="bg-brand text-white px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1 hover:bg-brand-hover shadow-sm transition-all"
              >
                <Plus size={16} /> ক্যাটাগরি কার্ড যোগ করুন
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(formData.categoryBanners || []).map((banner, i) => (
                <div key={i} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3 relative">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-gray-900">ক্যাটাগরি কার্ড {i + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeCategoryBanner(i)}
                      className="text-red-500 hover:text-red-700 p-1 rounded-lg hover:bg-red-50 transition-colors flex items-center gap-1 text-xs font-bold"
                      title="মুছে ফেলুন"
                    >
                      <Trash2 size={16} /> মুছুন
                    </button>
                  </div>

                  <ImageUploader
                    value={banner.image}
                    onChange={url => updateCategoryBanner(i, 'image', url)}
                    label="ক্যাটাগরি ছবি (ইউআরএল বা ফাইল আপলোড)"
                    placeholder="ছবির লিংক অথবা গুগল ড্রাইভ লিংক..."
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-500 font-medium mb-1">শিরোনাম (যেমন: WOMEN'S COLLECTION)</label>
                      <input
                        type="text"
                        className="w-full bg-white border border-gray-300 p-2 rounded-lg outline-none text-sm focus:ring-1 focus:ring-accent focus:border-accent"
                        value={banner.title || ''}
                        onChange={e => updateCategoryBanner(i, 'title', e.target.value)}
                        placeholder="WOMEN'S COLLECTION"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 font-medium mb-1">ক্লিক লিংক (যেমন: /shop)</label>
                      <input
                        type="text"
                        className="w-full bg-white border border-gray-300 p-2 rounded-lg outline-none text-sm focus:ring-1 focus:ring-accent focus:border-accent"
                        value={banner.link || ''}
                        onChange={e => updateCategoryBanner(i, 'link', e.target.value)}
                        placeholder="/shop"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Offer & Promo Banner (Wide Banners like Gift Voucher) */}
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-200 pb-2">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">অফার / গিফট ভাউচার ব্যানার (Promo Banners)</h3>
                <p className="text-xs text-gray-500">ক্যাটাগরি গ্রিডের নিচে চওড়া ডিসকাউন্ট বা অফার ব্যানার যোগ করুন (যেমন Gift Voucher Banner)।</p>
              </div>
              <button
                type="button"
                onClick={addPromoBanner}
                className="bg-brand text-white px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1 hover:bg-brand-hover shadow-sm transition-all"
              >
                <Plus size={16} /> অফার ব্যানার যোগ করুন
              </button>
            </div>

            <div className="space-y-4">
              {(formData.promoBanners || []).map((banner, i) => (
                <div key={i} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3 relative">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-gray-900">অফার ব্যানার {i + 1}</span>
                    <button
                      type="button"
                      onClick={() => removePromoBanner(i)}
                      className="text-red-500 hover:text-red-700 p-1 rounded-lg hover:bg-red-50 transition-colors flex items-center gap-1 text-xs font-bold"
                      title="মুছে ফেলুন"
                    >
                      <Trash2 size={16} /> মুছুন
                    </button>
                  </div>

                  <ImageUploader
                    value={banner.image}
                    onChange={url => updatePromoBanner(i, 'image', url)}
                    label="অফার ব্যানার ছবি (ইউআরএল বা ফাইল আপলোড)"
                    placeholder="ছবির লিংক অথবা গুগল ড্রাইভ লিংক..."
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-500 font-medium mb-1">শিরোনাম (ঐচ্ছিক)</label>
                      <input
                        type="text"
                        className="w-full bg-white border border-gray-300 p-2 rounded-lg outline-none text-sm focus:ring-1 focus:ring-accent focus:border-accent"
                        value={banner.title || ''}
                        onChange={e => updatePromoBanner(i, 'title', e.target.value)}
                        placeholder="SPECIAL GIFT VOUCHER"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 font-medium mb-1">ক্লিক লিংক (যেমন: /shop)</label>
                      <input
                        type="text"
                        className="w-full bg-white border border-gray-300 p-2 rounded-lg outline-none text-sm focus:ring-1 focus:ring-accent focus:border-accent"
                        value={banner.link || ''}
                        onChange={e => updatePromoBanner(i, 'link', e.target.value)}
                        placeholder="/shop"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-4">
            <h3 className="font-bold border-b border-gray-200 pb-2 text-gray-900">পরিসংখ্যান (Stats)</h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-gray-500 font-medium mb-1">কাস্টমার</label>
                <input type="text" className="w-full bg-white p-2 rounded-lg outline-none border border-gray-300 focus:ring-1 focus:ring-accent focus:border-accent" value={formData.stats.customers} onChange={e=>setFormData({...formData, stats: {...formData.stats, customers: e.target.value}})} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 font-medium mb-1">জেলা</label>
                <input type="text" className="w-full bg-white p-2 rounded-lg outline-none border border-gray-300 focus:ring-1 focus:ring-accent focus:border-accent" value={formData.stats.districts} onChange={e=>setFormData({...formData, stats: {...formData.stats, districts: e.target.value}})} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 font-medium mb-1">রেটিং</label>
                <input type="text" className="w-full bg-white p-2 rounded-lg outline-none border border-gray-300 focus:ring-1 focus:ring-accent focus:border-accent" value={formData.stats.rating} onChange={e=>setFormData({...formData, stats: {...formData.stats, rating: e.target.value}})} />
              </div>
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-4">
            <h3 className="font-bold border-b border-gray-200 pb-2 text-gray-900">প্রোমো কার্ড (Ads)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {formData.promoCards.map((card, i) => (
                <div key={i} className="space-y-3 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                  <div className="font-bold text-sm text-gray-900">কার্ড {i+1}</div>
                  <ImageUploader
                    value={card.image}
                    onChange={url => updatePromo(i, 'image', url)}
                    label="ছবির ইউআরএল বা ফাইল আপলোড"
                    placeholder="ছবির লিংক অথবা গুগল ড্রাইভ লিংক..."
                  />
                  <div>
                    <label className="block text-xs text-gray-500 font-medium mb-1">ক্লিক লিংক</label>
                    <input type="text" className="w-full bg-white border border-gray-300 p-2 rounded-lg outline-none text-sm focus:ring-1 focus:ring-accent focus:border-accent" value={card.link} onChange={e=>updatePromo(i, 'link', e.target.value)} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <button type="submit" className="bg-brand text-white w-full py-3 rounded-full font-bold text-lg hover:bg-brand-hover hover:shadow-lg transition-all">
          সেভ করুন
        </button>
      </form>
    </div>
  );
}
