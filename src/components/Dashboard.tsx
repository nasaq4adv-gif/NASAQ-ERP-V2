import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Users, 
  Package, 
  Clock,
  ArrowUpRight,
  Calculator
} from 'lucide-react';
import { motion } from 'motion/react';
import { db } from '../lib/firebase';
import { collection, query, getDocs, limit, orderBy } from 'firebase/firestore';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalSales: 0,
    totalCustomers: 0,
    activeEmployees: 0
  });

  useEffect(() => {
    // Fetch some basic stats
    const fetchStats = async () => {
      // In a real app we'd use aggregations or specialized docs
      const ordersSnap = await getDocs(collection(db, 'orders'));
      const customersSnap = await getDocs(collection(db, 'customers'));
      const employeesSnap = await getDocs(collection(db, 'employees'));
      
      let sales = 0;
      ordersSnap.forEach(doc => sales += (doc.data().netAmount || 0));

      setStats({
        totalOrders: ordersSnap.size,
        totalSales: sales,
        totalCustomers: customersSnap.size,
        activeEmployees: employeesSnap.size
      });
    };
    fetchStats();
  }, []);

  const statCards = [
    { label: 'إجمالي الطلبات', value: stats.totalOrders, icon: Package, color: 'bg-blue-500' },
    { label: 'المبيعات الإجمالية', value: `${stats.totalSales.toLocaleString()} ر.س`, icon: TrendingUp, color: 'bg-green-500' },
    { label: 'العملاء المسجلين', value: stats.totalCustomers, icon: Users, color: 'bg-purple-500' },
    { label: 'فريق العمل', value: stats.activeEmployees, icon: Clock, color: 'bg-orange-500' },
  ];

  return (
    <div className="space-y-10">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="bg-white border border-brand-line p-6 rounded relative overflow-hidden group shadow-sm"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400 font-mono">{stat.label}</label>
                <stat.icon className="w-4 h-4 text-brand-accent/40" />
              </div>
              <div className="flex items-baseline gap-2">
                <h4 className="text-2xl font-bold font-mono tracking-tight text-brand-ink">{stat.value}</h4>
                <span className="text-[10px] text-brand-accent font-mono">+12%</span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Recent Activity */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between border-b border-brand-line pb-3">
            <h3 className="text-sm font-extrabold flex items-center gap-2 text-brand-ink uppercase tracking-tight">
              آخر الطلبات المنفذة
              <ArrowUpRight className="w-4 h-4 text-brand-accent" />
            </h3>
            <button className="text-[10px] font-bold text-brand-accent hover:underline uppercase font-mono tracking-widest">عرض التقرير الكامل</button>
          </div>
          <div className="bg-white border border-brand-line rounded overflow-hidden shadow-sm">
            <table className="w-full text-right">
              <thead className="bg-brand-summary border-b border-brand-line text-[10px] font-mono uppercase text-gray-500 font-bold">
                <tr>
                  <th className="p-4">رقم الطلب</th>
                  <th className="p-4">العميل</th>
                  <th className="p-4">التاريخ</th>
                  <th className="p-4">القيمة</th>
                  <th className="p-4">الحالة</th>
                </tr>
              </thead>
              <tbody className="text-sm font-mono divide-y divide-brand-line">
                <tr className="hover:bg-brand-bg/50 transition-colors">
                  <td className="p-4 text-brand-ink/60">#INV-9021</td>
                  <td className="p-4 font-sans font-bold text-brand-ink">مطعم القرية جيزان</td>
                  <td className="p-4 text-gray-400">2024/05/11</td>
                  <td className="p-4 font-bold text-brand-accent text-base">1,240 <span className="text-[10px]">ر.س</span></td>
                  <td className="p-4">
                    <span className="bg-brand-accent text-white px-2 py-0.5 font-mono text-[9px] uppercase font-bold rounded-sm tracking-widest">Processing</span>
                  </td>
                </tr>
                <tr className="hover:bg-brand-bg/50 transition-colors">
                  <td className="p-4 text-brand-ink/60">#INV-9022</td>
                  <td className="p-4 font-sans font-bold text-brand-ink">مجمع الشفا الطبي</td>
                  <td className="p-4 text-gray-400">2024/05/11</td>
                  <td className="p-4 font-bold text-brand-accent text-base">890 <span className="text-[10px]">ر.س</span></td>
                  <td className="p-4">
                    <span className="bg-green-500 text-white px-2 py-0.5 font-mono text-[9px] uppercase font-bold rounded-sm tracking-widest">Completed</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Calculations */}
        <div className="space-y-6">
          <h3 className="text-sm font-extrabold flex items-center gap-2 text-brand-ink uppercase tracking-tight border-b border-brand-line pb-3">
            حاسبة القياسات
            <Calculator className="w-4 h-4 text-brand-accent" />
          </h3>
          <div className="bg-brand-sidebar text-white p-8 rounded-sm shadow-xl space-y-6">
            <p className="text-[10px] font-mono text-white/50 uppercase tracking-widest leading-loose">أدوات القياس السريع لمساحة الاستكرات والمطبوعات</p>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-[9px] font-bold text-white/40 uppercase">طول (سم)</label>
                  <input type="number" className="w-full bg-white/5 border border-white/10 p-2.5 text-sm font-mono focus:outline-none focus:border-brand-accent transition-colors" />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[9px] font-bold text-white/40 uppercase">عرض (سم)</label>
                  <input type="number" className="w-full bg-white/5 border border-white/10 p-2.5 text-sm font-mono focus:outline-none focus:border-brand-accent transition-colors" />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                  <label className="text-[9px] font-bold text-white/40 uppercase">الكمية المطلوبة</label>
                  <input type="number" className="w-full bg-white/5 border border-white/10 p-2.5 text-sm font-mono focus:outline-none focus:border-brand-accent transition-colors" />
              </div>
              <button className="w-full py-3 bg-brand-accent text-white font-bold text-[10px] uppercase tracking-[0.2em] hover:bg-white hover:text-brand-sidebar transition-all mt-4 rounded-sm shadow-lg">
                بدء العمليات القياسية
              </button>
            </div>
            <div className="pt-4 border-t border-white/5 flex justify-between items-center opacity-40">
               <span className="text-[9px] font-mono">v2.0 CALC_MODULE</span>
               <div className="flex gap-1">
                  <div className="w-1 h-1 bg-green-500 rounded-full animate-pulse" />
                  <div className="w-1 h-1 bg-green-500 rounded-full animate-pulse [animation-delay:200ms]" />
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
