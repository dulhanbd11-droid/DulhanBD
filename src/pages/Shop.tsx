/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, ShoppingBag, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { useData } from '../context/DataContext';
import SEO from '../components/SEO';
import { ProductCard, isProductOutOfStock } from '../components/ProductCard';
import { DEFAULT_CATEGORIES } from '../constants/storeDefaults';

type SortOption = 'default' | 'price_asc' | 'price_desc';

export default function Shop() {
  const { products, categories, loadingProducts } = useData();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') || '';
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [onlyInStock, setOnlyInStock] = useState(false);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null && q !== searchTerm) {
      setSearchTerm(q);
    }
  }, [searchParams]);

  const activeCategoryParam = searchParams.get('category') || searchParams.get('cat') || 'all';
  const activeFilterParam = searchParams.get('filter') || '';
  const displayCategories = categories.length > 0 ? categories : DEFAULT_CATEGORIES;

  const isWinterItem = (prodCat: string, prodSub: string, prodName: string) => {
    const text = `${prodCat} ${prodSub} ${prodName}`;
    return (
      text.includes('winter') ||
      text.includes('kashmiri') ||
      text.includes('sweater') ||
      text.includes('hoodie') ||
      text.includes('poncho') ||
      text.includes('কাশ্মীরি') ||
      text.includes('সোয়েটার') ||
      text.includes('হুডি') ||
      text.includes('পনচো') ||
      text.includes('পঞ্চো')
    );
  };

  const doesProductMatchCategory = (product: any, catSlugOrName: string) => {
    if (!catSlugOrName || catSlugOrName.toLowerCase() === 'all') return true;

    const queryLower = catSlugOrName.toLowerCase();
    const prodCat = String(product.category || '').toLowerCase().trim();
    const prodSub = String(product.subCategory || '').toLowerCase().trim();
    const prodName = String(product.name || '').toLowerCase().trim();

    // Check if query matches a parent category
    const parentCat = displayCategories.find(
      (c) => c.slug.toLowerCase() === queryLower || c.name.toLowerCase() === queryLower
    );

    if (parentCat) {
      const subNames = (parentCat.subCategories || []).map((s) => s.name.toLowerCase());
      const subSlugs = (parentCat.subCategories || []).map((s) => s.slug.toLowerCase());

      if (
        prodCat === parentCat.name.toLowerCase() ||
        prodCat === parentCat.slug.toLowerCase() ||
        subNames.includes(prodCat) ||
        subNames.includes(prodSub) ||
        subSlugs.includes(prodSub)
      ) {
        return true;
      }

      if (parentCat.slug === 'winter-collection') {
        return isWinterItem(prodCat, prodSub, prodName);
      }
      if (parentCat.slug === 'bags') {
        return prodCat.includes('bag') || prodCat.includes('backpack') || prodCat.includes('tote') || prodCat.includes('ব্যাগ');
      }
      if (parentCat.slug === 'jewelry-collection') {
        return (
          prodCat.includes('jewelry') ||
          prodCat.includes('earring') ||
          prodCat.includes('necklace') ||
          prodCat.includes('bracelet') ||
          prodCat.includes('ring') ||
          prodCat.includes('জুয়েলারি')
        );
      }
      if (parentCat.slug === 'fashion-accessories') {
        if (isWinterItem(prodCat, prodSub, prodName)) return false;
        return (
          prodCat.includes('accessor') ||
          prodCat.includes('watch') ||
          prodCat.includes('wallet') ||
          prodCat.includes('sunglass') ||
          prodCat.includes('এক্সেসরিজ')
        );
      }
      if (parentCat.slug === 'womens-fashion') {
        return prodCat.includes('women') || prodCat.includes('top') || prodCat.includes('tunic');
      }
      return false;
    }

    // Check if query matches a sub-category
    for (const c of displayCategories) {
      const subMatch = (c.subCategories || []).find(
        (s) => s.slug.toLowerCase() === queryLower || s.name.toLowerCase() === queryLower
      );
      if (subMatch) {
        const subNameLower = subMatch.name.toLowerCase();
        if (
          prodSub === subNameLower ||
          prodSub === subMatch.slug.toLowerCase() ||
          prodCat === subNameLower ||
          prodCat === subMatch.slug.toLowerCase()
        ) {
          return true;
        }
        if (subMatch.slug === 'kashmiri-sweater') {
          return prodCat.includes('sweater') || prodName.includes('kashmiri') || prodName.includes('sweater') || prodName.includes('কাশ্মীরি') || prodName.includes('সোয়েটার');
        }
        if (subMatch.slug === 'hoodie-collection') {
          return prodCat.includes('hoodie') || prodName.includes('hoodie') || prodName.includes('হুডি');
        }
        if (subMatch.slug === 'poncho-collection') {
          return prodCat.includes('poncho') || prodName.includes('poncho') || prodName.includes('পনচো') || prodName.includes('পঞ্চো');
        }
        if (subMatch.slug === 'backpacks') return prodCat.includes('backpack') || prodName.includes('backpack');
        if (subMatch.slug === 'shoulder-bags') return prodCat.includes('shoulder') || prodName.includes('shoulder');
        if (subMatch.slug === 'crossbody-bags') return prodCat.includes('crossbody') || prodName.includes('crossbody');
        if (subMatch.slug === 'handbags') return prodCat.includes('handbag') || prodCat.includes('tote') || prodName.includes('handbag');
      }
    }

    return prodCat === queryLower || prodSub === queryLower || prodCat.includes(queryLower);
  };

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    const list = products.filter((product) => {
      if (!doesProductMatchCategory(product, activeCategoryParam)) return false;
      if (onlyInStock && isProductOutOfStock(product)) return false;

      if (activeFilterParam === 'new') {
        const isNewItem =
          product.isNew ||
          String(product.badge || '').toLowerCase().includes('new') ||
          String(product.badge || '').includes('নতুন');
        if (!isNewItem) return false;
      }

      if (activeFilterParam === 'offer') {
        const orig = Number(product.originalPrice || product.original_price || 0);
        const curr = Number(product.price || 0);
        const isOfferItem =
          (orig > curr && curr > 0) ||
          String(product.badge || '').toLowerCase().includes('offer') ||
          String(product.badge || '').toLowerCase().includes('sale') ||
          String(product.badge || '').includes('ছাড়');
        if (!isOfferItem) return false;
      }

      if (q) {
        const nameMatch = String(product.name || '').toLowerCase().includes(q);
        const catMatch = String(product.category || '').toLowerCase().includes(q);
        const subMatch = String(product.subCategory || '').toLowerCase().includes(q);
        const badgeMatch = String(product.badge || '').toLowerCase().includes(q);
        if (!nameMatch && !catMatch && !subMatch && !badgeMatch) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    return list;
  }, [products, activeCategoryParam, activeFilterParam, searchTerm, sortBy, onlyInStock, displayCategories]);

  const handleCategorySelect = (slug: string) => {
    const next = new URLSearchParams(searchParams);
    next.delete('cat');
    next.delete('filter');
    if (slug === 'all') {
      next.delete('category');
    } else {
      next.set('category', slug);
    }
    setSearchParams(next);
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSortBy('default');
    setOnlyInStock(false);
    setSearchParams({});
  };

  const activeParentCategory = useMemo(() => {
    const lower = activeCategoryParam.toLowerCase();
    return displayCategories.find(
      (c) =>
        c.slug.toLowerCase() === lower ||
        c.name.toLowerCase() === lower ||
        (c.subCategories || []).some(
          (s) => s.slug.toLowerCase() === lower || s.name.toLowerCase() === lower
        )
    );
  }, [displayCategories, activeCategoryParam]);

  const activeSubCategory = useMemo(() => {
    const lower = activeCategoryParam.toLowerCase();
    for (const c of displayCategories) {
      const found = (c.subCategories || []).find(
        (s) => s.slug.toLowerCase() === lower || s.name.toLowerCase() === lower
      );
      if (found) return found;
    }
    return undefined;
  }, [displayCategories, activeCategoryParam]);

  const pageHeading = activeSubCategory
    ? activeSubCategory.name
    : activeParentCategory
    ? activeParentCategory.name
    : activeFilterParam === 'new'
    ? 'New Arrivals'
    : activeFilterParam === 'offer'
    ? 'Special Offers'
    : 'All Products';

  return (
    <div className="py-6 sm:py-8 px-3 sm:px-6 bg-canvas min-h-screen text-ink">
      <SEO
        title={`${pageHeading} - DulhanBD`}
        description="Explore Winter Collection (Kashmiri Sweater, Hoodie Collection, Poncho Collection), Bags, Fashion Accessories, Jewelry and Women's Fashion at DulhanBD."
        url={`https://dulhanbd.com/shop${activeCategoryParam !== 'all' ? `?category=${activeCategoryParam}` : ''}`}
      />

      <div className="max-w-7xl mx-auto space-y-5">
        {/* Clean Compact Toolbar */}
        <div className="bg-surface rounded-lg border border-border-subtle p-4 sm:p-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-ink">{pageHeading}</h1>
              <p className="text-xs sm:text-sm text-muted mt-0.5 tabular-nums">
                মোট {filteredProducts.length} টি প্রোডাক্ট পাওয়া গেছে
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1 sm:w-64">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="সোয়েটার, হুডি, পঞ্চো বা ব্যাগ খুঁজুন..."
                  className="w-full bg-canvas border border-border-subtle rounded-md pl-9 pr-3 py-2 text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <SlidersHorizontal size={15} className="text-muted shrink-0 hidden sm:block" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="bg-canvas border border-border-subtle rounded-md px-3 py-2 text-sm text-ink focus:outline-none focus:border-brand"
                >
                  <option value="default">ডিফল্ট সাজানো</option>
                  <option value="price_asc">দাম: কম থেকে বেশি</option>
                  <option value="price_desc">দাম: বেশি থেকে কম</option>
                </select>

                <button
                  type="button"
                  onClick={() => setOnlyInStock((v) => !v)}
                  className={`px-3 py-2 rounded-md border text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                    onlyInStock
                      ? 'bg-accent text-brand border-brand'
                      : 'bg-canvas text-ink border-border-subtle hover:border-brand/40'
                  }`}
                >
                  ইন-স্টক
                </button>

                {(activeCategoryParam !== 'all' ||
                  activeFilterParam ||
                  searchTerm ||
                  sortBy !== 'default' ||
                  onlyInStock) && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-3 py-2 rounded-md border border-border-subtle text-xs font-semibold text-terracotta hover:bg-accent/50 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <RotateCcw size={13} /> রিসেট
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Sub-category quick switch ONLY when inside a category with sub-categories */}
          {activeParentCategory?.subCategories && activeParentCategory.subCategories.length > 0 && !activeFilterParam && (
            <div className="mt-3.5 pt-3.5 border-t border-border-soft flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCategorySelect(activeParentCategory.slug)}
                className={`px-3 py-1 rounded-md text-xs font-semibold border transition-colors ${
                  activeCategoryParam.toLowerCase() === activeParentCategory.slug.toLowerCase()
                    ? 'bg-brand text-white border-brand'
                    : 'bg-canvas text-ink border-border-subtle hover:border-brand/40'
                }`}
              >
                All {activeParentCategory.name}
              </button>
              {activeParentCategory.subCategories.map((sub) => (
                <button
                  key={sub.slug}
                  type="button"
                  onClick={() => handleCategorySelect(sub.slug)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold border transition-colors ${
                    activeCategoryParam.toLowerCase() === sub.slug.toLowerCase()
                      ? 'bg-brand text-white border-brand'
                      : 'bg-canvas text-ink border-border-subtle hover:border-brand/40 hover:text-brand'
                  }`}
                >
                  {sub.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Grid */}
        {loadingProducts ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div
                key={n}
                className="bg-surface rounded-lg border border-border-subtle p-3 flex flex-col gap-2.5"
              >
                <div className="aspect-[4/3] bg-border-soft animate-pulse rounded-md" />
                <div className="h-3 w-1/3 bg-border-soft animate-pulse rounded-sm" />
                <div className="h-4 w-3/4 bg-border-soft animate-pulse rounded-sm" />
                <div className="h-5 w-1/2 bg-border-soft animate-pulse rounded-sm mt-auto" />
                <div className="h-9 w-full bg-border-soft animate-pulse rounded-md" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16 bg-surface rounded-lg border border-border-subtle px-4">
            <ShoppingBag className="mx-auto text-muted mb-3" size={42} />
            <h2 className="text-lg font-bold text-ink mb-1.5">
              এই ক্যাটাগরিতে এখনো কোনো প্রোডাক্ট যুক্ত হয়নি
            </h2>
            <p className="text-xs sm:text-sm text-muted mb-5">
              অন্য ক্যাটাগরি নির্বাচন করুন অথবা সব প্রোডাক্ট দেখুন।
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-5 py-2.5 bg-brand hover:bg-brand-hover text-white rounded-md text-xs sm:text-sm font-semibold transition-colors"
            >
              All Products দেখুন
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
