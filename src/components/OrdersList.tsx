import React, { useState, useEffect } from 'react';
import { 
  List, 
  Search, 
  Eye, 
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  ExternalLink,
  Phone
} from 'lucide-react';
import { motion } from 'motion/react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, getDocs, query, orderBy, updateDoc, doc } from 'firebase/firestore';
import { Order, OrderStatus } from '../types';

export default function OrdersList() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'orders'), orderBy('orderDate', 'desc'));
      const snap = await getDocs(q);
      const list: Order[] = [];
      snap.forEach(doc => list.push({ id: doc.id, ...doc.data() } as Order));
      setOrders(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const getStatusIcon = (status: OrderStatus) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'pending': return <Clock className="w-4 h-4 text-blue-500" />;
      case 'in_progress': return <AlertCircle className="w-4 h-4 text-orange-500" />;
      case 'cancelled': return <XCircle className="w-4 h-4 text-red-500" />;
      default: return null;
    }
  };

  const statusLabels: Record<OrderStatus, string> = {
    pending: 'قيد الانتظار',
    in_progress: 'في العمل',
    completed: 'مكتمل',
    delivered: 'تم التسليم',
    cancelled: 'ملغي'
  };

  const filtered = orders.filter(o => 
    o.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    o.id.includes(searchTerm)
  );

  const markAsPaid = async (order: Order) => {
    try {
      const orderRef = doc(db, 'orders', order.id);
      await updateDoc(orderRef, {
        paidAmount: order.netAmount,
        remainingAmount: 0
      });
      // Refresh local state
      setOrders(orders.map(o => o.id === order.id ? { ...o, paidAmount: o.netAmount, remainingAmount: 0 } : o));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'orders');
    }
  };

  return (
    <div className="space-y-6">
      <div className="relative w-full md:w-96">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input 
          type="text" 
          placeholder="بحث عن طلب (العميل أو الرقم)..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-white border border-brand-line pr-10 py-3 text-sm focus:outline-none focus:border-brand-accent transition-colors rounded-sm shadow-sm"
        />
      </div>

      <div className="bg-white border border-brand-line rounded-sm shadow-sm overflow-hidden">
        <table className="w-full text-right border-collapse">
          <thead className="bg-brand-summary border-b border-brand-line text-[10px] font-mono uppercase tracking-widest text-gray-500 font-bold">
            <tr>
              <th className="p-4">رقم الطلب</th>
              <th className="p-4">العميل</th>
              <th className="p-4">التاريخ</th>
              <th className="p-4">المبلغ</th>
              <th className="p-4">المتبقي</th>
              <th className="p-4">الحالة</th>
              <th className="p-4">إدارة</th>
            </tr>
          </thead>
          <tbody className="text-sm font-mono divide-y divide-brand-line">
            {loading ? (
              <tr><td colSpan={6} className="p-8 text-center italic">جاري تحميل الطلبات...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center italic text-gray-400">لا توجد طلبات لعرضها.</td></tr>
            ) : filtered.map((o) => (
              <tr key={o.id} className="hover:bg-brand-bg/30 transition-colors">
                <td className="p-4 font-bold text-gray-500">#{o.id.slice(-6)}</td>
                <td className="p-4 font-sans font-bold text-brand-ink">{o.customerName}</td>
                <td className="p-4 text-xs text-gray-400">{new Date(o.orderDate).toLocaleDateString()}</td>
                <td className="p-4 font-bold text-brand-ink">{o.netAmount.toLocaleString()}</td>
                <td className="p-4 font-bold text-red-500">{o.remainingAmount?.toLocaleString() || 0}</td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(o.status)}
                    <span className="text-[10px] font-bold uppercase">{o.status}</span>
                  </div>
                </td>
                <td className="p-4">
                  <div className="flex gap-2">
                    {o.customerPhone && (
                      <button 
                        onClick={() => {
                          const msg = `مرحباً ${o.customerName}، بخصوص طلبكم رقم #${o.id.slice(-6).toUpperCase()}..`;
                          window.open(`https://wa.me/${o.customerPhone}?text=${encodeURIComponent(msg)}`, '_blank');
                        }}
                        className="p-2 border border-green-500 text-green-600 hover:bg-green-50 transition-all rounded"
                        title="واتساب"
                      >
                         <Phone className="w-4 h-4" />
                      </button>
                    )}
                    {o.remainingAmount > 0 && (
                      <button 
                        onClick={() => markAsPaid(o)}
                        className="p-2 border border-green-500 text-green-600 hover:bg-green-50 transition-all rounded text-[10px] font-bold"
                      >
                        سداد
                      </button>
                    )}
                    <button className="p-2 border border-brand-line text-gray-400 hover:text-brand-accent hover:border-brand-accent transition-all rounded">
                      <ExternalLink className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
