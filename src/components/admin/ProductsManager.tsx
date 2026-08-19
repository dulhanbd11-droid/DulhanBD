import React, { useEffect, useState } from 'react';
import { db } from '../../firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import toast from 'react-hot-toast';
import RichTextEditor from './RichTextEditor';
import ImageUploader from './ImageUploader';
import { CATEGORIES_STRUCTURE } from '../../pages/Home';
import { formatImageUrl } from '../../utils/formatImage';

export default function ProductsManager() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    price: 0,
    originalPrice: 0,
    description: '',
    badge: '',
    image: '',
    gallery: [] as string[],
    stock: 10,
    freeDelivery: false,
    customBkashDiscount: 0,
    variations: [] as { name: string, options: string[] }[]
  });

  const [galleryText, setGalleryText] = useState('');

  const fetchProducts = async () => {
    try {
      const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const data = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProducts(data || []);
    } catch (error: any) {
      console.error('Error fetching products:', error);
      toast.error('প্রোডাক্ট লোড করতে সমস্যা হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const gallery = galleryText.split(',').map(url => formatImageUrl(url.trim())).filter(url => url !== '');
    const formattedMainImage = formatImageUrl(formData.image.trim());
    
    // Clean up variations (remove empty options)
    const processedVariations = formData.variations
      .filter(v => v.name.trim() !== '')
      .map(v => ({
        name: v.name.trim(),
        options: v.options.map(o => o.trim()).filter(o => o !== '')
      }))
      .filter(v => v.options.length > 0);
    
    const productPayload: any = {
      name: formData.name,
      category: formData.category,
      price: formData.price,
      originalPrice: formData.originalPrice,
      description: formData.description,
      badge: formData.badge,
      image: formattedMainImage,
      gallery: gallery || [],
      stock: formData.stock,
      freeDelivery: formData.freeDelivery,
      customBkashDiscount: formData.customBkashDiscount,
      variations: processedVariations,
      updatedAt: new Date()
    };

    try {
      if (editingId) {
        const productRef = doc(db, 'products', editingId);
        await updateDoc(productRef, productPayload);
        toast.success('প্রোডাক্ট আপডেট করা হয়েছে');
      } else {
        productPayload.createdAt = new Date();
        await addDoc(collection(db, 'products'), productPayload);
        toast.success('প্রোডাক্ট যোগ করা হয়েছে');
      }
      
      setIsAdding(false);
      setEditingId(null);
      setFormData({ name: '', category: '', price: 0, originalPrice: 0, description: '', badge: '', image: '', gallery: [], stock: 10, freeDelivery: false, customBkashDiscount: 0, variations: [] });
      setGalleryText('');
      fetchProducts();
    } catch (error: any) {
      console.error('Error saving product:', error);
      toast.error(editingId ? 'প্রোডাক্ট আপডেট করতে সমস্যা হয়েছে' : 'প্রোডাক্ট যোগ করতে সমস্যা হয়েছে');
    }
  };

  const startEditing = (p: any) => {
    setEditingId(p.id);
    setIsAdding(true);
    let variationsArr = p.variations || [];
    // Backwards compatibility for old variationType format
    if (p.variationType && p.variationType !== 'none') {
      variationsArr = [{
        name: p.variationType === 'size' ? 'Size' : p.variationType === 'age' ? 'Age' : p.variationType,
        options: Array.isArray(p.availableVariations) ? p.availableVariations : String(p.availableVariations || '').split(',').map(s=>s.trim()).filter(s=>s!== '')
      }];
    }
    
    setFormData({
      name: p.name || '',
      category: p.category || '',
      price: p.price || 0,
      originalPrice: p.originalPrice || 0,
      description: p.description || '',
      badge: p.badge || '',
      image: p.image || '',
      gallery: p.gallery || [],
      stock: p.stock ?? 10,
      freeDelivery: p.freeDelivery || false,
      customBkashDiscount: p.customBkashDiscount || 0,
      variations: variationsArr
    });
    setGalleryText(Array.isArray(p.gallery) ? p.gallery.join(', ') : '');
    // scroll to top smoothly
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancel = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({ name: '', category: '', price: 0, originalPrice: 0, description: '', badge: '', image: '', gallery: [], stock: 10, freeDelivery: false, customBkashDiscount: 0, variations: [] });
    setGalleryText('');
  };

  const handleDelete = async (id: string) => {
    if(!window.confirm('আপনি কি নিশ্চিত?')) return;
    try {
      await deleteDoc(doc(db, 'products', id));
      toast.success('প্রোডাক্ট ডিলিট করা হয়েছে');
      setProducts(products.filter(p => p.id !== id));
    } catch (error: any) {
      console.error('Error deleting product:', error);
      toast.error('প্রোডাক্ট ডিলিট করতে সমস্যা হয়েছে');
    }
  }

  if (loading) return <div className="py-20 text-center">লোড হচ্ছে...</div>;

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm text-gray-900">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-gray-900">সকল প্রোডাক্ট</h2>
        <button onClick={() => isAdding ? handleCancel() : setIsAdding(true)} className="bg-accent text-gray-900 px-4 py-2 rounded-xl font-bold text-sm hover:bg-accent-hover transition-colors">
          {isAdding ? 'বাতিল' : 'নতুন প্রোডাক্ট'}
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleCreateOrUpdate} className="mb-8 p-6 bg-gray-50 rounded-xl border border-gray-200 grid grid-cols-1 md:grid-cols-2 gap-4" id="product-form">
          <div>
            <label className="block text-xs text-gray-500 font-medium mb-1">নাম</label>
            <input required type="text" className="w-full bg-white border border-gray-300 p-2 rounded-lg outline-none focus:ring-1 focus:ring-accent focus:border-brand" value={formData.name} onChange={e=>setFormData({...formData, name: e.target.value})} />
          </div>
          <div className="md:col-span-2 bg-white p-4 rounded-xl border border-gray-200">
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              প্রোডাক্ট ক্যাটাগরি (ওয়েবসাইটে ফিল্টার ও সাজানোর জন্য)
            </label>
            
            {/* Quick Category Select Buttons */}
            <div className="flex flex-wrap gap-2 mb-3">
              {CATEGORIES_STRUCTURE.map((cat) => {
                const isSelected = formData.category.includes(cat.shortName) || formData.category.includes(cat.name);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setFormData({ ...formData, category: cat.name });
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                      isSelected
                        ? 'bg-brand text-white border-brand shadow-sm'
                        : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border-gray-200'
                    }`}
                  >
                    {cat.shortName}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <select
                  value={CATEGORIES_STRUCTURE.some(c => c.name === formData.category) ? formData.category : ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      setFormData({ ...formData, category: e.target.value });
                    }
                  }}
                  className="w-full bg-white border border-gray-300 p-2.5 rounded-lg outline-none focus:ring-1 focus:ring-accent focus:border-brand text-xs md:text-sm font-medium"
                >
                  <option value="">-- ড্রপডাউন থেকে মূল ক্যাটাগরি নির্বাচন করুন --</option>
                  {CATEGORIES_STRUCTURE.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <input
                  required
                  type="text"
                  placeholder="বা কাস্টম ক্যাটাগরির নাম লিখুন"
                  className="w-full bg-white border border-gray-300 p-2.5 rounded-lg outline-none focus:ring-1 focus:ring-accent focus:border-brand text-xs md:text-sm"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                />
              </div>
            </div>

            {/* Subcategories quick chips */}
            {(() => {
              const matchedCat = CATEGORIES_STRUCTURE.find(c => 
                c.name === formData.category || 
                formData.category.includes(c.shortName) || 
                formData.category.includes(c.name)
              );
              if (matchedCat && matchedCat.subcategories.length > 0) {
                return (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <span className="text-[11px] text-gray-500 font-semibold block mb-1.5">
                      সাব-ক্যাটাগরি সাজেশন ({matchedCat.shortName}):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {matchedCat.subcategories.map((sub, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, category: `${matchedCat.name} - ${sub}` });
                          }}
                          className="px-2 py-1 bg-gray-100 hover:bg-accent/20 hover:text-brand text-gray-600 rounded text-[11px] font-medium transition-colors"
                        >
                          + {sub}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }
              return null;
            })()}
          </div>
          <div>
            <label className="block text-xs text-gray-500 font-medium mb-1">মূল্য</label>
            <input required type="number" className="w-full bg-white border border-gray-300 p-2 rounded-lg outline-none focus:ring-1 focus:ring-accent focus:border-brand" value={formData.price} onChange={e=>setFormData({...formData, price: Number(e.target.value)})} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 font-medium mb-1">আগের মূল্য</label>
            <input required type="number" className="w-full bg-white border border-gray-300 p-2 rounded-lg outline-none focus:ring-1 focus:ring-accent focus:border-brand" value={formData.originalPrice} onChange={e=>setFormData({...formData, originalPrice: Number(e.target.value)})} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 font-medium mb-1">ব্যাজ (ঐচ্ছিক - যেমন: NEW)</label>
            <input type="text" className="w-full bg-white border border-gray-300 p-2 rounded-lg outline-none focus:ring-1 focus:ring-accent focus:border-brand" value={formData.badge} onChange={e=>setFormData({...formData, badge: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 font-medium mb-1">স্টক</label>
            <input required type="number" className="w-full bg-white border border-gray-300 p-2 rounded-lg outline-none focus:ring-1 focus:ring-accent focus:border-brand" value={formData.stock} onChange={e=>setFormData({...formData, stock: Number(e.target.value)})} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 font-medium mb-1">কাস্টম বিকাশ ডিসকাউন্ট (%) (০ থাকলে গ্লোবাল সাইট সেটিং অনুসরণ করবে)</label>
            <input type="number" className="w-full bg-white border border-gray-300 p-2 rounded-lg outline-none focus:ring-1 focus:ring-accent focus:border-brand" value={formData.customBkashDiscount} onChange={e=>setFormData({...formData, customBkashDiscount: Number(e.target.value)})} />
          </div>
          <div className="md:col-span-2 flex items-center gap-3">
            <input 
              id="freeDelivery"
              type="checkbox" 
              checked={formData.freeDelivery} 
              onChange={e => setFormData({ ...formData, freeDelivery: e.target.checked })} 
              className="w-5 h-5 accent-brand"
            />
            <label htmlFor="freeDelivery" className="text-sm font-bold text-gray-900 cursor-pointer">
              এই প্রোডাক্টের জন্য ডেলিভারি চার্জ ফ্রি করুন
            </label>
          </div>
          <div className="md:col-span-2 mt-4 border-t border-gray-200 pt-4">
            <div className="flex justify-between items-center mb-4">
              <label className="block text-sm font-bold text-gray-900">ভেরিয়েশন (সাইজ, বয়স, কালার ইত্যাদি)</label>
              <button 
                type="button" 
                onClick={() => setFormData({ ...formData, variations: [...formData.variations, { name: '', options: [] }] })}
                className="bg-accent/20 text-brand px-3 py-1 rounded-lg text-xs font-bold hover:bg-accent/30 transition-colors"
              >
                + ভেরিয়েশন যোগ করুন
              </button>
            </div>
            
            {formData.variations.map((variation, index) => (
              <div key={index} className="bg-white p-4 rounded-xl border border-gray-200 mb-3 flex flex-col gap-3 relative group">
                <button 
                  type="button"
                  onClick={() => {
                    const newVars = [...formData.variations];
                    newVars.splice(index, 1);
                    setFormData({ ...formData, variations: newVars });
                  }}
                  className="absolute top-2 right-2 text-red-500 bg-red-50 w-6 h-6 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  title="রিমুভ করুন"
                >
                  ✕
                </button>
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">ভেরিয়েশনের নাম (যেমন: Size, Color)</label>
                  <input 
                    type="text" 
                    className="w-full bg-gray-50 border border-gray-300 p-2 rounded-lg outline-none focus:ring-1 focus:ring-accent focus:border-brand" 
                    value={variation.name} 
                    onChange={e => {
                      const newVars = [...formData.variations];
                      newVars[index].name = e.target.value;
                      setFormData({ ...formData, variations: newVars });
                    }} 
                    placeholder="Size"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 font-medium mb-1">
                    অপশনসমূহ <span className="text-brand">(ফরম্যাট: Option|Price)</span>
                  </label>
                  <p className="text-[10px] text-gray-400 mb-2">কমা দিয়ে আলাদা করুন। যেমন: <code className="bg-gray-100 px-1 rounded text-gray-600">S|0, M|50, L|100</code> (মূল দামের সাথে টাকা যোগ বা বিয়োগ হবে)</p>
                  <input 
                    type="text" 
                    className="w-full bg-gray-50 border border-gray-300 p-2 rounded-lg outline-none focus:ring-1 focus:ring-accent focus:border-brand font-mono text-sm" 
                    value={variation.options.join(', ')} 
                    onChange={e => {
                      const newVars = [...formData.variations];
                      // Just store the raw string while typing, we'll split it on save, or split it correctly here
                      // To make it easy, we will split by comma 
                      newVars[index].options = e.target.value.split(',');
                      setFormData({ ...formData, variations: newVars });
                    }} 
                    placeholder="S|0, M|50, L|100"
                  />
                </div>
              </div>
            ))}
            {formData.variations.length === 0 && (
              <div className="text-center py-4 bg-gray-100 rounded-lg text-sm text-gray-500">
                কোনো ভেরিয়েশন নেই।
              </div>
            )}
          </div>
          <div className="md:col-span-2">
            <ImageUploader
              value={formData.image}
              onChange={url => setFormData({...formData, image: url})}
              label="প্রধান ছবি (ইউআরএল বা সরাসরি কম্পিউটার/ফোন থেকে আপলোড)"
              placeholder="ছবির ইউআরএল অথবা গুগল ড্রাইভ লিংক দিন..."
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-gray-500 font-medium mb-1">গ্যালারি ছবির URL সমূহ (কমা দিয়ে আলাদা করুন)</label>
            <textarea className="w-full bg-white border border-gray-300 p-2 rounded-lg outline-none focus:ring-1 focus:ring-accent focus:border-brand h-16 text-sm mb-2" placeholder="URL1, URL2, URL3..." value={galleryText} onChange={e=>setGalleryText(e.target.value)}></textarea>
            <ImageUploader
              value=""
              onChange={url => {
                if (!url) return;
                const newGallery = galleryText ? `${galleryText}, ${url}` : url;
                setGalleryText(newGallery);
              }}
              label="গ্যালারিতে অতিরিক্ত ছবি আপলোড করুন"
              placeholder="গ্যালারি ছবি নির্বাচন করুন..."
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-gray-500 font-medium mb-1">বিবরণ</label>
            <RichTextEditor content={formData.description} onChange={(c) => setFormData({...formData, description: c})} placeholder="প্রোডাক্টের বিবরণ লিখুন..." />
          </div>
          <div className="md:col-span-2 flex gap-4">
            <button type="submit" className="bg-brand text-white flex-1 py-2 rounded-lg font-bold hover:bg-brand-hover transition-colors">
              {editingId ? 'আপডেট করুন' : 'সেভ করুন'}
            </button>
            <button type="button" onClick={handleCancel} className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg font-bold hover:bg-gray-300 transition-colors">
              বাতিল
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {products.map(p => (
          <div key={p.id} className="bg-white p-4 rounded-xl relative group border border-gray-200 shadow-sm hover:border-brand/30 hover:shadow-md transition-all">
             <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
               <button onClick={() => startEditing(p)} className="bg-blue-500 text-white w-8 h-8 rounded-full flex items-center justify-center shadow hover:bg-blue-600 transition-colors" title="এডিট করুন">
                 ✎
               </button>
               <button onClick={() => handleDelete(p.id)} className="bg-red-500 text-white w-8 h-8 rounded-full flex items-center justify-center shadow hover:bg-red-600 transition-colors" title="ডিলিট করুন">
                 ✕
               </button>
             </div>
             <img src={formatImageUrl(p.image)} className="w-full aspect-square object-cover rounded-lg mb-3 bg-gray-50" />
             <div className="font-bold truncate text-gray-900" title={p.name}>{p.name}</div>
             <div className="flex items-center gap-2 mb-1">
               <span className="text-brand font-bold">৳{p.price}</span>
               {p.originalPrice > 0 && (
                 <span className="text-gray-400 line-through text-xs">৳{p.originalPrice}</span>
               )}
             </div>
             <div className="text-xs text-gray-500">স্টক: {p.stock} | {p.category}</div>
             {(p.freeDelivery || p.customBkashDiscount > 0) && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {p.freeDelivery && <span className="bg-emerald-100 text-emerald-700 text-[10px] px-2 py-0.5 rounded-full font-bold">ফ্রি ডেলিভারি</span>}
                  {p.customBkashDiscount > 0 && <span className="bg-pink-100 text-[#E2136E] text-[10px] px-2 py-0.5 rounded-full font-bold">{p.customBkashDiscount}% বিকাশ স্যার</span>}
                </div>
             )}
          </div>
        ))}
      </div>
      {products.length === 0 && <div className="text-center text-gray-500 py-10">কোনো প্রোডাক্ট নেই</div>}
    </div>
  );
}
