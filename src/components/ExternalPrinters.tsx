import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Search, 
  FileText, 
  ExternalLink,
  ChevronRight,
  TrendingDown,
  Printer
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { OrderItem } from '../types';

interface PrinterDebt {
  printerName: string;
  totalAmount: number;
  orders: {
    orderId: string;
    itemName: string;
    cost: number;
    date: string;
  }[];
}

export default function ExternalPrinters() {
  const [debts, setDebts] = useState<PrinterDebt[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPrinter, setSelectedPrinter] = useState<PrinterDebt | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'order_items'), where('details.isExternal', '==', true));
      const snap = await getDocs(q);
      
      const printerMap: Record<string, PrinterDebt> = {};
      
      snap.forEach(doc => {
        const data = doc.data() as OrderItem;
        const printerName = data.details.externalPrinterName || 'غير محدد';
        const cost = data.details.externalCost || 0;
        
        if (!printerMap[printerName]) {
          printerMap[printerName] = {
            printerName,
            totalAmount: 0,
            orders: []
          };
        }
        
        printerMap[printerName].totalAmount += cost;
        printerMap[printerName].orders.push({
          orderId: data.orderId,
          itemName: data.type, // or a descriptive name if we had one
          cost: cost,
          date: (data as any).createdAt?.toDate()?.toLocaleDateString() || new Date().toLocaleDateString()
        });
      });
      
      setDebts(Object.values(printerMap));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'order_items');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filtered = debts.filter(d => d.printerName.toLowerCase().includes(searchTerm.toLowerCase()));

  const exportPrinterPDF = (printer: PrinterDebt) => {
    // For now, we'll just use window.print() logic by rendering a hidden div or similar
    // In a real environment, I'd use jspdf or similar
    window.print();
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-brand-ink tracking-tight">المديونيات الخارجية (المطابع)</h2>
          <p className="text-[10px] font-mono text-gray-400 uppercase tracking-[0.2em] mt-1">External Printing Liabilities Tracking</p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input 
            type="text" 
            placeholder="بحث باسم المطبعة..."
            className="w-full bg-white border border-brand-line pr-10 py-2 text-sm rounded shadow-sm outline-none focus:border-brand-accent transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Printer List */}
        <div className="lg:col-span-1 space-y-4">
          <div className="border-b border-brand-line pb-2 flex items-center justify-between">
             <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">جهات التنفيذ</label>
             <span className="text-[10px] font-mono bg-brand-bg px-2 rounded">{filtered.length} مطبعة</span>
          </div>
          <div className="space-y-2">
            {filtered.map((debt) => (
              <button
                key={debt.printerName}
                onClick={() => setSelectedPrinter(debt)}
                className={`w-full text-right p-4 border rounded transition-all flex items-center justify-between group ${
                  selectedPrinter?.printerName === debt.printerName
                  ? 'bg-brand-sidebar border-brand-sidebar text-white shadow-lg'
                  : 'bg-white border-brand-line hover:border-brand-accent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded ${selectedPrinter?.printerName === debt.printerName ? 'bg-white/10' : 'bg-brand-bg'}`}>
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold tracking-tight">{debt.printerName}</h4>
                    <p className={`text-[10px] font-mono mt-0.5 ${selectedPrinter?.printerName === debt.printerName ? 'text-white/50' : 'text-gray-400'}`}>
                      {debt.orders.length} طلبات متبقية
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                   <p className={`text-xs font-bold font-mono ${selectedPrinter?.printerName === debt.printerName ? 'text-brand-accent' : 'text-brand-ink'}`}>
                      {debt.totalAmount.toLocaleString()} ر.س
                   </p>
                   <ChevronRight className={`w-3 h-3 transition-transform ${selectedPrinter?.printerName === debt.printerName ? 'rotate-180 text-white' : 'text-gray-300'}`} />
                </div>
              </button>
            ))}
            {filtered.length === 0 && !loading && (
              <div className="p-8 text-center border border-dashed border-brand-line rounded text-[10px] text-gray-400 font-mono uppercase">
                No debts recorded
              </div>
            )}
          </div>
        </div>

        {/* Printer Details */}
        <div className="lg:col-span-3 space-y-6">
          <AnimatePresence mode="wait">
            {selectedPrinter ? (
              <motion.div
                key={selectedPrinter.printerName}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-6"
              >
                <div className="bg-white border border-brand-line p-8 rounded shadow-sm">
                  <div className="flex justify-between items-start border-b border-brand-line pb-6 mb-6">
                    <div>
                      <h3 className="text-2xl font-extrabold text-brand-ink">{selectedPrinter.printerName}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] font-mono text-gray-400 italic">SYSTEM_VENDOR_ID: {selectedPrinter.printerName.slice(0, 3).toUpperCase()}_001</span>
                      </div>
                    </div>
                    <div className="text-left font-mono">
                      <p className="text-[9px] font-bold text-gray-400 uppercase mb-1">صافي المديونية المتبقية</p>
                      <p className="text-3xl font-bold text-brand-accent tracking-tighter">{selectedPrinter.totalAmount.toLocaleString()} <span className="text-xs">ر.س</span></p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button 
                      onClick={() => exportPrinterPDF(selectedPrinter)}
                      className="px-4 py-2 bg-brand-ink text-white text-[10px] font-bold uppercase tracking-widest rounded flex items-center gap-2 hover:bg-black transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      تصدير كشف حساب (PDF)
                    </button>
                    <button className="px-4 py-2 border border-brand-line text-brand-ink text-[10px] font-bold uppercase tracking-widest rounded flex items-center gap-2 hover:bg-brand-bg transition-colors">
                      <Printer className="w-3.5 h-3.5" />
                      طباعة مباشرة
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-l-4 border-brand-accent pl-3">
                    <h4 className="text-[11px] font-extrabold text-brand-ink uppercase tracking-widest">سجل الطلبات المرتبطة</h4>
                  </div>
                  <div className="bg-white border border-brand-line rounded overflow-hidden shadow-sm">
                    <table className="w-full text-right border-collapse">
                      <thead className="bg-brand-summary border-b border-brand-line text-[10px] font-mono text-gray-500 font-bold uppercase tracking-widest">
                        <tr>
                          <th className="p-4">رقم الطلب الأصلي</th>
                          <th className="p-4">نوع العمل</th>
                          <th className="p-4 text-center">التكلفة (ر.س)</th>
                          <th className="p-4 text-left">التاريخ</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm font-mono divide-y divide-brand-line">
                        {selectedPrinter.orders.map((order, idx) => (
                          <tr key={idx} className="hover:bg-brand-bg/30 transition-colors">
                            <td className="p-4 text-brand-ink font-bold opacity-60">#{order.orderId.slice(-6).toUpperCase()}</td>
                            <td className="p-4 font-sans font-bold">{order.itemName}</td>
                            <td className="p-4 font-bold text-brand-accent text-center">{order.cost.toLocaleString()}</td>
                            <td className="p-4 text-left text-[10px] text-gray-400">{order.date}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="h-[400px] flex flex-col items-center justify-center border border-dashed border-brand-line rounded-lg text-gray-300">
                <Building2 className="w-12 h-12 mb-4 opacity-10" />
                <p className="text-[10px] font-mono uppercase tracking-[0.4em]">إختر مطبعة من القائمة الجانبية لعرض كشف الحساب</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
