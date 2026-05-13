/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  PlusSquare, 
  List, 
  Feather, 
  Users, 
  Wallet, 
  LogOut,
  ChevronRight,
  Menu,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from './lib/firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User } from 'firebase/auth';
import Dashboard from './components/Dashboard';
import OrderForm from './components/OrderForm';
import OrdersList from './components/OrdersList';
import Inventory from './components/Inventory';
import CustomersList from './components/CustomersList';
import EmployeeManagement from './components/EmployeeManagement';
import ExternalPrinters from './components/ExternalPrinters';
import CustomerDebts from './components/CustomerDebts';

type View = 'dashboard' | 'new_order' | 'orders_list' | 'inventory' | 'customers' | 'employees' | 'external' | 'customer_debts';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<View>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login failed', error);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center font-mono text-sm">
        <motion.div 
          animate={{ opacity: [0.5, 1, 0.5] }} 
          transition={{ repeat: Infinity, duration: 1.5 }}
          className="text-brand-ink"
        >
          جاري التحميل...
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border-2 border-brand-ink p-8 max-w-md w-full shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] flex flex-col items-center gap-6"
        >
          <div className="w-20 h-20 bg-brand-accent flex items-center justify-center rounded-xl shadow-lg border-2 border-white/20">
            <Feather className="w-10 h-10 text-white" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-2">مؤسسة نسق للدعاية والاعلان</h1>
            <p className="text-gray-500 font-mono text-sm italic">يرجى تسجيل الدخول للمتابعة</p>
          </div>
          <button 
            onClick={handleLogin}
            className="w-full py-4 bg-brand-accent text-white font-bold hover:opacity-90 transition-all flex items-center justify-center gap-3 border-2 border-transparent"
          >
            تسجيل الدخول بواسطة Google
          </button>
        </motion.div>
      </div>
    );
  }

  const menuItems = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
    { id: 'new_order', label: 'إضافة طلب جديد', icon: PlusSquare },
    { id: 'orders_list', label: 'قائمة الطلبات', icon: List },
    { id: 'inventory', label: 'مخزن الدروع', icon: Feather },
    { id: 'customers', label: 'العملاء', icon: Users },
    { id: 'customer_debts', label: 'مديونيات العملاء', icon: Wallet },
    { id: 'employees', label: 'الموظفين والرواتب', icon: Wallet },
    { id: 'external', label: 'المطابع الخارجية', icon: Feather },
  ];

  return (
    <div className="min-h-screen bg-brand-bg flex font-sans" dir="rtl">
      {/* Sidebar */}
      <AnimatePresence mode="wait">
        {isSidebarOpen && (
          <motion.aside 
            initial={{ x: 300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 300, opacity: 0 }}
            className="fixed lg:relative z-50 w-64 h-screen bg-brand-sidebar text-white flex flex-col border-l border-brand-line/10"
          >
            <div className="p-6 h-20 bg-white flex items-center justify-between border-b border-brand-line">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-brand-accent flex items-center justify-center rounded-lg shadow-sm">
                   <Feather className="w-6 h-6 text-white" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[12px] font-black text-brand-ink leading-none">NASAQ</span>
                  <span className="text-[7px] font-bold text-brand-accent tracking-tighter">FOR ADVERTISING</span>
                </div>
              </div>
              <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden text-brand-ink/60 hover:text-brand-ink">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <nav className="flex-1 overflow-y-auto mt-2">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id as View)}
                  className={`w-full flex items-center gap-3 px-6 py-4 transition-all group border-b border-white/5 ${
                    activeView === item.id ? 'bg-brand-accent text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'
                  }`}
                  style={item.id === 'external' ? { backgroundColor: '#151414' } : {}}
                >
                  <item.icon className={`w-4 h-4 transition-transform ${
                    activeView === item.id ? 'text-white' : 'text-white/40'
                  }`} />
                  <span className="font-medium text-xs">{item.label}</span>
                  {activeView === item.id && <ChevronRight className="w-4 h-4 mr-auto" />}
                </button>
              ))}
            </nav>

            <div className="p-4 mt-auto border-t border-white/5 bg-brand-ink/30 space-y-2">
               <p className="text-[10px] font-mono text-white/40 uppercase">الإحصائيات السريعة</p>
               <div className="text-[10px] font-mono text-white/60 space-y-1">
                 <p>الرواتب: 12,400 ر.س</p>
                 <p>السلفيات: 850 ر.س</p>
               </div>
            </div>

            <div className="p-6 border-t border-white/5 bg-brand-ink/50">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 rounded-sm overflow-hidden border border-white/10">
                  <img src={user.photoURL || ''} alt="" referrerPolicy="no-referrer" />
                </div>
                <div className="overflow-hidden">
                  <p className="text-[10px] font-bold truncate tracking-tight">{user.displayName}</p>
                  <p className="text-[9px] text-white/40 truncate font-mono">{user.email}</p>
                </div>
              </div>
              <button 
                onClick={handleLogout}
                className="w-full py-2 border border-white/10 text-[10px] font-bold hover:bg-white hover:text-brand-sidebar transition-all flex items-center justify-center gap-2 rounded-sm"
              >
                <LogOut className="w-3 h-3" />
                خروج
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-brand-line px-8 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center gap-6">
            {!isSidebarOpen && (
              <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-brand-ink hover:bg-brand-bg transition-colors border border-brand-line rounded">
                <Menu className="w-5 h-5" />
              </button>
            )}
            <h2 className="text-base font-extrabold text-brand-ink tracking-tight">
              {menuItems.find(m => m.id === activeView)?.label || 'الصفحة الرئيسية'}
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono text-brand-ink/60">
             <span>التاريخ: {new Date().toLocaleDateString('ar-SA')}</span>
             <span className="w-px h-4 bg-brand-line" />
             <span>المستخدم: {user.displayName}</span>
          </div>
        </header>

        {/* View Content */}
        <div className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="p-8"
            >
              <div className="max-w-7xl mx-auto">
                {activeView === 'dashboard' && <Dashboard />}
                {activeView === 'new_order' && <OrderForm />}
                {activeView === 'orders_list' && <OrdersList />}
                {activeView === 'inventory' && <Inventory />}
                {activeView === 'customers' && <CustomersList />}
                {activeView === 'employees' && <EmployeeManagement />}
                {activeView === 'external' && <ExternalPrinters />}
                {activeView === 'customer_debts' && <CustomerDebts />}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
