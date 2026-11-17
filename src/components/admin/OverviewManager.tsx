/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react';
import { db } from '../../firebase';
import { collection, getDocs } from 'firebase/firestore';
import { ShoppingBag, TrendingUp, Users, Package } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export default function OverviewManager() {
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalSales: 0,
    totalProducts: 0,
    totalUsers: 0,
    pendingOrders: 0,
    chartData: [] as any[],
  });
  const [loading, setLoading] = useState(true);
  const [errorInfo, setErrorInfo] = useState('');

  useEffect(() => {
    let isMounted = true;
    const fetchStats = async () => {
      try {
        const [ordersSnap, productsSnap, usersSnap] = await Promise.all([
          getDocs(collection(db, 'orders')),
          getDocs(collection(db, 'products')),
          getDocs(collection(db, 'users')),
        ]);

        if (!isMounted) return;

        const orders = ordersSnap.docs.map((doc) => doc.data());
        const products = productsSnap.docs.map((doc) => doc.data());
        const users = usersSnap.docs.map((doc) => doc.data());

        const chartDataMap = new Map();
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        for (let i = 6; i >= 0; i--) {
          const d = new Date(now);
          d.setDate(d.getDate() - i);
          const dateStr = d.toLocaleDateString('bn-BD', { month: 'short', day: 'numeric' });
          chartDataMap.set(dateStr, { name: dateStr, sales: 0, orders: 0 });
        }

        const totalOrders = orders?.length || 0;
        let totalSales = 0;
        let pendingOrders = 0;

        orders?.forEach((o: any) => {
          if (o.status !== 'cancelled') totalSales += o.totalAmount || 0;
          if (o.status === 'pending') pendingOrders++;

          let date;
          if (o.createdAt?.toDate) {
            date = o.createdAt.toDate();
          } else if (o.createdAt) {
            date = new Date(o.createdAt);
          }
          if (date) {
            const dateStr = date.toLocaleDateString('bn-BD', { month: 'short', day: 'numeric' });
            if (chartDataMap.has(dateStr)) {
              const existing = chartDataMap.get(dateStr)!;
              existing.orders += 1;
              if (o.status !== 'cancelled') {
                existing.sales += o.totalAmount || 0;
              }
            }
          }
        });

        setStats({
          totalOrders,
          totalSales,
          totalProducts: products?.length || 0,
          totalUsers: users?.length || 0,
          pendingOrders,
          chartData: Array.from(chartDataMap.values()),
        });
      } catch (error: any) {
        console.error('Error fetching stats:', error);
        if (isMounted) setErrorInfo(error?.message || 'Error occurred');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchStats();
    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) return <div className="py-20 text-center text-muted text-sm">লোড হচ্ছে...</div>;
  if (errorInfo) return <div className="py-20 text-center text-terracotta text-sm">Error: {errorInfo}</div>;

  const statCards = [
    { label: 'মোট অর্ডার', value: stats.totalOrders, icon: ShoppingBag, color: 'text-brand', bg: 'bg-accent' },
    {
      label: 'মোট বিক্রি (৳)',
      value: stats.totalSales.toLocaleString('en-US'),
      icon: TrendingUp,
      color: 'text-emerald-700',
      bg: 'bg-emerald-50',
    },
    { label: 'অপেক্ষমান অর্ডার', value: stats.pendingOrders, icon: ShoppingBag, color: 'text-amber-700', bg: 'bg-amber-50' },
    { label: 'মোট প্রোডাক্ট', value: stats.totalProducts, icon: Package, color: 'text-brand', bg: 'bg-accent' },
    { label: 'মোট কাস্টমার', value: stats.totalUsers, icon: Users, color: 'text-ink', bg: 'bg-canvas' },
  ];

  return (
    <div className="space-y-6 text-ink">
      <h2 className="text-xl font-bold">স্টোর ওভারভিউ</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {statCards.map((card, i) => (
          <div
            key={i}
            className="bg-surface p-4 sm:p-5 rounded-lg border border-border-subtle flex items-center gap-3.5"
          >
            <div className={`p-3 rounded-md ${card.bg} ${card.color} shrink-0`}>
              <card.icon size={20} />
            </div>
            <div>
              <div className="text-xs text-muted font-semibold">{card.label}</div>
              <div className="text-xl font-bold text-ink tabular-nums">{card.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-surface p-5 sm:p-6 rounded-lg border border-border-subtle">
        <h3 className="font-bold text-base mb-1">ব্যবসা পরিস্থিতি (গত ৭ দিন)</h3>
        <p className="text-muted text-xs mb-5">
          আপনার স্টোরের সাম্প্রতিক বিক্রি ও অর্ডার পরিসংখ্যান।
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E4F0" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6E6560', fontSize: 12 }} />
              <YAxis yAxisId="left" orientation="left" stroke="#2F16E9" axisLine={false} tickLine={false} tick={{ fill: '#6E6560', fontSize: 12 }} />
              <YAxis yAxisId="right" orientation="right" stroke="#A79162" axisLine={false} tickLine={false} tick={{ fill: '#6E6560', fontSize: 12 }} />
              <Tooltip cursor={{ fill: '#F7F7FB' }} />
              <Legend wrapperStyle={{ paddingTop: '12px' }} />
              <Bar yAxisId="left" name="বিক্রি (৳)" dataKey="sales" fill="#2F16E9" radius={[4, 4, 0, 0]} />
              <Bar yAxisId="right" name="অর্ডার" dataKey="orders" fill="#A79162" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
