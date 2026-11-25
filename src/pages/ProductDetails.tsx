/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { db } from '../firebase';
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  limit,
  getDocs,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import {
  ShoppingBag,
  Heart,
  Share2,
  Truck,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Minus,
  Plus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import SEO from '../components/SEO';
import { ProductCard, isProductOutOfStock } from '../components/ProductCard';
import { formatImageUrl } from '../utils/formatImage';
import { generateEnglishSlug, getProductPath } from '../utils/slugify';
import {
  parseVariationOption,
  calculateAdjustedPrice,
  getOptionImage,
  resolveVariationImage,
  findVariationsMatchingImage,
  collectProductImages,
  ProductVariation,
} from '../utils/variationUtils';

export default function ProductDetails() {
  const { slugOrId, id: legacyId } = useParams<{
    slugOrId?: string;
    legacySlug?: string;
    id?: string;
  }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { addToCart, cart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { user } = useAuth();
  const { products, getProductBySlugOrId, siteSettings } = useData();

  const lookupKey = (legacyId || slugOrId || '').trim();
  const cachedProd = lookupKey ? getProductBySlugOrId(lookupKey) : null;
  const [product, setProduct] = useState<any>(cachedProd);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(!cachedProd);
  const [activeImage, setActiveImage] = useState<string>(cachedProd?.image || '');
  const [selectedVariations, setSelectedVariations] = useState<Record<string, string>>({});
  const [descExpanded, setDescExpanded] = useState(false);

  const [reviews, setReviews] = useState<any[]>([]);
  const [newReviewText, setNewReviewText] = useState('');
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [submittingReview, setSubmittingReview] = useState(false);

  const whatsappNumber = siteSettings.whatsappNumber || '01837639776';

  useEffect(() => {
    setSelectedVariations({});
    setQty(1);
    setDescExpanded(false);
    if (cachedProd) {
      setProduct(cachedProd);
      setActiveImage(cachedProd.image || '');
      setLoading(false);
    } else {
      setLoading(true);
    }
  }, [lookupKey, cachedProd?.id]);

  // Redirect legacy URLs (/product/:slug/:id, /product/:id, uppercase slugs, or old renamed slugs) to clean /product/:slug
  useEffect(() => {
    if (!product?.slug) return;
    const expectedPath = `/product/${product.slug}`;
    if (location.pathname !== expectedPath) {
      navigate(`${expectedPath}${location.search}`, { replace: true });
    }
  }, [product?.slug, location.pathname, location.search, navigate]);

  useEffect(() => {
    let mounted = true;
    const fetchProduct = async () => {
      try {
        if (!lookupKey) {
          if (mounted) setLoading(false);
          return;
        }

        let docSnap: any = null;

        if (legacyId) {
          const snap = await getDoc(doc(db, 'products', legacyId));
          if (snap.exists()) docSnap = snap;
        } else {
          const normalized = lookupKey.toLowerCase();
          // 1. Query by canonical slug
          const qSlug = query(
            collection(db, 'products'),
            where('slug', '==', normalized),
            limit(1)
          );
          const slugSnap = await getDocs(qSlug);
          if (!slugSnap.empty) {
            docSnap = slugSnap.docs[0];
          } else {
            // 2. Query by legacySlugs (renamed products)
            const qLegacy = query(
              collection(db, 'products'),
              where('legacySlugs', 'array-contains', normalized),
              limit(1)
            );
            const legacySnap = await getDocs(qLegacy);
            if (!legacySnap.empty) {
              docSnap = legacySnap.docs[0];
            } else {
              // 3. Fallback: direct Firestore Document ID lookup
              const idSnap = await getDoc(doc(db, 'products', lookupKey));
              if (idSnap.exists()) {
                docSnap = idSnap;
              }
            }
          }
        }

        if (!mounted) return;

        if (docSnap && docSnap.exists()) {
          const fetchedProduct: any = { id: docSnap.id, ...docSnap.data() };
          setProduct(fetchedProduct);
          setActiveImage((prev) => prev || fetchedProduct.image || '');

          import('../utils/tracking').then(({ trackPixelEvent }) => {
            trackPixelEvent('ViewContent', {
              content_name: fetchedProduct.name,
              content_ids: [fetchedProduct.id],
              content_type: 'product',
              value: Number(fetchedProduct.price || 0),
              currency: 'BDT',
            });
          });
        } else if (!cachedProd) {
          setProduct(null);
        }
      } catch (error) {
        console.error('Error fetching product:', error);
        if (!cachedProd) {
          toast.error('প্রোডাক্ট লোড করতে সমস্যা হয়েছে');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchProduct();
    return () => {
      mounted = false;
    };
  }, [lookupKey, legacyId]);

  const resolvedProductId = product?.id;
  useEffect(() => {
    let mounted = true;
    const fetchReviews = async () => {
      if (!resolvedProductId) return;
      try {
        const q = query(
          collection(db, 'product_reviews'),
          where('productId', '==', resolvedProductId)
        );
        const snapshot = await getDocs(q);
        if (!mounted) return;
        const docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        docs.sort((a: any, b: any) => {
          const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
          const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
          return timeB - timeA;
        });
        setReviews(docs);
      } catch (error) {
        console.error('Failed to fetch product reviews:', error);
      }
    };

    fetchReviews();
    return () => {
      mounted = false;
    };
  }, [resolvedProductId]);

  const productVariations: ProductVariation[] = useMemo(() => {
    if (!product) return [];
    if (Array.isArray(product.variations) && product.variations.length > 0) {
      return product.variations;
    }
    if (product.variationType && product.variationType !== 'none') {
      return [
        {
          name:
            product.variationType === 'size'
              ? 'Size'
              : product.variationType === 'age'
              ? 'Style'
              : product.variationType,
          options: product.availableVariations || [],
        },
      ];
    }
    return [];
  }, [product]);

  const defaultVars = useMemo(() => {
    const map: Record<string, string> = {};
    productVariations.forEach((v) => {
      if (!Array.isArray(v.options) || v.options.length === 0) return;
      let lowestOptionStr = v.options[0];
      let lowestAmount = Infinity;
      v.options.forEach((opt: string) => {
        const parsed = parseVariationOption(opt);
        if (parsed.priceDiff < lowestAmount) {
          lowestAmount = parsed.priceDiff;
          lowestOptionStr = opt;
        }
      });
      map[v.name] = lowestOptionStr || v.options[0];
    });
    return map;
  }, [productVariations]);

  const activeVariations = useMemo(
    () => ({ ...defaultVars, ...selectedVariations }),
    [defaultVars, selectedVariations]
  );

  const galleryImages = useMemo(
    () => collectProductImages(product?.image, product?.gallery, productVariations),
    [product?.image, product?.gallery, productVariations]
  );

  const resolvedVariationImage = useMemo(
    () => resolveVariationImage(productVariations, activeVariations, product?.image || ''),
    [productVariations, activeVariations, product?.image]
  );

  useEffect(() => {
    if (!product) return;
    if (Object.keys(selectedVariations).length === 0 && resolvedVariationImage) {
      setActiveImage(resolvedVariationImage);
    }
  }, [product?.id, resolvedVariationImage]);

  const handleSelectVariation = (variationName: string, option: string) => {
    const nextVariations = { ...activeVariations, [variationName]: option };
    setSelectedVariations((prev) => ({ ...prev, [variationName]: option }));

    const group = productVariations.find((v) => v.name === variationName);
    const directImg = getOptionImage(group, option);
    if (directImg) {
      setActiveImage(directImg);
    } else {
      const nextResolved = resolveVariationImage(
        productVariations,
        nextVariations,
        product?.image || ''
      );
      if (nextResolved) setActiveImage(nextResolved);
    }
  };

  const handleSelectGalleryImage = (imgUrl: string) => {
    const formatted = formatImageUrl(imgUrl);
    setActiveImage(formatted);
    const matched = findVariationsMatchingImage(productVariations, formatted);
    if (Object.keys(matched).length > 0) {
      setSelectedVariations((prev) => ({ ...prev, ...matched }));
    }
  };

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const currentCat = String(product.category || '').toLowerCase();
    return products
      .filter((p) => {
        if (p.id === product.id) return false;
        if (isProductOutOfStock(p)) return false;
        const pCat = String(p.category || '').toLowerCase();
        return pCat === currentCat || pCat.includes(currentCat) || currentCat.includes(pCat);
      })
      .slice(0, 4);
  }, [products, product]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('প্রোডাক্ট লিংক কপি করা হয়েছে!');
  };

  if (loading) {
    return (
      <div className="py-12 px-4 max-w-7xl mx-auto">
        <div className="bg-surface rounded-lg border border-border-subtle p-6 grid md:grid-cols-2 gap-8">
          <div className="aspect-square bg-border-soft animate-pulse rounded-md" />
          <div className="space-y-4">
            <div className="h-4 w-24 bg-border-soft animate-pulse rounded-sm" />
            <div className="h-8 w-3/4 bg-border-soft animate-pulse rounded-sm" />
            <div className="h-8 w-32 bg-border-soft animate-pulse rounded-sm" />
            <div className="h-24 w-full bg-border-soft animate-pulse rounded-md" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="py-20 px-4 text-center max-w-md mx-auto">
        <SEO
          title="প্রোডাক্টটি পাওয়া যায়নি - Dulhan BD"
          description="আপনি যে প্রোডাক্টটি খুঁজছেন তা পাওয়া যায়নি।"
          noindex={true}
        />
        <ShoppingBag className="mx-auto text-muted mb-3" size={44} />
        <h1 className="text-xl font-bold text-ink mb-2">প্রোডাক্টটি পাওয়া যায়নি</h1>
        <p className="text-sm text-muted mb-5">সম্ভবত প্রোডাক্টটি স্টোর থেকে সরানো হয়েছে।</p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand text-white rounded-md text-sm font-semibold hover:bg-brand-hover"
        >
          শপে ফিরে যান
        </Link>
      </div>
    );
  }

  const outOfStock = isProductOutOfStock(product);
  const basePrice = Number(product.price || 0);
  const original = Number(product.originalPrice || product.original_price || basePrice);
  const selectedOptionsList = Object.values(activeVariations) as string[];
  const finalPrice =
    calculateAdjustedPrice(basePrice, selectedOptionsList, productVariations) || basePrice;
  const hasDiscount = original > basePrice;
  const finalOriginalPrice = hasDiscount
    ? calculateAdjustedPrice(original, selectedOptionsList, productVariations)
    : original;

  const variationsString =
    Object.keys(activeVariations).length > 0
      ? Object.entries(activeVariations)
          .map(([k, v]) => `${k}: ${parseVariationOption(v).label}`)
          .join(', ')
      : undefined;

  const inCart = cart.some(
    (item) =>
      item.id === product.id &&
      (item.variation === variationsString || (!item.variation && !variationsString))
  );

  const wishlisted = isInWishlist(product.id);
  const canonicalUrl = `https://dulhanbd.com${
    product.slug
      ? getProductPath(product)
      : `/product/${generateEnglishSlug(product.name, 'product')}`
  }`;

  const variantOrderImage =
    resolvedVariationImage || activeImage || formatImageUrl(product.image);

  const handleAddToCart = (shouldRedirect = false) => {
    if (outOfStock) {
      toast.error('দুঃখিত, এই প্রোডাক্টটি বর্তমানে স্টকে নেই');
      return;
    }

    if (productVariations.length > 0) {
      const missing = productVariations.find((v: any) => !activeVariations[v.name]);
      if (missing) {
        toast.error(`অনুগ্রহ করে ${missing.name} নির্বাচন করুন`);
        return;
      }
    }

    addToCart(
      {
        id: product.id,
        name: product.name,
        price: finalPrice,
        image: variantOrderImage,
        variation: variationsString,
        freeDelivery: product.freeDelivery || false,
        customBkashDiscount: product.customBkashDiscount || 0,
      },
      qty
    );

    if (shouldRedirect) {
      navigate('/checkout');
    }
  };

  const handleToggleWishlist = () => {
    toggleWishlist({
      id: product.id,
      slug: product.slug,
      name: product.name,
      price: finalPrice,
      originalPrice: finalOriginalPrice,
      image: variantOrderImage,
      category: product.category,
      stock: product.stock,
      inStock: product.inStock,
      freeDelivery: product.freeDelivery,
      customBkashDiscount: product.customBkashDiscount,
      variations: productVariations,
    });
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('রিভিউ দিতে অনুগ্রহ করে লগইন করুন');
      return;
    }
    if (!newReviewText.trim()) return toast.error('রিভিউ লিখুন');
    if (!product?.id) return;

    setSubmittingReview(true);
    try {
      await addDoc(collection(db, 'product_reviews'), {
        productId: product.id,
        userId: user.uid,
        userName: user.displayName || 'Customer',
        text: newReviewText.trim(),
        rating: newReviewRating,
        createdAt: serverTimestamp(),
      });
      toast.success('রিভিউ যুক্ত করা হয়েছে!');
      setNewReviewText('');
      setNewReviewRating(5);

      const q = query(
        collection(db, 'product_reviews'),
        where('productId', '==', product.id)
      );
      const snapshot = await getDocs(q);
      const docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      docs.sort((a: any, b: any) => {
        const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : Date.now();
        const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : Date.now();
        return timeB - timeA;
      });
      setReviews(docs);
    } catch (err: any) {
      console.error('Add review error:', err);
      toast.error('রিভিউ দিতে সমস্যা হয়েছে');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleWhatsAppOrder = () => {
    if (outOfStock) {
      toast.error('প্রোডাক্টটি স্টকে নেই');
      return;
    }
    const text = `আসসালামু আলাইকুম! আমি এই প্রোডাক্টটি অর্ডার করতে চাই:
📦 *${product.name}*
${variationsString ? `🎨 অপশন: ${variationsString}\n` : ''}💰 মূল্য: ৳${finalPrice} (পরিমাণ: ${qty})
🔗 লিংক: ${window.location.href}`;

    const cleanNum = (whatsappNumber || '01837639776').replace(/\D/g, '');
    const formattedNum = cleanNum.startsWith('88')
      ? cleanNum
      : cleanNum.startsWith('0')
      ? `88${cleanNum}`
      : `880${cleanNum}`;
    window.open(`https://wa.me/${formattedNum}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const rawDescription =
    product.description ||
    'প্রিমিয়াম কোয়ালিটির ফ্যাশন ও লাইফস্টাইল পণ্য। নিখুঁত ফিনিশিং, আরামদায়ক ব্যবহার এবং দীর্ঘস্থায়ী মানের নিশ্চয়তা।';
  const plainDescLength = rawDescription.replace(/<[^>]+>/g, '').length;
  const needsCollapse = plainDescLength > 260;

  const cleanPlainDesc = rawDescription.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const avgReviewRating =
    reviews.length > 0
      ? Number(
          (
            reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviews.length
          ).toFixed(1)
        )
      : Number(product.rating || 5);

  const productSchema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: galleryImages.length > 0 ? galleryImages : [formatImageUrl(product.image)],
    description: cleanPlainDesc,
    sku: product.id,
    url: canonicalUrl,
    brand: { '@type': 'Brand', name: 'Dulhan BD' },
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'BDT',
      price: finalPrice,
      availability: outOfStock
        ? 'https://schema.org/OutOfStock'
        : 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@type': 'Organization',
        name: 'Dulhan BD',
      },
    },
  };

  if (reviews.length > 0) {
    productSchema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: avgReviewRating,
      reviewCount: reviews.length,
    };
    productSchema.review = reviews.slice(0, 5).map((r) => ({
      '@type': 'Review',
      author: { '@type': 'Person', name: r.userName || 'Customer' },
      reviewRating: {
        '@type': 'Rating',
        ratingValue: Number(r.rating || 5),
        bestRating: 5,
      },
      reviewBody: r.text || '',
    }));
  }

  const breadcrumbSchema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'হোম',
        item: 'https://dulhanbd.com/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'সব প্রোডাক্ট',
        item: 'https://dulhanbd.com/shop',
      },
      ...(product.category
        ? [
            {
              '@type': 'ListItem',
              position: 3,
              name: product.category,
              item: `https://dulhanbd.com/shop?category=${encodeURIComponent(product.category)}`,
            },
            {
              '@type': 'ListItem',
              position: 4,
              name: product.name,
              item: canonicalUrl,
            },
          ]
        : [
            {
              '@type': 'ListItem',
              position: 3,
              name: product.name,
              item: canonicalUrl,
            },
          ]),
    ],
  };

  return (
    <div className="py-5 sm:py-10 px-3 sm:px-6 max-w-7xl mx-auto min-h-screen text-ink">
      <SEO
        title={product.name}
        description={cleanPlainDesc.slice(0, 160)}
        type="product"
        image={formatImageUrl(product.image)}
        url={canonicalUrl}
        jsonLd={[productSchema, breadcrumbSchema]}
      />

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-muted mb-4 overflow-x-auto whitespace-nowrap">
        <Link to="/" className="hover:text-brand">
          হোম
        </Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-brand">
          সব প্রোডাক্ট
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link
              to={`/shop?category=${encodeURIComponent(product.category)}`}
              className="hover:text-brand"
            >
              {product.category}
            </Link>
          </>
        )}
      </nav>

      {/* Main Product Container */}
      <div className="bg-surface rounded-lg border border-border-subtle overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Product Gallery */}
        <div className="lg:col-span-6 bg-canvas border-b lg:border-b-0 lg:border-r border-border-subtle flex flex-col">
          <div className="relative aspect-square overflow-hidden bg-surface flex items-center justify-center">
            <img
              src={formatImageUrl(activeImage || product.image)}
              alt={product.name}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${outOfStock ? 'opacity-70 grayscale-[25%]' : ''}`}
            />
            {outOfStock ? (
              <span className="absolute top-3 left-3 bg-ink text-white px-2.5 py-1 rounded-sm text-xs font-semibold">
                স্টক আউট
              </span>
            ) : product.badge ? (
              <span className="absolute top-3 left-3 bg-brand text-white px-2.5 py-1 rounded-sm text-xs font-semibold">
                {product.badge}
              </span>
            ) : null}
          </div>

          {galleryImages.length > 1 && (
            <div className="p-3 flex gap-2.5 overflow-x-auto bg-surface border-t border-border-soft no-scrollbar">
              {galleryImages.map((imgUrl: string, idx: number) => {
                const isActiveThumb =
                  formatImageUrl(activeImage || product.image) === imgUrl;
                return (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => handleSelectGalleryImage(imgUrl)}
                    className={`w-16 h-16 sm:w-20 sm:h-20 rounded-md overflow-hidden border-2 shrink-0 transition-colors ${
                      isActiveThumb
                        ? 'border-brand ring-1 ring-brand/25'
                        : 'border-border-subtle hover:border-brand/50'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.name} ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}

          {/* Mobile Quick-Action Bar Directly Below Product Image */}
          <div className="lg:hidden bg-surface border-t border-border-subtle p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2 tabular-nums">
                <span className="text-xl font-bold text-ink">
                  ৳{finalPrice.toLocaleString('en-US')}
                </span>
                {finalPrice < finalOriginalPrice && (
                  <span className="text-xs text-muted line-through">
                    ৳{finalOriginalPrice.toLocaleString('en-US')}
                  </span>
                )}
              </div>
              <span
                className={`text-xs font-semibold px-2 py-0.5 rounded-sm tabular-nums ${
                  outOfStock
                    ? 'bg-terracotta/10 text-terracotta'
                    : 'bg-accent text-brand'
                }`}
              >
                {outOfStock
                  ? 'স্টক আউট'
                  : `স্টকে আছে${typeof product.stock === 'number' ? ` (${product.stock})` : ''}`}
              </span>
            </div>

            {!outOfStock && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAddToCart(false)}
                  className="flex-1 py-2.5 px-3 rounded-md bg-accent hover:bg-accent-hover text-brand text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <ShoppingBag size={15} /> কার্টে নিন
                </button>
                <button
                  type="button"
                  onClick={() => handleAddToCart(true)}
                  className="flex-1 py-2.5 px-3 rounded-md bg-brand hover:bg-brand-hover text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  অর্ডার করুন <ArrowRight size={14} />
                </button>
                <button
                  type="button"
                  onClick={handleToggleWishlist}
                  aria-label="উইশলিস্ট"
                  className={`p-2.5 rounded-md border ${
                    wishlisted
                      ? 'bg-terracotta text-white border-terracotta'
                      : 'bg-canvas text-ink border-border-subtle'
                  }`}
                >
                  <Heart size={16} className={wishlisted ? 'fill-current' : ''} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Info, Variations & Purchase Controls */}
        <div className="lg:col-span-6 p-5 sm:p-8 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-2">
            <span className="text-xs font-semibold text-brand uppercase tracking-wider">
              {product.category || 'Fashion'}
            </span>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border-subtle bg-canvas hover:border-brand/40 text-xs font-medium text-muted hover:text-brand transition-colors"
            >
              <Share2 size={14} /> শেয়ার করুন
            </button>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-ink leading-snug mb-3">
            {product.name}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm mb-5 pb-4 border-b border-border-soft">
            <div className="flex items-center gap-1.5 text-gold font-semibold tabular-nums">
              <span>{'★'.repeat(Math.max(1, Math.min(5, Math.floor(product.rating || 5))))}</span>
              <span className="text-muted font-normal">
                ({reviews.length > 0 ? `${reviews.length} টি রিভিউ` : 'ভেরিফায়েড কোয়ালিটি'})
              </span>
            </div>
            <span
              className={`font-semibold tabular-nums ${
                outOfStock ? 'text-terracotta' : 'text-brand'
              }`}
            >
              {outOfStock
                ? 'বর্তমানে স্টক আউট'
                : `স্টকে আছে (${product.stock ?? 'পর্যাপ্ত'})`}
            </span>
          </div>

          {/* Price */}
          <div className="flex flex-wrap items-baseline gap-3 mb-6 tabular-nums">
            <span className="text-3xl font-bold text-ink">
              ৳{finalPrice.toLocaleString('en-US')}
            </span>
            {finalPrice < finalOriginalPrice && (
              <>
                <span className="text-base text-muted line-through">
                  ৳{finalOriginalPrice.toLocaleString('en-US')}
                </span>
                <span className="bg-terracotta text-white px-2 py-0.5 rounded-sm text-xs font-semibold">
                  {Math.round(((finalOriginalPrice - finalPrice) / finalOriginalPrice) * 100)}% ছাড়
                </span>
              </>
            )}
          </div>

          {/* Style / Color / Size Variations */}
          {productVariations.length > 0 && (
            <div className="mb-6 space-y-4">
              {productVariations.map((v, idx: number) => (
                <div key={idx}>
                  <label className="block text-xs sm:text-sm font-bold text-ink mb-2">
                    {v.name} নির্বাচন করুন <span className="text-terracotta">*</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {v.options.map((option: string) => {
                      const parsedOpt = parseVariationOption(option);
                      const isSelected = activeVariations[v.name] === option;
                      const optImg = getOptionImage(v, option);
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => handleSelectVariation(v.name, option)}
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-md border text-xs sm:text-sm font-semibold transition-colors tabular-nums ${
                            isSelected
                              ? 'border-brand bg-accent text-brand'
                              : 'border-border-subtle bg-surface text-ink hover:border-brand/40'
                          }`}
                        >
                          {optImg && (
                            <img
                              src={optImg}
                              alt={parsedOpt.label}
                              referrerPolicy="no-referrer"
                              className="w-6 h-6 rounded-sm object-cover border border-border-soft shrink-0"
                            />
                          )}
                          <span>{parsedOpt.label}</span>
                          {parsedOpt.priceDiff !== 0 && (
                            <span className="text-[11px] opacity-80">
                              ({parsedOpt.priceDiff > 0 ? '+' : ''}৳{parsedOpt.priceDiff})
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Desktop / Main CTA Bar */}
          <div className="flex flex-wrap items-center gap-3 mb-6">
            {!outOfStock && !inCart && (
              <div className="flex items-center bg-canvas rounded-md border border-border-subtle">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-11 flex items-center justify-center text-ink hover:text-brand"
                >
                  <Minus size={16} />
                </button>
                <span className="w-10 text-center font-bold text-sm tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="w-10 h-11 flex items-center justify-center text-ink hover:text-brand"
                >
                  <Plus size={16} />
                </button>
              </div>
            )}

            {outOfStock ? (
              <button
                type="button"
                disabled
                className="flex-1 py-3 px-5 rounded-md bg-canvas text-muted border border-border-subtle font-bold text-sm cursor-not-allowed"
              >
                বর্তমানে স্টক আউট — অর্ডার করা যাচ্ছে না
              </button>
            ) : inCart ? (
              <Link
                to="/checkout"
                className="flex-1 bg-brand hover:bg-brand-hover text-white rounded-md font-bold text-sm flex items-center justify-center gap-2 px-6 py-3 transition-colors"
              >
                চেকআউট পেজে যান <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleAddToCart(false)}
                  className="flex-1 bg-accent hover:bg-accent-hover text-brand rounded-md font-bold text-sm flex items-center justify-center gap-2 px-5 py-3 transition-colors whitespace-nowrap"
                >
                  <ShoppingBag size={17} /> কার্টে যোগ করুন
                </button>
                <button
                  type="button"
                  onClick={() => handleAddToCart(true)}
                  className="flex-1 bg-brand hover:bg-brand-hover text-white rounded-md font-bold text-sm flex items-center justify-center gap-2 px-5 py-3 transition-colors whitespace-nowrap"
                >
                  অর্ডার করুন <ArrowRight size={16} />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleToggleWishlist}
              aria-label="উইশলিস্ট"
              className={`w-11 h-11 rounded-md border flex items-center justify-center transition-colors ${
                wishlisted
                  ? 'bg-terracotta text-white border-terracotta'
                  : 'bg-canvas border-border-subtle text-muted hover:text-terracotta'
              }`}
            >
              <Heart size={19} className={wishlisted ? 'fill-current' : ''} />
            </button>
          </div>

          {/* WhatsApp Direct Order */}
          {!outOfStock && (
            <button
              type="button"
              onClick={handleWhatsAppOrder}
              className="w-full mb-6 bg-[#25D366] hover:bg-[#1EB958] text-white rounded-md font-bold text-sm flex items-center justify-center gap-2 py-3 px-5 transition-colors"
            >
              <span>WhatsApp-এ সরাসরি অর্ডার করুন</span>
            </button>
          )}

          {/* Delivery & Payment Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-md bg-canvas border border-border-subtle text-xs mb-6">
            <div className="flex items-center gap-2.5">
              <Truck size={16} className="text-brand shrink-0" />
              <span>
                {product.freeDelivery
                  ? 'এই প্রোডাক্টে সারা দেশে ফ্রি ডেলিভারি'
                  : '২-৩ দিনের মধ্যে সারা দেশে হোম ডেলিভারি'}
              </span>
            </div>
            <div className="flex items-center gap-2.5 tabular-nums">
              <ShieldCheck size={16} className="text-terracotta shrink-0" />
              <span>
                বিকাশে পেমেন্টে{' '}
                {product.customBkashDiscount > 0
                  ? product.customBkashDiscount
                  : siteSettings.bkashDiscountPercentage ?? 10}
                % ছাড় ও ক্যাশ অন ডেলিভারি
              </span>
            </div>
          </div>

          {/* Collapsible Description */}
          <div className="border-t border-border-soft pt-5 mt-auto">
            <h2 className="text-sm font-bold text-ink mb-2">প্রোডাক্টের বিস্তারিত বিবরণ</h2>
            <div
              className={`prose prose-sm max-w-none text-muted leading-relaxed overflow-hidden transition-all ${
                needsCollapse && !descExpanded ? 'max-h-36 relative' : ''
              }`}
            >
              <div dangerouslySetInnerHTML={{ __html: rawDescription }} />
              {needsCollapse && !descExpanded && (
                <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-surface to-transparent" />
              )}
            </div>
            {needsCollapse && (
              <button
                type="button"
                onClick={() => setDescExpanded((v) => !v)}
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
              >
                {descExpanded ? (
                  <>
                    সংক্ষিপ্ত করুন <ChevronUp size={14} />
                  </>
                ) : (
                  <>
                    আরও বিস্তারিত দেখুন <ChevronDown size={14} />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Product Reviews Section */}
      <section className="mt-8 bg-surface rounded-lg border border-border-subtle p-5 sm:p-8">
        <h2 className="text-xl font-bold text-ink mb-6 pb-3 border-b border-border-soft">
          কাস্টমার রিভিউ ({reviews.length})
        </h2>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-1">
            <div className="bg-canvas rounded-md p-4 border border-border-subtle">
              <h3 className="font-bold text-sm text-ink mb-3">আপনার মতামত দিন</h3>
              {user ? (
                <form onSubmit={handleAddReview} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1">রেটিং</label>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setNewReviewRating(star)}
                          className={`text-xl ${
                            newReviewRating >= star ? 'text-gold' : 'text-border-subtle'
                          }`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1">
                      রিভিউ লিখুন <span className="text-terracotta">*</span>
                    </label>
                    <textarea
                      required
                      value={newReviewText}
                      onChange={(e) => setNewReviewText(e.target.value)}
                      className="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-sm min-h-[90px] focus:outline-none focus:border-brand"
                      placeholder="প্রোডাক্টটির মান ও ব্যবহার কেমন লেগেছে..."
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="w-full bg-brand hover:bg-brand-hover text-white py-2.5 rounded-md text-xs sm:text-sm font-semibold transition-colors disabled:opacity-60"
                  >
                    {submittingReview ? 'সাবমিট হচ্ছে...' : 'রিভিউ সাবমিট করুন'}
                  </button>
                </form>
              ) : (
                <div className="text-center py-4">
                  <p className="text-xs text-muted mb-3">রিভিউ দিতে অ্যাকাউন্টে লগইন করুন</p>
                  <Link
                    to="/login"
                    className="inline-block bg-brand hover:bg-brand-hover text-white px-4 py-2 rounded-md text-xs font-semibold"
                  >
                    লগইন করুন
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            {reviews.length === 0 ? (
              <div className="text-center py-10 bg-canvas rounded-md border border-border-subtle text-xs sm:text-sm text-muted">
                এই প্রোডাক্টে এখনো কোনো রিভিউ যুক্ত হয়নি।
              </div>
            ) : (
              reviews.map((review) => (
                <div
                  key={review.id}
                  className="bg-canvas p-4 rounded-md border border-border-subtle"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <h4 className="font-bold text-sm text-ink">{review.userName}</h4>
                    <span className="text-[11px] text-muted">
                      {review.createdAt?.toDate
                        ? review.createdAt.toDate().toLocaleDateString('bn-BD')
                        : 'সাম্প্রতিক'}
                    </span>
                  </div>
                  <div className="text-gold text-xs mb-2 tabular-nums">
                    {'★'.repeat(review.rating || 5)}
                    {'☆'.repeat(Math.max(0, 5 - (review.rating || 5)))}
                  </div>
                  <p className="text-xs sm:text-sm text-ink leading-relaxed">{review.text}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related In-Stock Products From Same Category */}
      {relatedProducts.length > 0 && (
        <section className="mt-10">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg sm:text-xl font-bold text-ink">
              একই ক্যাটাগরির আরও প্রোডাক্ট
            </h2>
            <Link
              to={`/shop?category=${encodeURIComponent(product.category || '')}`}
              className="text-xs sm:text-sm font-semibold text-brand hover:underline"
            >
              সব দেখুন →
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
