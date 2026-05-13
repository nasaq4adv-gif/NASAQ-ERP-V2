import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  Search, 
  Phone, 
  FileText, 
  ChevronRight,
  Send,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { Order } from '../types';

interface DebtStatement {
  customerName: string;
  customerPhone?: string;
  totalRemaining: number;
  orders: {
    id: string;
    date: string;
    amount: number;
    paid: number;
    remaining: number;
  }[];
}

export default function CustomerDebts() {
  const [statements, setStatements] = useState<DebtStatement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<DebtStatement | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch all orders with a remaining balance
      const q = query(collection(db, 'orders'), where('remainingAmount', '>', 0), orderBy('remainingAmount', 'desc'));
      const snap = await getDocs(q);
      
      const customerMap: Record<string, DebtStatement> = {};
      
      snap.forEach(doc => {
        const data = doc.data() as Order;
        const name = data.customerName;
        
        if (!customerMap[name]) {
          customerMap[name] = {
            customerName: name,
            customerPhone: data.customerPhone,
            totalRemaining: 0,
            orders: []
          };
        }
        
        customerMap[name].totalRemaining += data.remainingAmount;
        customerMap[name].orders.push({
          id: doc.id,
          date: new Date(data.orderDate).toLocaleDateString('ar-SA'),
          amount: data.netAmount,
          paid: data.paidAmount,
          remaining: data.remainingAmount
        });
      });
      
      setStatements(Object.values(customerMap));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filtered = statements.filter(s => s.customerName.toLowerCase().includes(searchTerm.toLowerCase()));

  const sendWhatsAppStatement = (s: DebtStatement) => {
    if (!s.customerPhone) return;
    
    let message = `مرحباً ${s.customerName}،\n`;
    message += `نود إطلاعكم على تفاصيل المديونية المتبقية طرفنا:\n\n`;
    
    s.orders.forEach(o => {
      message += `• طلب #${o.id.slice(-6).toUpperCase()} | استحقاق: ${o.remaining} ر.س\n`;
    });
    
    message += `\nإجمالي المديونية: ${s.totalRemaining} ر.س\n`;
    message += `يرجى التكرم بالسداد في أقرب وقت. شكراً لكم.`;
    
    window.open(`https://wa.me/${s.customerPhone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const exportPDF = (s: DebtStatement) => {
    // Hidden printing logic derived from previous components
    window.print();
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-brand-ink tracking-tight">نظام تحصيل المديونيات</h2>
          <p className="text-[10px] font-mono text-gray-400 uppercase tracking-[0.2em] mt-1">Debt Recovery & Receivable Tracking</p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input 
            type="text" 
            placeholder="بحث باسم العميل..."
            className="w-full bg-white border border-brand-line pr-10 py-2 text-sm rounded shadow-sm outline-none focus:border-brand-accent transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Customer List */}
        <div className="lg:col-span-1 space-y-4">
          <div className="border-b border-brand-line pb-2 flex items-center justify-between">
             <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">عملاء عليهم مستحقات</label>
             <span className="text-[10px] font-mono bg-red-50 text-red-600 px-2 rounded font-bold">{statements.length} عملاء</span>
          </div>
          <div className="space-y-2">
            {filtered.map((s) => (
              <button
                key={s.customerName}
                onClick={() => setSelectedCustomer(s)}
                className={`w-full text-right p-4 border rounded transition-all flex items-center justify-between group ${
                  selectedCustomer?.customerName === s.customerName
                  ? 'bg-brand-sidebar border-brand-sidebar text-white shadow-lg'
                  : 'bg-white border-brand-line hover:border-brand-accent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded ${selectedCustomer?.customerName === s.customerName ? 'bg-white/10' : 'bg-brand-bg'}`}>
                    <AlertCircle className={`w-4 h-4 ${selectedCustomer?.customerName === s.customerName ? 'text-white' : 'text-red-500'}`} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold tracking-tight">{s.customerName}</h4>
                    <p className={`text-[10px] font-mono mt-0.5 ${selectedCustomer?.customerName === s.customerName ? 'text-white/50' : 'text-gray-400'}`}>
                      {s.orders.length} طلبات متبقية
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                   <p className={`text-xs font-bold font-mono ${selectedCustomer?.customerName === s.customerName ? 'text-brand-accent' : 'text-red-600'}`}>
                      {s.totalRemaining.toLocaleString()} ر.س
                   </p>
                   <ChevronRight className={`w-3 h-3 transition-transform ${selectedCustomer?.customerName === s.customerName ? 'rotate-180 text-white' : 'text-gray-300'}`} />
                </div>
              </button>
            ))}
            {filtered.length === 0 && !loading && (
              <div className="p-8 text-center border border-dashed border-brand-line rounded text-[10px] text-gray-400 font-mono uppercase">
                لا توجد مديونيات نشطة
              </div>
            )}
          </div>
        </div>

        {/* Details Pane */}
        <div className="lg:col-span-3">
          <AnimatePresence mode="wait">
            {selectedCustomer ? (
              <motion.div
                key={selectedCustomer.customerName}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div className="bg-white border border-brand-line p-8 rounded shadow-sm space-y-6">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-brand-line pb-6">
                    <div>
                      <h3 className="text-2xl font-extrabold text-brand-ink">{selectedCustomer.customerName}</h3>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-[10px] font-mono font-bold text-brand-accent uppercase tracking-widest">{selectedCustomer.customerPhone || 'بدون هاتف'}</span>
                      </div>
                    </div>
                    <div className="bg-red-50 p-4 px-6 border border-red-100 rounded text-center md:text-right">
                      <p className="text-[9px] text-red-400 font-bold uppercase tracking-widest mb-1">إجمالي المديونية المستحقة</p>
                      <p className="text-3xl font-bold font-mono text-red-600">{selectedCustomer.totalRemaining.toLocaleString()} <span className="text-xs">ر.س</span></p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <button 
                      onClick={() => sendWhatsAppStatement(selectedCustomer)}
                      className="py-4 bg-green-600 text-white text-[11px] font-extrabold uppercase tracking-widest rounded flex items-center justify-center gap-2 hover:bg-green-700 transition-all shadow-lg"
                    >
                      <Send className="w-4 h-4" />
                      إرسال كشف حساب واتساب
                    </button>
                    <button 
                      onClick={() => exportPDF(selectedCustomer)}
                      className="py-4 border-2 border-brand-ink text-brand-ink text-[11px] font-extrabold uppercase tracking-widest rounded flex items-center justify-center gap-2 hover:bg-brand-bg transition-all"
                    >
                      <FileText className="w-4 h-4" />
                      تصدير مطالبة مالية (PDF)
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-[11px] font-extrabold text-brand-ink uppercase tracking-widest border-l-4 border-brand-accent pl-3">تفاصيل الطلبات غير المدفوعة</h4>
                  <div className="bg-white border border-brand-line rounded overflow-hidden shadow-sm">
                    <table className="w-full text-right border-collapse">
                      <thead className="bg-brand-summary border-b border-brand-line text-[10px] font-mono text-gray-500 font-bold uppercase">
                        <tr>
                          <th className="p-4">رقم الطلب</th>
                          <th className="p-4">تاريخ الطلب</th>
                          <th className="p-4 text-center">الإجمالي</th>
                          <th className="p-4 text-center">المدفوع</th>
                          <th className="p-4 text-center">المتبقي</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm font-mono divide-y divide-brand-line">
                        {selectedCustomer.orders.map((o) => (
                          <tr key={o.id} className="hover:bg-brand-bg/30 transition-colors">
                            <td className="p-4 font-bold text-gray-400">#{o.id.slice(-6).toUpperCase()}</td>
                            <td className="p-4 text-gray-500">{o.date}</td>
                            <td className="p-4 text-center">{o.amount.toLocaleString()}</td>
                            <td className="p-4 text-center text-green-600 font-bold">{o.paid.toLocaleString()}</td>
                            <td className="p-4 text-center text-red-600 font-bold">{o.remaining.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="h-[400px] flex flex-col items-center justify-center border border-dashed border-brand-line rounded-lg text-gray-300">
                <CreditCard className="w-12 h-12 mb-4 opacity-10" />
                <p className="text-[10px] font-mono uppercase tracking-[0.4em]">إختر عميل لمتابعة مديونياته</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
