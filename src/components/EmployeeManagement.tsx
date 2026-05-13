import React, { useState, useEffect } from 'react';
import { 
  User, 
  Wallet, 
  Plus, 
  Minus, 
  Gift, 
  ArrowRightLeft,
  Calendar,
  DollarSign
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, getDocs, query, orderBy, where, serverTimestamp } from 'firebase/firestore';
import { Employee, EmployeeLedger, LedgerType } from '../types';
import { LEDGER_TYPE_LABELS } from '../constants';

export default function EmployeeManagement() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [ledgerEntries, setLedgerEntries] = useState<EmployeeLedger[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [modalType, setModalType] = useState<LedgerType | 'new_employee'>('salary_payment');

  const [formData, setFormData] = useState({
    name: '',
    position: '',
    baseSalary: 0,
    amount: 0,
    notes: '',
    date: new Date().toISOString().split('T')[0]
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const empSnap = await getDocs(query(collection(db, 'employees'), orderBy('name', 'asc')));
      const empList: Employee[] = [];
      empSnap.forEach(doc => empList.push({ id: doc.id, ...doc.data() } as Employee));
      setEmployees(empList);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'employees');
    } finally {
      setLoading(false);
    }
  };

  const fetchLedger = async (empId: string) => {
    try {
      const q = query(collection(db, 'ledger'), where('employeeId', '==', empId), orderBy('date', 'desc'));
      const snap = await getDocs(q);
      const list: EmployeeLedger[] = [];
      snap.forEach(doc => list.push({ id: doc.id, ...doc.data() } as EmployeeLedger));
      setLedgerEntries(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'ledger');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedEmployee) fetchLedger(selectedEmployee.id);
  }, [selectedEmployee]);

  const handleAddEmployee = async () => {
    try {
      await addDoc(collection(db, 'employees'), {
        name: formData.name,
        position: formData.position,
        baseSalary: Number(formData.baseSalary)
      });
      setShowAddModal(false);
      setFormData({ ...formData, name: '', position: '', baseSalary: 0 });
      fetchData();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'employees');
    }
  };

  const handleAddLedgerEntry = async () => {
    if (!selectedEmployee) return;
    try {
      await addDoc(collection(db, 'ledger'), {
        employeeId: selectedEmployee.id,
        amount: Number(formData.amount),
        type: modalType as LedgerType,
        notes: formData.notes,
        date: formData.date,
        createdAt: serverTimestamp()
      });
      setShowAddModal(false);
      setFormData({ ...formData, amount: 0, notes: '' });
      fetchLedger(selectedEmployee.id);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'ledger');
    }
  };

  // Stats calculation
  const totalReceived = ledgerEntries.reduce((sum, entry) => sum + entry.amount, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
      {/* Left Column: Employee List */}
      <div className="lg:col-span-1 space-y-6">
        <div className="flex items-center justify-between border-b border-brand-line pb-3">
          <h3 className="text-sm font-extrabold text-brand-ink uppercase tracking-tight">فريق العمل</h3>
          <button 
            onClick={() => { setModalType('new_employee'); setShowAddModal(true); }}
            className="p-1.5 border border-brand-line text-brand-accent hover:bg-brand-accent hover:text-white transition-colors rounded"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-3">
          {employees.map((emp) => (
            <button
              key={emp.id}
              onClick={() => setSelectedEmployee(emp)}
              className={`w-full text-right p-4 border transition-all flex items-center justify-between group rounded shadow-sm ${
                selectedEmployee?.id === emp.id 
                ? 'bg-brand-sidebar text-white border-brand-sidebar' 
                : 'bg-white border-brand-line hover:border-brand-accent'
              }`}
            >
              <div>
                <p className="font-bold text-sm tracking-tight">{emp.name}</p>
                <p className={`text-[10px] font-mono mt-0.5 ${selectedEmployee?.id === emp.id ? 'text-white/40' : 'text-gray-400'}`}>{emp.position}</p>
              </div>
              <ArrowRightLeft className={`w-3 h-3 transition-all ${selectedEmployee?.id === emp.id ? 'text-brand-accent' : 'text-gray-300 group-hover:text-brand-accent'}`} />
            </button>
          ))}
          {employees.length === 0 && !loading && (
            <div className="p-8 text-center border-2 border-dashed border-brand-line rounded text-gray-400 font-mono text-[10px] uppercase">
              No Employees Registered
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Ledger & Details */}
      <div className="lg:col-span-3 space-y-8">
        {selectedEmployee ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
            <div className="bg-white border border-brand-line p-8 rounded-sm shadow-sm space-y-8">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-brand-line pb-6">
                <div>
                  <h2 className="text-2xl font-extrabold text-brand-ink tracking-tighter">{selectedEmployee.name}</h2>
                  <div className="flex items-center gap-3 mt-1">
                     <span className="text-[10px] font-mono font-bold text-brand-accent uppercase tracking-widest">{selectedEmployee.position}</span>
                     <span className="w-1 h-1 bg-brand-line rounded-full" />
                     <span className="text-[10px] font-mono text-gray-400">ID: {selectedEmployee.id.slice(-6).toUpperCase()}</span>
                  </div>
                </div>
                <div className="bg-brand-summary p-4 px-6 border border-brand-line rounded text-center md:text-right">
                  <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest mb-1">الراتب الأساسي</p>
                  <p className="text-2xl font-bold font-mono text-brand-ink">{selectedEmployee.baseSalary.toLocaleString()} <span className="text-xs">ر.س</span></p>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] mb-4 block">العمليات المالية السريعة</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {(['salary_payment', 'deduction', 'advance', 'bonus'] as LedgerType[]).map((type) => (
                    <button
                      key={type}
                      onClick={() => { setModalType(type); setShowAddModal(true); }}
                      className="p-5 border border-brand-line hover:border-brand-accent hover:bg-brand-bg/50 transition-all flex flex-col items-center gap-3 group rounded"
                    >
                      <div className="p-2.5 rounded-full bg-brand-bg group-hover:bg-brand-accent transition-colors">
                        {type === 'salary_payment' && <Wallet className="w-4 h-4 text-brand-ink group-hover:text-white" />}
                        {type === 'deduction' && <Minus className="w-4 h-4 text-red-500 group-hover:text-white" />}
                        {type === 'advance' && <DollarSign className="w-4 h-4 text-blue-500 group-hover:text-white" />}
                        {type === 'bonus' && <Gift className="w-4 h-4 text-green-500 group-hover:text-white" />}
                      </div>
                      <span className="text-[10px] font-bold font-mono text-gray-500 group-hover:text-brand-ink transition-colors uppercase tracking-widest">{LEDGER_TYPE_LABELS[type]}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4">
               <h4 className="text-[11px] font-extrabold text-brand-ink uppercase tracking-widest border-l-4 border-brand-accent pl-3">السجل المالي التاريخي</h4>
               <div className="bg-white border border-brand-line rounded shadow-sm overflow-hidden">
                <table className="w-full text-right border-collapse">
                  <thead className="bg-brand-summary border-b border-brand-line text-[10px] font-mono text-gray-500 font-bold uppercase">
                    <tr>
                      <th className="p-4">التاريخ التقويمي</th>
                      <th className="p-4">نوع المعاملة</th>
                      <th className="p-4">المبلغ المالي</th>
                      <th className="p-4">ملاحظات التدقيق</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm font-mono divide-y divide-brand-line">
                    {ledgerEntries.map((entry) => (
                      <tr key={entry.id} className="hover:bg-brand-bg/30 transition-colors">
                        <td className="p-4 flex items-center gap-2 text-gray-400">
                          <Calendar className="w-3 h-3" />
                          {entry.date}
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded-sm font-bold text-[9px] uppercase tracking-widest ${
                            entry.type === 'deduction' ? 'bg-red-50 text-red-600' : 
                            entry.type === 'bonus' ? 'bg-green-50 text-green-600' :
                            entry.type === 'advance' ? 'bg-blue-50 text-blue-600' : 'bg-gray-50 text-gray-400'
                          }`}>
                            {entry.type}
                          </span>
                        </td>
                        <td className={`p-4 font-bold text-base ${entry.type === 'deduction' ? 'text-red-500' : 'text-brand-ink'}`}>
                          {entry.type === 'deduction' ? '-' : ''}{entry.amount.toLocaleString()} <span className="text-[9px]">ر.س</span>
                        </td>
                        <td className="p-4 text-xs text-gray-400 font-sans">{entry.notes || <span className="opacity-30 tracking-[4px]">----</span>}</td>
                      </tr>
                    ))}
                    {ledgerEntries.length === 0 && (
                      <tr><td colSpan={4} className="p-12 text-center text-gray-300 font-mono text-xs italic tracking-widest uppercase">No Financial Records Found</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="flex flex-col items-center justify-center p-32 bg-white border border-brand-line border-dashed rounded-lg font-mono text-[10px] uppercase tracking-[0.4em] text-gray-300">
            <User className="w-8 h-8 mb-6 opacity-20" />
            Select an employee to proceed
          </div>
        )}
      </div>

      {/* Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-brand-ink/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 10 }} 
              animate={{ scale: 1, opacity: 1, y: 0 }} 
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="bg-white border border-brand-line shadow-2xl p-8 max-w-lg w-full relative z-10 rounded"
            >
              <div className="border-b border-brand-line pb-4 mb-6 flex justify-between items-center">
                 <h3 className="text-sm font-extrabold text-brand-ink uppercase tracking-tight">
                  {modalType === 'new_employee' ? 'إضافة موظف جديد' : `تسجيل ${LEDGER_TYPE_LABELS[modalType as LedgerType]}`}
                 </h3>
                 <p className="text-[10px] font-mono text-gray-400">FIN_TRANS_ID_AUTO</p>
              </div>
              
              <div className="space-y-5">
                {modalType === 'new_employee' ? (
                  <>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">الاسم الكامل</label>
                      <input type="text" className="w-full border border-brand-line p-3 text-sm focus:border-brand-accent outline-none rounded bg-brand-bg/20" 
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">المسمى الوظيفي</label>
                      <input type="text" className="w-full border border-brand-line p-3 text-sm focus:border-brand-accent outline-none rounded bg-brand-bg/20" 
                        onChange={(e) => setFormData({ ...formData, position: e.target.value })} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">الراتب الأساسي</label>
                      <input type="number" className="w-full border border-brand-line p-3 text-sm focus:border-brand-accent outline-none rounded font-mono" 
                        onChange={(e) => setFormData({ ...formData, baseSalary: Number(e.target.value) })} />
                    </div>
                    <button onClick={handleAddEmployee} className="w-full py-4 bg-brand-accent text-white font-bold text-[11px] uppercase tracking-widest hover:opacity-90 transition-all rounded shadow-lg mt-4">إضافة الموظف للنظام</button>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">المبلغ (ر.س)</label>
                        <input type="number" className="w-full border border-brand-line p-3 text-sm focus:border-brand-accent outline-none rounded font-mono" 
                          onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">تاريخ الاستحقاق</label>
                        <input type="date" value={formData.date} className="w-full border border-brand-line p-3 text-sm focus:border-brand-accent outline-none font-mono rounded" 
                          onChange={(e) => setFormData({ ...formData, date: e.target.value })} />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">ملاحظات المعاملة / التبرير</label>
                      <textarea className="w-full border border-brand-line p-3 text-xs focus:border-brand-accent outline-none h-24 rounded" 
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}></textarea>
                    </div>
                    <button onClick={handleAddLedgerEntry} className="w-full py-4 bg-brand-ink text-white font-bold text-[11px] uppercase tracking-widest hover:bg-brand-accent transition-all rounded mt-4">اعتماد المعاملة المالية</button>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
