import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, ArrowLeft } from 'lucide-react';
import SEO from '../components/SEO';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center bg-canvas text-ink">
      <SEO
        title="Page Not Found - 404 | Dulhan BD"
        description="আপনি যে পেজটি খুঁজছেন তা পাওয়া যায়নি।"
        noindex={true}
      />
      <div className="bg-accent w-20 h-20 rounded-lg flex items-center justify-center mb-5 border border-border-subtle">
        <span className="text-3xl font-bold text-brand tabular-nums">404</span>
      </div>
      <h1 className="text-2xl sm:text-3xl font-bold text-ink mb-3">
        দুঃখিত! পেজটি <span className="text-brand">পাওয়া যায়নি</span>
      </h1>
      <p className="text-muted text-sm mb-6 max-w-md">
        আপনি যে লিংকটি খুঁজছেন সেটি হয়তো পরিবর্তন হয়েছে অথবা লিংকটি ভুল। অনুগ্রহ করে হোমপেজে ফিরে যান।
      </p>

      <div className="flex flex-col sm:flex-row gap-3">
        <Link
          to="/"
          className="bg-brand hover:bg-brand-hover text-white px-6 py-2.5 rounded-md font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
        >
          <ArrowLeft size={17} />
          হোমপেজে ফিরে যান
        </Link>
        <Link
          to="/shop"
          className="bg-surface border border-border-subtle hover:border-brand/40 text-ink px-6 py-2.5 rounded-md font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
        >
          <ShoppingBag size={17} />
          শপে যান
        </Link>
      </div>
    </div>
  );
}
