import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Phone, 
  Mail,
  Plus,
  Send
} from 'lucide-react';
import { motion } from 'motion/react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, getDocs, query, orderBy } from 'firebase/firestore';
import { Customer } from '../types';

export default function CustomersList() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'customers'), orderBy('name', 'asc'));
      const snap = await getDocs(q);
      const list: Customer[] = [];
      snap.forEach(doc => list.push({ id: doc.id, ...doc.data() } as Customer));
      setCustomers(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const filtered = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.phone?.includes(searchTerm)
  );

  const sendDebtWhatsApp = (c: Customer) => {
    if (!c.phone) return;
    const message = `مرحباً ${c.name}, نود تذكيركم بالمديونية المتبقية لصالح مطبعة جيزان. يرجى التكرم بالسداد في أقرب وقت. شكراً لكم.`;
    window.open(`https://wa.me/${c.phone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row gap-6 items-center justify-between border-b border-brand-line pb-6">
        <div>
          <h2 className="text-2xl font-extrabold text-brand-ink tracking-tight uppercase">قاعدة بيانات العملاء</h2>
          <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest mt-1">CRM Integration Module v1.2</p>
        </div>
        <div className="relative w-full md:w-96">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input 
            type="text" 
            placeholder="البحث بالاسم أو رقم الهاتف..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white border border-brand-line pr-10 py-3 text-sm focus:outline-none focus:border-brand-accent transition-all rounded shadow-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filtered.map((c) => (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-brand-line p-8 rounded shadow-sm hover:shadow-xl transition-all group"
          >
            <div className="flex items-center gap-5 mb-6">
              <div className="w-14 h-14 bg-brand-bg border border-brand-line flex items-center justify-center rounded group-hover:bg-brand-accent group-hover:text-white transition-colors">
                <Users className="w-7 h-7" />
              </div>
              <div className="flex-1 overflow-hidden">
                <h4 className="font-extrabold text-lg text-brand-sidebar truncate tracking-tight">{c.name}</h4>
                <div className="flex items-center gap-2 mt-0.5">
                   <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                   <p className="text-[10px] font-mono text-gray-400 uppercase">Status: Active</p>
                </div>
              </div>
            </div>
            
            <div className="space-y-3 border-t border-brand-line pt-6 mb-8">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-gray-500 italic">
                  <Phone className="w-3.5 h-3.5" />
                  <span>{c.phone || '---'}</span>
                  {c.phone && (
                    <button 
                      onClick={() => window.open(`https://wa.me/${c.phone}`, '_blank')}
                      className="text-green-500 hover:scale-110 transition-transform ml-1"
                      title="مراسلة فورية"
                    >
                      <Send className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 text-gray-500 italic">
                  <Mail className="w-3.5 h-3.5" />
                  <span className="truncate max-w-[100px]">{c.email || '---'}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
               <button 
                 onClick={() => sendDebtWhatsApp(c)}
                 className="flex items-center justify-center gap-2 py-2.5 bg-green-600 text-white text-[10px] font-bold uppercase tracking-widest rounded hover:bg-green-700 transition-colors shadow-lg"
               >
                 <Phone className="w-3 h-3" />
                 تحصيل
               </button>
               <button className="flex items-center justify-center gap-2 py-2.5 border border-brand-line text-brand-ink text-[10px] font-bold uppercase tracking-widest rounded hover:bg-brand-bg transition-colors">
                 الملف
               </button>
            </div>
          </motion.div>
        ))}
        
        {filtered.length === 0 && !loading && (
          <div className="col-span-full py-20 flex flex-col items-center justify-center text-gray-300 border-2 border-dashed border-brand-line rounded-lg">
             <Search className="w-12 h-12 mb-4 opacity-10" />
             <p className="text-[10px] font-mono uppercase tracking-[0.4em]">No matching records found</p>
          </div>
        )}
      </div>
    </div>
  );
}
