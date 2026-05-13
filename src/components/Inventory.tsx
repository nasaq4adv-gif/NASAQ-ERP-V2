import React, { useState, useEffect } from 'react';
import { 
  Package, 
  Plus, 
  Search, 
  Trash2, 
  Edit3,
  Hash,
  Layers,
  ArrowRight,
  Save
} from 'lucide-react';
import { motion } from 'motion/react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, getDocs, query, orderBy, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Trophy } from '../types';

export default function Inventory() {
  const [trophies, setTrophies] = useState<Trophy[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [newTrophy, setNewTrophy] = useState<Partial<Trophy>>({
    serialNumber: '',
    name: '',
    type: 'ready_made',
    stock: 0,
    cost: 0,
    price: 0
  });

  const fetchTrophies = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'inventory'), orderBy('serialNumber', 'asc'));
      const querySnapshot = await getDocs(q);
      const items: Trophy[] = [];
      querySnapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as Trophy);
      });
      setTrophies(items);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrophies();
  }, []);

  const handleAddTrophy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'inventory'), newTrophy);
      setShowAddForm(false);
      setNewTrophy({ serialNumber: '', name: '', type: 'ready_made', stock: 0, cost: 0, price: 0 });
      fetchTrophies();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'inventory');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من الحذف؟')) return;
    try {
      await deleteDoc(doc(db, 'inventory', id));
      fetchTrophies();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'inventory');
    }
  };

  const filteredTrophies = trophies.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    t.serialNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Search & Actions */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input 
            type="text" 
            placeholder="البحث عن دروع (الاسم أو الرقم التسلسلي)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white border border-brand-line pr-10 py-3 text-sm focus:outline-none focus:border-brand-accent transition-colors rounded-sm shadow-sm"
          />
        </div>
        <button 
          onClick={() => setShowAddForm(!showAddForm)}
          className="w-full md:w-auto px-6 py-3 bg-brand-accent text-white font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:opacity-90 transition-all rounded shadow-md"
        >
          {showAddForm ? <ArrowRight className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showAddForm ? 'العودة للقائمة' : 'إضافة درع جديد للمخزن'}
        </button>
      </div>

      {showAddForm ? (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-brand-line p-10 rounded-sm shadow-xl max-w-2xl mx-auto space-y-8"
        >
          <div className="border-b border-brand-line pb-4">
            <h3 className="text-base font-extrabold flex items-center gap-3 text-brand-ink uppercase tracking-tight">
              <Package className="w-5 h-5 text-brand-accent" />
              إدخال بيانات المخزون الجديد
            </h3>
            <p className="text-[10px] text-gray-400 font-mono mt-1 uppercase tracking-widest">Inventory Management System v2.0</p>
          </div>

          <form onSubmit={handleAddTrophy} className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">الرقم التسلسلي / الكود</label>
                <div className="relative">
                  <Hash className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
                  <input 
                    required
                    type="text" 
                    value={newTrophy.serialNumber}
                    onChange={(e) => setNewTrophy({ ...newTrophy, serialNumber: e.target.value })}
                    className="w-full border border-brand-line pr-10 py-3 text-sm font-mono rounded"
                    placeholder="W-GLASS-001"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">نوع الدرع</label>
                <select 
                  value={newTrophy.type}
                  onChange={(e) => setNewTrophy({ ...newTrophy, type: e.target.value as any })}
                  className="w-full border border-brand-line p-3 text-sm rounded bg-white"
                >
                  <option value="ready_made">درع جاهز (مورد)</option>
                  <option value="custom_acrylic">تصنيع أكريلك</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">اسم الدرع / الوصف الكامل</label>
              <input 
                required
                type="text" 
                value={newTrophy.name}
                onChange={(e) => setNewTrophy({ ...newTrophy, name: e.target.value })}
                className="w-full border border-brand-line p-3 text-sm rounded"
                placeholder="درع زجاجي مقاس كبير مع قاعدة خشبية"
              />
            </div>

            <div className="grid grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">الكمية</label>
                <input 
                  type="number" 
                  value={newTrophy.stock}
                  onChange={(e) => setNewTrophy({ ...newTrophy, stock: Number(e.target.value) })}
                  className="w-full border border-brand-line p-3 text-sm font-mono rounded"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">التكلفة (ر.س)</label>
                <input 
                  type="number" 
                  value={newTrophy.cost}
                  onChange={(e) => setNewTrophy({ ...newTrophy, cost: Number(e.target.value) })}
                  className="w-full border border-brand-line p-3 text-sm font-mono rounded"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">سعر البيع (ر.س)</label>
                <input 
                  type="number" 
                  value={newTrophy.price}
                  onChange={(e) => setNewTrophy({ ...newTrophy, price: Number(e.target.value) })}
                  className="w-full border border-brand-line p-3 text-sm font-mono rounded"
                />
              </div>
            </div>

            <button 
              type="submit"
              className="w-full py-4 bg-brand-ink text-white font-bold text-xs uppercase tracking-[0.2em] hover:bg-brand-accent transition-all flex items-center justify-center gap-3 rounded shadow-lg mt-4"
            >
              <Save className="w-4 h-4" />
              تأكيد وحفظ في المستودع
            </button>
          </form>
        </motion.div>
      ) : (
        <div className="bg-white border border-brand-line rounded-sm shadow-sm overflow-hidden">
          <table className="w-full text-right border-collapse">
            <thead className="bg-brand-summary border-b border-brand-line text-[10px] font-mono uppercase tracking-widest text-gray-500 font-bold">
              <tr>
                <th className="p-4">الكود السيادي</th>
                <th className="p-4">اسم الدرع / الوصف</th>
                <th className="p-4">التصنيف</th>
                <th className="p-4">المخزون المتوفر</th>
                <th className="p-4">سعر البيع</th>
                <th className="p-4 text-center">الإدارة</th>
              </tr>
            </thead>
            <tbody className="text-sm font-mono divide-y divide-brand-line">
              {loading ? (
                <tr><td colSpan={6} className="p-12 text-center text-gray-400 italic">جاري جلب بيانات المخزون...</td></tr>
              ) : filteredTrophies.length === 0 ? (
                <tr><td colSpan={6} className="p-12 text-center text-gray-400">لا توجد سجلات مطابقة في قاعدة البيانات.</td></tr>
              ) : filteredTrophies.map((t) => (
                <tr key={t.id} className="hover:bg-brand-bg/30 transition-colors">
                  <td className="p-4 font-bold text-gray-400 text-xs">#{t.serialNumber}</td>
                  <td className="p-4 font-sans font-bold text-brand-ink">{t.name}</td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 font-mono text-[9px] uppercase font-bold rounded-sm tracking-widest ${t.type === 'ready_made' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'}`}>
                      {t.type === 'ready_made' ? 'Ready' : 'Custom'}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                       <div className={`w-1.5 h-1.5 rounded-full ${t.stock < 5 ? 'bg-red-500 animate-pulse' : 'bg-green-500'}`} />
                       <span className={`font-bold ${t.stock < 5 ? 'text-red-600' : 'text-brand-ink'}`}>{t.stock} <span className="text-[10px] font-normal text-gray-400 uppercase">Unit</span></span>
                    </div>
                  </td>
                  <td className="p-4 font-bold text-brand-accent">{t.price.toLocaleString()} <span className="text-[10px]">ر.س</span></td>
                  <td className="p-4">
                    <div className="flex items-center justify-center gap-3">
                      <button className="p-1.5 text-gray-400 hover:text-brand-accent rounded hover:bg-brand-bg transition-all"><Edit3 className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(t.id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded hover:bg-red-50 transition-all"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          <div className="p-4 bg-brand-summary border-t border-brand-line flex items-center justify-between opacity-50">
             <div className="flex items-center gap-4 text-[10px] font-mono uppercase tracking-widest">
               <span>Total Items: {trophies.length}</span>
               <span className="w-px h-3 bg-gray-300" />
               <span>Low Stock: {trophies.filter(t => t.stock < 5).length}</span>
             </div>
             <div className="text-[9px] font-mono">DATABASE_SYNC_STATUS: ACTIVE</div>
          </div>
        </div>
      )}
    </div>
  );
}
