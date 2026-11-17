import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Navigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Megaphone,
  FolderTree,
  FileText,
  Home as HomeIcon,
  Layers,
  MessageSquareQuote,
  Settings,
  ArrowLeft,
  ShieldAlert,
  MailCheck,
  RefreshCw,
} from 'lucide-react';

import OverviewManager from '../components/admin/OverviewManager';
import OrdersManager from '../components/admin/OrdersManager';
import ProductsManager from '../components/admin/ProductsManager';
import LandingPagesManager from '../components/admin/LandingPagesManager';
import CategoriesManager from '../components/admin/CategoriesManager';
import BlogManager from '../components/admin/BlogManager';
import HomeSettingsManager from '../components/admin/HomeSettingsManager';
import PagesSettingsManager from '../components/admin/PagesSettingsManager';
import TestimonialsManager from '../components/admin/TestimonialsManager';
import SiteSettingsManager from '../components/admin/SiteSettingsManager';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'landing_pages'
  | 'categories'
  | 'blog'
  | 'home'
  | 'pages'
  | 'testimonials'
  | 'settings';

export default function AdminDashboard() {
  const {
    user,
    isAdmin,
    needsEmailVerification,
    loading: authLoading,
    googleAuthLoading,
    loginWithGoogle,
    sendVerificationEmail,
    refreshAuthStatus,
  } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');

  if (authLoading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center text-sm font-semibold text-muted">
        অ্যাডমিন প্যানেল লোড হচ্ছে...
      </div>
    );
  }

  if (needsEmailVerification) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-surface border border-border-subtle rounded-lg p-6 sm:p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-lg bg-terracotta/10 text-terracotta flex items-center justify-center">
            <ShieldAlert size={28} />
          </div>
          <h1 className="text-xl font-bold text-ink">অ্যাডমিন ইমেইল ভেরিফিকেশন প্রয়োজন</h1>
          <p className="text-sm text-muted leading-relaxed">
            আপনি <strong>{user?.email}</strong> দিয়ে ইমেইল-পাসওয়ার্ড লগইন করেছেন, কিন্তু আপনার
            অ্যাকাউন্টটি এখনও ভেরিফাইড নয়। ডাটাবেসে যেকোনো প্রোডাক্ট, ক্যাটাগরি বা ল্যান্ডিং পেজ সেভ
            করার পারমিশনের জন্য অনুগ্রহ করে Google দিয়ে সাইন-ইন করুন অথবা ইমেইল ভেরিফাই করুন।
          </p>
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              disabled={googleAuthLoading}
              onClick={loginWithGoogle}
              className="w-full py-2.5 px-4 rounded-md bg-brand hover:bg-brand-hover text-white font-bold text-sm transition-colors disabled:opacity-50"
            >
              {googleAuthLoading
                ? 'Google পপআপ অপেক্ষা করছে...'
                : 'Google দিয়ে সাইন-ইন করুন (তাৎক্ষণিক অ্যাক্সেস)'}
            </button>
            <button
              type="button"
              onClick={sendVerificationEmail}
              className="w-full py-2.5 px-4 rounded-md bg-accent hover:bg-accent-hover text-brand font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MailCheck size={16} /> ভেরিফিকেশন ইমেইল পাঠান
            </button>
            <button
              type="button"
              onClick={refreshAuthStatus}
              className="w-full py-2.5 px-4 rounded-md bg-surface border border-border-subtle text-ink hover:border-brand/40 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw size={15} /> ভেরিফাই হয়ে গেলে রিফ্রেশ করুন
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'ওভারভিউ', icon: <LayoutDashboard size={16} /> },
    { id: 'orders', label: 'অর্ডার', icon: <ShoppingBag size={16} /> },
    { id: 'products', label: 'প্রোডাক্ট', icon: <Package size={16} /> },
    { id: 'landing_pages', label: 'অ্যাড ল্যান্ডিং পেজ', icon: <Megaphone size={16} /> },
    { id: 'categories', label: 'ক্যাটাগরি', icon: <FolderTree size={16} /> },
    { id: 'blog', label: 'ব্লগ ম্যানেজমেন্ট', icon: <FileText size={16} /> },
    { id: 'home', label: 'হোমপেজ সেটিং', icon: <HomeIcon size={16} /> },
    { id: 'pages', label: 'পেইজ সেটিং', icon: <Layers size={16} /> },
    { id: 'testimonials', label: 'রিভিউ', icon: <MessageSquareQuote size={16} /> },
    { id: 'settings', label: 'সাইট সেটিং ও SEO', icon: <Settings size={16} /> },
  ];

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-canvas text-ink">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-surface border-b md:border-b-0 md:border-r border-border-subtle p-3.5 md:p-4 flex flex-col gap-2 z-10 sticky top-0 shrink-0 h-auto md:h-screen md:overflow-y-auto">
        <div className="px-3 py-3 mb-2 border-b border-border-soft hidden md:flex items-center justify-between">
          <div>
            <div className="font-bold text-lg tracking-tight text-ink">
              <span className="text-brand">Dulhan BD</span> Admin
            </div>
            <p className="text-[11px] text-muted">Store & Campaign Control</p>
          </div>
          <Link
            to="/"
            className="p-1.5 rounded-md border border-border-subtle text-muted hover:text-brand hover:border-brand/40 transition-colors"
            title="স্টোরে ফিরে যান"
          >
            <ArrowLeft size={15} />
          </Link>
        </div>

        <div className="flex overflow-x-auto md:flex-col gap-1.5 pb-1 md:pb-0 hide-scrollbar">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`text-left px-3.5 py-2.5 rounded-md text-xs sm:text-sm font-semibold whitespace-nowrap inline-flex items-center gap-2.5 transition-colors ${
                  active ? 'bg-brand text-white' : 'text-ink hover:bg-accent hover:text-brand'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-7 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          {tab === 'overview' && <OverviewManager />}
          {tab === 'orders' && <OrdersManager />}
          {tab === 'products' && <ProductsManager />}
          {tab === 'landing_pages' && <LandingPagesManager />}
          {tab === 'categories' && <CategoriesManager />}
          {tab === 'blog' && <BlogManager />}
          {tab === 'home' && <HomeSettingsManager />}
          {tab === 'pages' && <PagesSettingsManager />}
          {tab === 'testimonials' && <TestimonialsManager />}
          {tab === 'settings' && <SiteSettingsManager />}
        </div>
      </main>
    </div>
  );
}
