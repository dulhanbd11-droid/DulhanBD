/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingBag, Truck, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { formatImageUrl } from '../utils/formatImage';
import { generateSlug } from '../utils/slugify';

interface ProductCardProps {
  product: any;
  compact?: boolean;
}

export const isProductOutOfStock = (product: any): boolean => {
  if (!product) return true;
  if (product.inStock === false) return true;
  if (typeof product.stock === 'number' && product.stock <= 0) return true;
  return false;
};

export const ProductCard: React.FC<ProductCardProps> = ({ product, compact = false }) => {
  const navigate = useNavigate();
  const { addToCart, cart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  const outOfStock = isProductOutOfStock(product);
  const price = Number(product.price || 0);
  const originalPrice = Number(product.originalPrice || product.original_price || 0);
  const hasDiscount = originalPrice > price && price > 0;
  const discountPct = hasDiscount ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

  const hasVariations =
    (Array.isArray(product.variations) && product.variations.length > 0) ||
    (product.variationType && product.variationType !== 'none') ||
    (product.variation_type && product.variation_type !== 'none');

  const inCart = cart.some((item) => item.id === product.id);
  const wishlisted = isInWishlist(product.id);
  const productUrl = `/product/${generateSlug(product.name)}/${product.id}`;

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist({
      id: product.id,
      name: product.name,
      price,
      originalPrice,
      image: product.image,
      category: product.category,
      stock: product.stock,
      inStock: product.inStock,
      freeDelivery: product.freeDelivery,
      customBkashDiscount: product.customBkashDiscount,
      variations: product.variations,
    });
  };

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    addToCart({
      id: product.id,
      name: product.name,
      price,
      image: product.image,
      freeDelivery: product.freeDelivery || false,
      customBkashDiscount: product.customBkashDiscount || 0,
    });
  };

  return (
    <div className="bg-surface rounded-lg border border-border-subtle hover:border-brand/40 transition-colors flex flex-col h-full overflow-hidden group">
      {/* Product Image */}
      <Link to={productUrl} className="relative aspect-[4/3] w-full overflow-hidden bg-canvas block">
        {product.image ? (
          <img
            src={formatImageUrl(product.image)}
            alt={product.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
              outOfStock ? 'opacity-65 grayscale-[30%]' : ''
            }`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-accent text-muted">
            <ShoppingBag size={28} />
          </div>
        )}

        {/* Top-left Status / Discount Badge (max 1 clean tag) */}
        <div className="absolute top-2 left-2 flex flex-col gap-1 z-10">
          {outOfStock ? (
            <span className="bg-ink text-white px-2 py-0.5 rounded-sm text-[11px] font-semibold tracking-tight tabular-nums">
              স্টক আউট
            </span>
          ) : hasDiscount ? (
            <span className="bg-terracotta text-white px-2 py-0.5 rounded-sm text-[11px] font-semibold tracking-tight tabular-nums">
              -{discountPct}% ছাড়
            </span>
          ) : product.badge ? (
            <span className="bg-brand text-white px-2 py-0.5 rounded-sm text-[11px] font-semibold tracking-tight">
              {product.badge}
            </span>
          ) : null}
        </div>

        {/* Top-right Wishlist Heart Toggle */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={wishlisted ? 'উইশলিস্ট থেকে সরান' : 'উইশলিস্টে রাখুন'}
          className={`absolute top-2 right-2 z-10 w-8 h-8 rounded-md flex items-center justify-center border transition-colors ${
            wishlisted
              ? 'bg-terracotta text-white border-terracotta'
              : 'bg-surface/95 text-muted border-border-subtle hover:text-terracotta'
          }`}
        >
          <Heart size={15} className={wishlisted ? 'fill-current' : ''} />
        </button>
      </Link>

      {/* Card Body */}
      <div className={`${compact ? 'p-3' : 'p-3.5 sm:p-4'} flex flex-col flex-grow`}>
        {/* Category & Sub-Category Label (Unboxed) */}
        <div className="text-[11px] font-medium text-muted truncate mb-1">
          {product.subCategory
            ? `${product.category || 'Winter Collection'} · ${product.subCategory}`
            : product.category || 'Winter Collection'}
        </div>

        {/* Title (2-line clamp) */}
        <Link
          to={productUrl}
          className="text-sm sm:text-[15px] font-semibold text-ink hover:text-brand transition-colors line-clamp-2 leading-snug mb-2 min-h-[2.4rem]"
        >
          {product.name}
        </Link>

        {/* Rating + Free Delivery */}
        <div className="flex items-center justify-between gap-2 text-[11px] mb-2.5">
          <div className="flex items-center gap-1 text-gold font-semibold tabular-nums">
            <span>{'★'.repeat(Math.max(1, Math.min(5, Math.floor(product.rating || 5))))}</span>
            <span className="text-muted font-normal">({Number(product.rating || 5).toFixed(1)})</span>
          </div>
          {product.freeDelivery && !outOfStock && (
            <span className="inline-flex items-center gap-1 text-brand font-medium whitespace-nowrap">
              <Truck size={12} /> ফ্রি ডেলিভারি
            </span>
          )}
        </div>

        {/* Price */}
        <div className="flex items-baseline gap-2 mb-3 mt-auto tabular-nums">
          <span className="text-base sm:text-lg font-bold text-ink">
            ৳{price.toLocaleString('en-US')}
          </span>
          {hasDiscount && (
            <span className="text-xs text-muted line-through">
              ৳{originalPrice.toLocaleString('en-US')}
            </span>
          )}
        </div>

        {/* Smart CTA */}
        {outOfStock ? (
          <button
            type="button"
            disabled
            className="w-full py-2 px-3 rounded-md text-xs sm:text-sm font-semibold bg-canvas text-muted border border-border-subtle cursor-not-allowed"
          >
            স্টক শেষ
          </button>
        ) : inCart ? (
          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full py-2 px-3 rounded-md text-xs sm:text-sm font-semibold bg-brand hover:bg-brand-hover text-white transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            অর্ডার করুন <ArrowRight size={14} />
          </button>
        ) : hasVariations ? (
          <Link
            to={productUrl}
            className="w-full py-2 px-3 rounded-md text-xs sm:text-sm font-semibold bg-accent hover:bg-accent-hover text-brand transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            অপশন দেখুন
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleQuickAdd}
            className="w-full py-2 px-3 rounded-md text-xs sm:text-sm font-semibold bg-brand hover:bg-brand-hover text-white transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <ShoppingBag size={14} /> কার্টে নিন
          </button>
        )}
      </div>
    </div>
  );
};
