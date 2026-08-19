import React, { useEffect, useState } from 'react';
import { collection, getDocs, query } from 'firebase/firestore';
import { db } from '../firebase';
import { CATEGORIES_STRUCTURE } from './Home';
import { Link, useSearchParams } from 'react-router-dom';
import { ShoppingBag, Star, Heart, Filter } from 'lucide-react';
import { motion } from 'motion/react';
import { useCart } from '../context/CartContext';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import SEO from '../components/SEO';
import { formatImageUrl } from '../utils/formatImage';
import { generateSlug } from '../utils/slugify';

export default function Shop() {
  const { addToCart, cart } = useCart();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategoryParam = searchParams.get('cat') || 'ALL';

  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const q = query(collection(db, 'products'));
        const querySnapshot = await getDocs(q);
        
        const data = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        
        setProducts(data);
      } catch (error: any) {
        console.error('Error fetching products:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const filteredProducts = selectedCategoryParam === 'ALL'
    ? products
    : products.filter(p => p.category?.toLowerCase().includes(selectedCategoryParam.toLowerCase()) || selectedCategoryParam.toLowerCase().includes(p.category?.toLowerCase() || ''));

  return (
    <div className="py-8 px-4 md:px-6 bg-transparent min-h-screen text-gray-900">
      <SEO 
        title="প্রোডাক্ট কালেকশন - DulhanBD" 
        description="মেয়েদের প্রিমিয়াম ব্যাগ, ক্লাচ, জুয়েলারি, প্রসাধনী ও উপহার কম্বো।"
        url="https://dulhanbd.com/shop"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "name": "Shop - DulhanBD",
          "description": "Explore premium women fashion accessories, jewelry & cosmetics at DulhanBD.",
          "url": "https://dulhanbd.com/shop"
        }}
      />
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 border-b border-gray-200 pb-4">
          <h1 className="text-3xl font-black">আমাদের <span className="text-brand">প্রোডাক্ট কালেকশন</span></h1>
          
          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 no-scrollbar">
            <button
              onClick={() => setSearchParams({})}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                selectedCategoryParam === 'ALL'
                  ? 'bg-brand text-white shadow-md'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              সব প্রোডাক্ট ({products.length})
            </button>
            {CATEGORIES_STRUCTURE.map((cat) => {
              const isSelected = selectedCategoryParam.toLowerCase().includes(cat.name.toLowerCase()) || 
                cat.name.toLowerCase().includes(selectedCategoryParam.toLowerCase()) ||
                selectedCategoryParam.toLowerCase().includes(cat.shortName.toLowerCase());
              return (
                <button
                  key={cat.id}
                  onClick={() => setSearchParams({ cat: cat.name })}
                  className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-brand text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                  }`}
                >
                  <span>{cat.shortName || cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>
        
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm p-3 md:p-4 flex flex-col gap-3">
                <div className="aspect-square bg-gray-200 animate-pulse rounded-xl" />
                <div className="h-3 w-1/3 bg-gray-200 animate-pulse rounded" />
                <div className="h-4 w-3/4 bg-gray-200 animate-pulse rounded" />
                <div className="h-5 w-1/2 bg-gray-200 animate-pulse rounded mt-auto" />
                <div className="h-9 w-full bg-gray-200 animate-pulse rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-300">
            <ShoppingBag className="mx-auto text-gray-300 mb-4" size={48} />
            <div className="text-xl font-bold text-gray-900 mb-2">এই ক্যাটাগরিতে কোনো প্রোডাক্ট পাওয়া যায়নি</div>
            <button onClick={() => setSearchParams({})} className="mt-4 px-6 py-2.5 bg-brand text-white rounded-xl text-xs font-bold">
              সব প্রোডাক্ট দেখুন
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {filteredProducts.map((product, index) => {
              const original = product.originalPrice || product.original_price || product.price;
              const inCart = cart.some(item => item.id === product.id);
              
              return (
                <motion.div 
                  key={product.id} 
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  whileTap={{ scale: 0.98 }}
                  className="bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-lg transition-all flex flex-col h-full group"
                >
                  <Link to={`/product/${generateSlug(product.name)}/${product.id}`} className="relative aspect-square overflow-hidden bg-gray-100 block">
                    <img src={formatImageUrl(product.image)} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    {product.badge && <span className="absolute top-2 left-2 md:top-3 md:left-3 bg-white/90 backdrop-blur text-brand px-2 py-0.5 md:py-1 rounded-full text-[10px] md:text-xs font-bold z-10 shadow-sm">{product.badge}</span>}
                  </Link>
                  <div className="p-3 md:p-5 flex flex-col flex-grow">
                    <div className="product-category text-[10px] md:text-xs text-brand font-bold uppercase tracking-wider mb-1 line-clamp-1">{product.category}</div>
                    <Link to={`/product/${generateSlug(product.name)}/${product.id}`} className="product-name text-sm md:text-lg font-bold mb-2 text-gray-900 hover:text-brand block line-clamp-2 leading-tight">{product.name}</Link>
                    
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-3 md:mb-4 mt-auto">
                      <span className="text-base md:text-xl font-extrabold text-gray-900">৳ {product.price.toLocaleString('bn-BD')}</span>
                      {original > product.price && (
                         <span className="text-gray-400 line-through text-[10px] md:text-xs">৳ {original.toLocaleString('bn-BD')}</span>
                      )}
                    </div>
                    
                    <div className="flex flex-col gap-2 mt-auto">
                      <Link 
                        to={`/product/${generateSlug(product.name)}/${product.id}`}
                        className="w-full py-2 md:py-3 bg-accent/10 text-brand hover:bg-accent/20 rounded-xl text-xs md:text-sm font-bold transition-all flex items-center justify-center gap-1.5"
                      >
                        বিস্তারিত
                      </Link>

                      {inCart ? (
                        <Link 
                          to="/checkout"
                          className="w-full py-2.5 bg-brand hover:bg-brand-hover text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2 text-xs md:text-sm"
                        >
                          অর্ডার করুন
                        </Link>
                      ) : (product.variations && product.variations.length > 0) ? (
                        <Link 
                          to={`/product/${generateSlug(product.name)}/${product.id}`}
                          className="w-full py-2.5 bg-gray-100 hover:bg-accent hover:text-gray-900 text-gray-800 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2 text-xs md:text-sm"
                        >
                          অপশন দেখুন
                        </Link>
                      ) : (
                        <button 
                          onClick={() => {
                            addToCart({ id: product.id, name: product.name, price: product.price, image: product.image, freeDelivery: product.freeDelivery || false, customBkashDiscount: product.customBkashDiscount || 0 });
                            navigate('/checkout');
                          }}
                          className="w-full py-2.5 bg-brand hover:bg-brand-hover text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2 text-xs md:text-sm"
                        >
                          অর্ডার করুন
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
