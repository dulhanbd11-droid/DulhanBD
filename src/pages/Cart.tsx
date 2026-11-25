import React from 'react';
import { useCart } from '../context/CartContext';
import { useData } from '../context/DataContext';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag } from 'lucide-react';
import SEO from '../components/SEO';
import { formatImageUrl } from '../utils/formatImage';
import { isProductOutOfStock } from '../components/ProductCard';

export default function Cart() {
  const { cart, updateQuantity, removeFromCart, cartTotal } = useCart();
  const { siteSettings, getProductById } = useData();
  const navigate = useNavigate();

  const bkashDiscountPct = siteSettings.bkashDiscountPercentage ?? 10;

  if (cart.length === 0) {
    return (
      <div className="py-24 px-4 text-center text-ink max-w-md mx-auto">
        <SEO title="Cart - Dulhan BD" url="https://dulhanbd.com/cart" noindex={true} />
        <div className="w-16 h-16 bg-accent text-brand rounded-lg flex items-center justify-center mx-auto mb-4">
          <ShoppingBag size={28} />
        </div>
        <h2 className="text-xl font-bold mb-2">আপনার শপিং কার্ট খালি</h2>
        <p className="text-sm text-muted mb-6">
          এখনো কোনো প্রোডাক্ট কার্টে যোগ করা হয়নি।
        </p>
        <Link
          to="/shop"
          className="bg-brand hover:bg-brand-hover text-white px-6 py-2.5 rounded-md text-sm font-semibold inline-flex items-center gap-2 transition-colors"
        >
          শপিং শুরু করুন <ArrowRight size={15} />
        </Link>
      </div>
    );
  }

  return (
    <div className="py-8 sm:py-12 px-3 sm:px-6 max-w-7xl mx-auto text-ink min-h-screen">
      <SEO title="Shopping Cart - Dulhan BD" url="https://dulhanbd.com/cart" noindex={true} />
      <h1 className="text-2xl sm:text-3xl font-bold mb-6">আপনার শপিং কার্ট</h1>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          {cart.map((item) => {
            const itemKey = item.variation ? `${item.id}-${item.variation}` : item.id;
            const liveProd = getProductById(item.id);
            const isOutOfStock = liveProd ? isProductOutOfStock(liveProd) : false;

            return (
              <div
                key={itemKey}
                className="flex gap-3.5 p-4 bg-surface rounded-lg border border-border-subtle"
              >
                <img
                  src={formatImageUrl(item.image)}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-md object-cover border border-border-soft shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="font-bold text-sm sm:text-base text-ink line-clamp-2">
                        {item.name}
                      </h3>
                      {item.variation && (
                        <span className="inline-block text-xs text-brand font-medium mt-0.5">
                          {item.variation}
                        </span>
                      )}
                      {isOutOfStock && (
                        <span className="inline-block ml-2 text-[11px] font-semibold text-terracotta">
                          (স্টক আউট — অনুগ্রহ করে সরিয়ে নিন)
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id, item.variation)}
                      aria-label="কার্ট থেকে সরান"
                      className="text-muted hover:text-terracotta transition-colors p-1 shrink-0"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <div className="text-brand font-bold text-sm mt-1 tabular-nums">
                    ৳{Number(item.price || 0).toLocaleString('en-US')}
                  </div>

                  <div className="flex items-center justify-between gap-4 mt-3">
                    <div className="flex items-center bg-canvas rounded-md border border-border-subtle">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.qty - 1, item.variation)}
                        className="p-2 hover:text-brand text-ink"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center font-bold text-xs sm:text-sm tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.qty + 1, item.variation)}
                        className="p-2 hover:text-brand text-ink"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <div className="text-sm font-bold text-ink tabular-nums">
                      মোট: ৳{(item.price * item.qty).toLocaleString('en-US')}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-surface p-5 sm:p-6 rounded-lg border border-border-subtle h-fit sticky top-24">
          <h3 className="text-lg font-bold mb-4 pb-3 border-b border-border-soft text-ink">
            অর্ডার সামারি
          </h3>
          <div className="space-y-3 mb-5 text-sm">
            <div className="flex justify-between text-muted">
              <span>সাবটোটাল</span>
              <span className="text-ink font-semibold tabular-nums">
                ৳{cartTotal.toLocaleString('en-US')}
              </span>
            </div>
            <div className="text-xs text-brand bg-accent p-3 rounded-md border border-border-subtle tabular-nums">
              বিকাশ পেমেন্টে {bkashDiscountPct}% ডিসকাউন্ট পাবেন চেকআউট পেজে!
            </div>
          </div>

          <div className="border-t border-border-subtle pt-4 mb-6">
            <div className="flex justify-between font-bold text-lg text-ink tabular-nums">
              <span>সর্বমোট</span>
              <span className="text-brand">৳{cartTotal.toLocaleString('en-US')}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full bg-brand hover:bg-brand-hover text-white py-3.5 px-5 rounded-md font-bold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <span>চেকআউট পেজে যান</span>
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
