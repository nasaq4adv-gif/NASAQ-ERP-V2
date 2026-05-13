import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  Calculator, 
  Save, 
  UserPlus,
  ChevronDown,
  Info,
  Feather
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { SERVICE_LABELS, STICKER_TYPES, THREE_D_LETTER_TYPES, STAND_TYPES } from '../constants';
import { ServiceType, OrderItem } from '../types';

export default function OrderForm() {
  const [items, setItems] = useState<Partial<OrderItem>[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [loading, setLoading] = useState(false);

  const addItem = (type: ServiceType) => {
    const newItem: Partial<OrderItem> = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      quantity: 1,
      unitPrice: 0,
      subtotal: 0,
      details: {},
      notes: ''
    };
    setItems([...items, newItem]);
  };

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const updateItemDetails = (id: string, details: any) => {
    setItems(items.map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, details: { ...item.details, ...details } };
        // Recalculate subtotal for this item type
        const subtotal = calculateSubtotal(updatedItem);
        return { ...updatedItem, subtotal };
      }
      return item;
    }));
  };

  const updateItemBasic = (id: string, field: string, value: any) => {
    setItems(items.map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value };
        const subtotal = calculateSubtotal(updatedItem);
        return { ...updatedItem, subtotal };
      }
      return item;
    }));
  };

  // Complex calculation logic based on user requirements
  const calculateSubtotal = (item: Partial<OrderItem>): number => {
    const d = item.details || {};
    const q = item.quantity || 0;
    const up = item.unitPrice || 0;

    switch (item.type) {
      case 'PAPER_PRINTS':
        // User: Measured per piece (with size)... price per piece
        return up * q;

      case 'STICKERS': {
        // Area = (w * h) / 10000. Total = area * up * q + installation + trip
        const area = ((d.width || 0) * (d.height || 0)) / 10000;
        let basePrice = area * up * q;
        if (d.withInstallation) {
          basePrice += (d.installationPricePerSqm || 0) * area * q;
        }
        if (d.isOutsideGizan) {
          basePrice += (d.tripPrice || 0);
        }
        return basePrice;
      }

      case 'STICKER_PRINT_CUT': {
        // Area consumed in sqm for the total quantity. 
        const totalArea = ((d.width || 0) * (d.height || 0) * q) / 10000;
        return totalArea * up;
      }

      case 'BANNER': {
        // If iron frame, usually calculated by sqm too.
        const area = ((d.width || 0) * (d.height || 0)) / 10000;
        if (d.subtype === 'with_iron') {
          return area * up * q; // up would be higher
        }
        return area * up * q;
      }

      case 'ACRYLIC': {
        const area = ((d.width || 0) * (d.height || 0)) / 10000;
        let total = area * up * q;
        if (d.needScrews) {
          total += (d.screwCount || 0) * (d.screwPrice || 0);
        }
        return total;
      }

      case 'TROPHIES':
        if (d.subtype === 'custom') {
          // By sqm area
          return (d.area || 0) * up * q;
        }
        // Ready-made is per unit
        return up * q;

      case 'THREE_D_LETTERS': {
        let total = (d.linearMeters || 0) * up;
        if (d.withCladding) {
          total += (d.claddingArea || 0) * (d.claddingPricePerSqm || 0);
        }
        return total;
      }

      case 'LUMINOUS_BOXES': {
        const area = ((d.width || 0) * (d.height || 0)) / 10000;
        return area * up * q;
      }

      case 'UV_DTF': {
        const area = ((d.width || 0) * (d.height || 0)) / 10000;
        return area * up * q;
      }

      case 'PAPER_CUPS':
      case 'PAPER_BOXES':
      case 'FOREX_CUBES':
      case 'STANDS':
        return up * q;

      default:
        return up * q;
    }
  };

  const totalAmount = useMemo(() => items.reduce((sum, item) => sum + (item.subtotal || 0), 0), [items]);
  const netAmount = totalAmount - discount;
  const remainingAmount = netAmount - paidAmount;

  const handleSubmit = async () => {
    if (!customerName || items.length === 0) return;
    setLoading(true);
    try {
      const orderData = {
        customerName,
        customerPhone,
        orderDate: new Date().toISOString(),
        deliveryDate: deliveryDate || null,
        status: 'pending',
        totalAmount,
        discount,
        netAmount,
        paidAmount,
        remainingAmount,
        notes,
        createdAt: serverTimestamp()
      };
      
      const orderRef = await addDoc(collection(db, 'orders'), orderData);
      
      for (const item of items) {
        await addDoc(collection(db, 'order_items'), {
          ...item,
          orderId: orderRef.id,
          createdAt: serverTimestamp()
        });
      }

      setItems([]);
      setCustomerName('');
      setCustomerPhone('');
      setNotes('');
      setDiscount(0);
      setPaidAmount(0);
      setDeliveryDate('');
      alert('تم حفظ الطلب بنجاح');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'orders');
    } finally {
      setLoading(false);
    }
  };

  const [deliveryDate, setDeliveryDate] = useState('');

  const sendWhatsApp = () => {
    if (!customerPhone) return;
    const message = `مرحباً ${customerName}, تم إنشاء طلبك بنجاح. الإجمالي: ${netAmount} ر.س. شكراً لتعاملك معنا.`;
    window.open(`https://wa.me/${customerPhone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  return (
    <div className="flex flex-col lg:flex-row gap-px bg-brand-line border border-brand-line min-h-[calc(100vh-10rem)] shadow-xl rounded-lg overflow-hidden">
      {/* Form Pane */}
      <div className="flex-1 bg-white p-8 space-y-8 overflow-y-auto">
        <div className="flex justify-between items-center border-b border-brand-line pb-4 mb-4">
          <h1 className="text-lg font-bold text-brand-ink">إنشاء طلب جديد | المطبوعات والاستكرات</h1>
          <div className="flex items-center gap-4 text-[10px] font-mono text-gray-400">
            <span>تلقائي الارتباط: {new Date().toLocaleTimeString()}</span>
          </div>
        </div>

        {/* Customer Information */}
        <section className="space-y-4">
          <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest block">معلومات العميل الأساسية</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-gray-400">اسم العميل</label>
              <input 
                type="text" 
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full border border-brand-line p-2.5 rounded text-sm focus:ring-1 focus:ring-brand-accent outline-none"
                placeholder="أدخل اسم العميل"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-gray-400">رقم الهاتف</label>
              <input 
                type="text" 
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full border border-brand-line p-2.5 rounded text-sm focus:ring-1 focus:ring-brand-accent outline-none"
                placeholder="05xxxxxxxx"
              />
            </div>
          </div>
        </section>

        {/* Service Selection */}
        <section className="space-y-4">
          <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest block font-mono">أضف خدمة (إضافة بنود جديدة)</label>
          <div className="flex flex-wrap gap-2">
            {Object.entries(SERVICE_LABELS).map(([type, label]) => (
              <button
                key={type}
                onClick={() => addItem(type as ServiceType)}
                className="px-3 py-1.5 border border-brand-line text-[11px] font-bold hover:bg-brand-accent hover:text-white hover:border-brand-accent transition-all flex items-center gap-2 rounded bg-brand-bg/30"
              >
                <Plus className="w-3 h-3" />
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* Items List */}
        <div className="space-y-6">
          <AnimatePresence>
            {items.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="border border-brand-line rounded-md p-6 bg-brand-bg/10 space-y-6 relative group"
              >
                <button 
                  onClick={() => removeItem(item.id!)} 
                  className="absolute top-4 left-4 text-gray-300 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-3">
                  <span className="bg-brand-ink text-white text-[10px] px-2 py-0.5 font-mono rounded">ITEM-{index + 1}</span>
                  <h4 className="text-sm font-bold border-b border-brand-line pb-1">{SERVICE_LABELS[item.type as ServiceType]}</h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    {/* START OF TYPE SPECIFIC FIELDS */}
                    {/* PAPER PRINTS */}
                    {item.type === 'PAPER_PRINTS' && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex-1">
                          <label className="text-[10px] font-bold text-gray-400 mb-1 block">المقاس (طول × عرض) سم</label>
                          <div className="flex gap-2">
                             <input type="number" placeholder="طول" className="w-full border border-brand-line p-2 rounded text-sm bg-white"
                               onChange={(e) => updateItemDetails(item.id!, { height: Number(e.target.value) })} />
                             <input type="number" placeholder="عرض" className="w-full border border-brand-line p-2 rounded text-sm bg-white"
                               onChange={(e) => updateItemDetails(item.id!, { width: Number(e.target.value) })} />
                          </div>
                        </div>
                        <div className="flex-1">
                          <label className="text-[10px] font-bold text-gray-400 mb-1 block">النوع</label>
                          <select className="w-full border border-brand-line p-2 rounded text-sm bg-white"
                            onChange={(e) => updateItemDetails(item.id!, { subtype: e.target.value })}>
                            <option value="card">طباعة كرت</option>
                            <option value="brochure">بروشور</option>
                            <option value="butter_paper">أوراق زبدة</option>
                            <option value="sandwich_paper">أوراق سندوتشات</option>
                            <option value="tag">تغريسة</option>
                            <option value="other">أخرى</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* STICKERS */}
                    {item.type === 'STICKERS' && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <label className="text-[10px] font-bold text-gray-400 mb-1 block">الطول (سم)</label>
                            <input type="number" className="w-full border border-brand-line p-2 rounded text-sm bg-white" 
                              onChange={(e) => updateItemDetails(item.id!, { height: Number(e.target.value) })} />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-gray-400 mb-1 block">العرض (سم)</label>
                            <input type="number" className="w-full border border-brand-line p-2 rounded text-sm bg-white" 
                              onChange={(e) => updateItemDetails(item.id!, { width: Number(e.target.value) })} />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-gray-400 mb-1 block">الخامة</label>
                            <select className="w-full border border-brand-line p-2 rounded text-sm bg-white"
                              onChange={(e) => updateItemDetails(item.id!, { material: e.target.value })}>
                              {STICKER_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="flex flex-col gap-2">
                            <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                              <input type="checkbox" className="w-3.5 h-3.5 rounded border-brand-line text-brand-accent" onChange={(e) => updateItemDetails(item.id!, { withInstallation: e.target.checked })} />
                              مع التركيب
                            </label>
                            {item.details?.withInstallation && (
                              <div className="flex flex-col gap-2 p-2 border border-brand-line rounded bg-white">
                                <input type="number" placeholder="سعر التركيب للمتر" className="w-full border border-brand-line p-2 rounded text-xs" 
                                  onChange={(e) => updateItemDetails(item.id!, { installationPricePerSqm: Number(e.target.value) })} />
                                <div className="space-y-1">
                                  <label className="text-[9px] text-gray-400 uppercase">الارتفاع / الوسيلة</label>
                                  <div className="flex flex-wrap gap-2">
                                    <label className="text-[9px] flex items-center gap-1"><input type="checkbox" onChange={(e) => updateItemDetails(item.id!, { needLadder: e.target.checked })} /> سلم</label>
                                    <label className="text-[9px] flex items-center gap-1"><input type="checkbox" onChange={(e) => updateItemDetails(item.id!, { needScaffolding: e.target.checked })} /> سقالة</label>
                                    <label className="text-[9px] flex items-center gap-1"><input type="checkbox" onChange={(e) => updateItemDetails(item.id!, { needCrane: e.target.checked })} /> ونش (على العميل)</label>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col gap-2">
                            <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                              <input type="checkbox" className="w-3.5 h-3.5 rounded border-brand-line text-brand-accent" onChange={(e) => updateItemDetails(item.id!, { isOutsideGizan: e.target.checked })} />
                              خارج جيزان (رسوم مشوار)
                            </label>
                            {item.details?.isOutsideGizan && (
                               <input type="number" placeholder="سعر المشوار" className="w-full border border-brand-line p-2 rounded text-xs bg-white" 
                                  onChange={(e) => updateItemDetails(item.id!, { tripPrice: Number(e.target.value) })} />
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* STICKER PRINT CUT */}
                    {item.type === 'STICKER_PRINT_CUT' && (
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <label className="text-[10px] font-bold text-gray-400 mb-1 block">طول الاستكر (سم)</label>
                          <input type="number" className="w-full border border-brand-line p-2 rounded text-sm bg-white" 
                            onChange={(e) => updateItemDetails(item.id!, { height: Number(e.target.value) })} />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-gray-400 mb-1 block">عرض الاستكر (سم)</label>
                          <input type="number" className="w-full border border-brand-line p-2 rounded text-sm bg-white" 
                            onChange={(e) => updateItemDetails(item.id!, { width: Number(e.target.value) })} />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-gray-400 mb-1 block">الخامة</label>
                          <select className="w-full border border-brand-line p-2 rounded text-sm bg-white"
                            onChange={(e) => updateItemDetails(item.id!, { material: e.target.value })}>
                            <option value="white">استكر أبيض</option>
                            <option value="clear">استكر شفاف</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* BANNER */}
                    {item.type === 'BANNER' && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400">المقاس (سم)</label>
                          <div className="flex gap-2">
                             <input type="number" placeholder="طول" className="w-full border border-brand-line p-2 rounded text-sm bg-white"
                               onChange={(e) => updateItemDetails(item.id!, { height: Number(e.target.value) })} />
                             <input type="number" placeholder="عرض" className="w-full border border-brand-line p-2 rounded text-sm bg-white"
                               onChange={(e) => updateItemDetails(item.id!, { width: Number(e.target.value) })} />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400">النوع</label>
                          <select className="w-full border border-brand-line p-2 rounded text-sm bg-white"
                            onChange={(e) => updateItemDetails(item.id!, { subtype: e.target.value })}>
                            <option value="no_iron">بدون حديد</option>
                            <option value="with_iron">مع حديد (فريم)</option>
                            <option value="ready_iron">حديد جاهز (شد فقط)</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* STANDS */}
                    {item.type === 'STANDS' && (
                      <div>
                        <label className="text-[10px] font-bold text-gray-400 mb-1 block">نوع الاستاند</label>
                        <select className="w-full border border-brand-line p-2 rounded text-sm bg-white"
                          onChange={(e) => updateItemDetails(item.id!, { subtype: e.target.value })}>
                          {STAND_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </div>
                    )}

                    {/* ACRYLIC */}
                    {item.type === 'ACRYLIC' && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-400">المقاس (سم)</label>
                            <div className="flex gap-2">
                               <input type="number" placeholder="طول" className="w-full border border-brand-line p-2 rounded text-sm bg-white"
                                 onChange={(e) => updateItemDetails(item.id!, { height: Number(e.target.value) })} />
                               <input type="number" placeholder="عرض" className="w-full border border-brand-line p-2 rounded text-sm bg-white"
                                 onChange={(e) => updateItemDetails(item.id!, { width: Number(e.target.value) })} />
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                            <input type="checkbox" className="w-3.5 h-3.5 rounded border-brand-line text-brand-accent" onChange={(e) => updateItemDetails(item.id!, { needScrews: e.target.checked })} />
                            مسامير ديكور
                          </label>
                          {item.details?.needScrews && (
                            <div className="flex gap-2 flex-1">
                               <input type="number" placeholder="عدد المسامير" className="w-full border border-brand-line p-2 rounded text-xs bg-white" 
                                  onChange={(e) => updateItemDetails(item.id!, { screwCount: Number(e.target.value) })} />
                               <input type="number" placeholder="سعر المسمار" className="w-full border border-brand-line p-2 rounded text-xs bg-white" 
                                  onChange={(e) => updateItemDetails(item.id!, { screwPrice: Number(e.target.value) })} />
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* TROPHIES */}
                    {item.type === 'TROPHIES' && (
                      <div className="space-y-4">
                        <select className="w-full border border-brand-line p-2 rounded text-sm bg-white"
                          onChange={(e) => updateItemDetails(item.id!, { subtype: e.target.value })}>
                          <option value="ready">درع جاهز (من المورد)</option>
                          <option value="custom">تصنيع أكريلك</option>
                        </select>
                        {item.details?.subtype === 'custom' && (
                          <div className="grid grid-cols-2 gap-2">
                             <input type="number" placeholder="المساحة (م2)" className="w-full border border-brand-line p-2 rounded text-xs bg-white" 
                                onChange={(e) => updateItemDetails(item.id!, { area: Number(e.target.value) })} />
                             <select className="w-full border border-brand-line p-2 rounded text-xs bg-white"
                               onChange={(e) => updateItemDetails(item.id!, { baseType: e.target.value })}>
                               <option value="ready_base">قاعدة جاهزة</option>
                               <option value="acrylic_base">قاعدة أكريلك</option>
                             </select>
                          </div>
                        )}
                        {item.details?.subtype === 'ready' && (
                          <input type="text" placeholder="ابحث عن الكود في المخزن..." className="w-full border border-brand-line p-2 rounded text-xs bg-white" 
                            onChange={(e) => updateItemDetails(item.id!, { serialNumber: e.target.value })} />
                        )}
                      </div>
                    )}

                    {/* 3D LETTERS */}
                    {item.type === 'THREE_D_LETTERS' && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <select className="w-full border border-brand-line p-2 rounded text-sm bg-white"
                            onChange={(e) => updateItemDetails(item.id!, { material: e.target.value })}>
                            {THREE_D_LETTER_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                          </select>
                          <input type="number" placeholder="الطول الكلي (متر طولي)" className="w-full border border-brand-line p-2 rounded text-sm bg-white" 
                            onChange={(e) => updateItemDetails(item.id!, { linearMeters: Number(e.target.value) })} />
                        </div>
                        <div className="flex items-center gap-4">
                          <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                            <input type="checkbox" className="w-3.5 h-3.5 rounded border-brand-line text-brand-accent" onChange={(e) => updateItemDetails(item.id!, { withCladding: e.target.checked })} />
                            مع كلادينج
                          </label>
                          {item.details?.withCladding && (
                            <div className="flex gap-2 flex-1">
                               <input type="number" placeholder="مساحة الكلادينج (م2)" className="w-full border border-brand-line p-2 rounded text-xs bg-white" 
                                  onChange={(e) => updateItemDetails(item.id!, { claddingArea: Number(e.target.value) })} />
                               <input type="number" placeholder="سعر المتر المربع" className="w-full border border-brand-line p-2 rounded text-xs bg-white" 
                                  onChange={(e) => updateItemDetails(item.id!, { claddingPricePerSqm: Number(e.target.value) })} />
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* OTHER / GENERIC FIELDS */}
                    {(item.type === 'FOREX_CUBES' || item.type === 'LUMINOUS_BOXES' || item.type === 'UV_DTF') && (
                      <div className="grid grid-cols-2 gap-2">
                        <input type="number" placeholder="الطول (سم)" className="w-full border border-brand-line p-2 rounded text-xs bg-white" 
                          onChange={(e) => updateItemDetails(item.id!, { height: Number(e.target.value) })} />
                        <input type="number" placeholder="العرض (سم)" className="w-full border border-brand-line p-2 rounded text-xs bg-white" 
                          onChange={(e) => updateItemDetails(item.id!, { width: Number(e.target.value) })} />
                      </div>
                    )}

                    {item.type === 'OTHER' && (
                      <input type="text" placeholder="اسم الخدمة / التفاصيل" className="w-full border border-brand-line p-2 rounded text-sm bg-white" 
                        onChange={(e) => updateItemDetails(item.id!, { customName: e.target.value })} />
                    )}

                    {/* External Printing Checkbox */}
                    <div className="pt-2 border-t border-brand-line/50">
                       <label className="flex items-center gap-2 text-[10px] font-bold text-gray-400 group-hover:text-brand-ink transition-colors cursor-pointer">
                          <input type="checkbox" className="w-3 h-3" onChange={(e) => updateItemDetails(item.id!, { isExternal: e.target.checked })} />
                          تنفيذ في مطبعة خارجية
                       </label>
                       {item.details?.isExternal && (
                         <div className="grid grid-cols-2 gap-2 mt-2">
                            <input type="text" placeholder="اسم المطبعة" className="w-full border border-brand-line p-1.5 rounded text-[10px] bg-white" 
                              onChange={(e) => updateItemDetails(item.id!, { externalPrinterName: e.target.value })} />
                            <input type="number" placeholder="التكلفة علينا" className="w-full border border-brand-line p-1.5 rounded text-[10px] bg-white" 
                              onChange={(e) => updateItemDetails(item.id!, { externalCost: Number(e.target.value) })} />
                         </div>
                       )}
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold text-gray-400">ملاحظات البند</label>
                      <textarea 
                        className="w-full border border-brand-line p-2 rounded text-sm h-16 bg-white"
                        placeholder="أضف أي تفاصيل خاصة..."
                        value={item.notes}
                        onChange={(e) => updateItemBasic(item.id!, 'notes', e.target.value)}
                      ></textarea>
                    </div>
                  </div>

                  <div className="space-y-4 bg-white p-4 border border-brand-line rounded-md">
                     <div className="grid grid-cols-2 gap-4">
                       <div className="space-y-1">
                         <label className="text-[10px] font-mono text-gray-500">الكمية</label>
                         <input 
                            type="number" 
                            value={item.quantity}
                            onChange={(e) => updateItemBasic(item.id!, 'quantity', Number(e.target.value))}
                            className="w-full border border-brand-line p-2.5 rounded text-sm font-mono"
                          />
                       </div>
                       <div className="space-y-1">
                         <label className="text-[10px] font-mono text-gray-500 font-bold italic">سعر الوحدة</label>
                         <input 
                            type="number" 
                            value={item.unitPrice}
                            onChange={(e) => updateItemBasic(item.id!, 'unitPrice', Number(e.target.value))}
                            className="w-full border-2 border-brand-accent/20 p-2.5 rounded text-sm font-mono text-brand-accent font-bold"
                          />
                       </div>
                     </div>
                     <div className="pt-4 border-t border-brand-line flex justify-between items-end">
                       <span className="text-[10px] uppercase font-mono text-gray-400">الإجمالي الفرعي للبند</span>
                       <span className="text-xl font-bold font-mono text-brand-ink">{(item.subtotal || 0).toLocaleString()} <span className="text-[10px]">ر.س</span></span>
                     </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {items.length === 0 && (
            <div className="p-12 text-center bg-brand-bg/20 border border-dashed border-brand-line rounded-lg text-gray-400 font-mono text-sm">
              لا توجد بنود مضافة.. ابدأ بالخدمة الرئيسية
            </div>
          )}
        </div>
      </div>

      {/* Summary Pane */}
      <div className="w-full lg:w-[360px] bg-brand-summary p-8 border-r border-brand-line flex flex-col">
        <h2 className="text-xs font-bold text-brand-ink uppercase tracking-wider border-b-2 border-brand-ink pb-2 mb-8">ملخص الحسابات التلقائي</h2>
        
        <div className="space-y-4 flex-1">
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-500 font-medium">إجمالي البنود:</span>
            <span className="font-mono font-bold">{totalAmount.toLocaleString()} ر.س</span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-500 font-medium">الخصم الممنوح:</span>
            <div className="flex items-center gap-2">
              <span className="text-red-500 font-bold">-</span>
              <input 
                type="number" 
                value={discount}
                onChange={(e) => setDiscount(Number(e.target.value))}
                className="w-20 bg-white border border-brand-line p-1 text-right text-red-500 font-mono font-bold rounded"
              />
            </div>
          </div>
          <div className="w-full h-px bg-brand-line my-4" />
          
          <div className="bg-white border border-brand-line p-6 rounded-lg text-center space-y-2 mt-8">
            <label className="text-[10px] font-bold text-gray-400 uppercase">الإجمالي النهائي</label>
            <div className="text-3xl font-bold font-mono text-brand-accent tracking-tighter">
              {netAmount.toLocaleString()} <span className="text-xs">ر.س</span>
            </div>
          </div>

          <div className="w-full h-px bg-brand-line my-4" />

          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-500 font-medium">المبلغ المدفوع:</span>
            <input 
              type="number" 
              value={paidAmount}
              onChange={(e) => setPaidAmount(Number(e.target.value))}
              className="w-24 bg-white border border-brand-line p-1 text-right font-mono font-bold rounded"
            />
          </div>

          <div className="flex justify-between items-center text-sm pt-2 border-t border-brand-line border-dashed">
            <span className="text-gray-500 font-medium font-bold">المبلغ المتبقي:</span>
            <span className={`font-mono font-bold ${remainingAmount > 0 ? 'text-red-500' : 'text-green-500'}`}>
              {remainingAmount.toLocaleString()} ر.س
            </span>
          </div>
        </div>

        <div className="mt-auto space-y-3 pt-8">
          <div className="space-y-1">
             <label className="text-[10px] font-bold text-gray-400">تاريخ التسليم المتوقع</label>
             <input 
                type="date" 
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full bg-white border border-brand-line p-2 text-xs rounded focus:outline-none font-mono"
              />
          </div>

          <div className="space-y-1">
             <label className="text-[10px] font-bold text-gray-400">ملاحظات نهائية</label>
             <textarea 
                placeholder="أضف أي تفاصيل خاصة بالتسليم..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-white border border-brand-line p-3 text-xs rounded h-20 focus:outline-none"
              />
          </div>
          <button 
            onClick={handleSubmit}
            disabled={loading || items.length === 0}
            className="w-full py-4 bg-brand-accent text-white font-bold rounded shadow-lg hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:bg-gray-300 disabled:shadow-none"
          >
            {loading ? <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}><Calculator className="w-5 h-5" /></motion.div> : <Save className="w-5 h-5" />}
            اعتماد وحفظ الطلب
          </button>
          
          <div className="grid grid-cols-2 gap-2">
            <button 
              onClick={sendWhatsApp}
              disabled={!customerPhone}
              className="py-3 border border-green-500 text-green-600 text-[10px] font-bold hover:bg-green-50 transition-all rounded flex items-center justify-center gap-1 disabled:opacity-30"
            >
              واتساب العميل
            </button>
            <button 
              onClick={() => window.print()}
              className="py-3 border border-brand-line text-[10px] font-bold text-gray-500 hover:bg-white transition-all rounded"
            >
              طباعة العرض
            </button>
          </div>
        </div>
      </div>
      {/* Print View (Hidden from screen, visible on print) */}
      <div className="hidden print:block fixed inset-0 bg-white z-[999]">
         {/* This renders only when printing */}
         {/* Since order is in state, we can use it to render a template */}
         <div className="p-10">
            <div className="flex justify-between items-start mb-10 border-b-2 border-brand-accent pb-8" dir="rtl">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-brand-accent rounded-lg flex items-center justify-center text-white shadow-md">
                  <Feather className="w-10 h-10" />
                </div>
                <div className="text-right">
                  <h1 className="text-2xl font-black text-brand-ink tracking-tight leading-none">مؤسسة نسق للدعاية والاعلان</h1>
                  <p className="text-[10px] font-bold text-brand-accent uppercase tracking-widest mt-1">Nasaq Advertising Establishment</p>
                </div>
              </div>
              <div className="text-left font-mono">
                <p className="text-[10px] text-gray-400">DATE: {new Date().toLocaleDateString()}</p>
                <p className="text-[10px] text-gray-400">REF: QUO-{Math.random().toString(36).slice(-6).toUpperCase()}</p>
              </div>
            </div>

            <div className="mb-8 text-right" dir="rtl">
              <h2 className="text-xl font-bold bg-brand-ink text-white p-2 text-center mb-6">عرض سعر / أمر عمل</h2>
              <div className="grid grid-cols-2 gap-4">
                <p className="font-bold">العميل: {customerName}</p>
                <p className="font-mono">هاتف: {customerPhone}</p>
              </div>
            </div>

            <table className="w-full text-right border-collapse mb-10" dir="rtl">
              <thead className="bg-brand-bg border-2 border-brand-ink text-[10px] font-bold uppercase tracking-widest text-brand-ink">
                <tr>
                  <th className="p-4 border-l border-brand-ink">البند</th>
                  <th className="p-4 border-l border-brand-ink">الكمية</th>
                  <th className="p-4 border-l border-brand-ink">السعر</th>
                  <th className="p-4">المجموع</th>
                </tr>
              </thead>
              <tbody className="border-x-2 border-b-2 border-brand-ink">
                {items.map((item, idx) => (
                  <tr key={idx} className="border-b border-brand-line">
                    <td className="p-4 font-bold text-sm">{item.type}</td>
                    <td className="p-4 font-mono">{item.quantity}</td>
                    <td className="p-4 font-mono">{item.unitPrice}</td>
                    <td className="p-4 font-mono font-bold">{(item.subtotal || 0).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-end mb-10" dir="rtl">
              <div className="w-64 space-y-2 font-bold">
                <div className="flex justify-between border-b border-brand-line pb-1">
                  <span>الإجمالي:</span>
                  <span>{totalAmount.toLocaleString()} ر.س</span>
                </div>
                <div className="flex justify-between border-b border-brand-line pb-1">
                  <span>الخصم:</span>
                  <span>{discount.toLocaleString()} ر.س</span>
                </div>
                <div className="flex justify-between text-lg text-brand-accent">
                  <span>الصافي:</span>
                  <span>{netAmount.toLocaleString()} ر.س</span>
                </div>
              </div>
            </div>

            <div className="mt-20 flex justify-between items-end border-t border-brand-line pt-10" dir="rtl">
              <div className="text-center w-64 space-y-6">
                 <p className="text-[12px] font-bold text-gray-400 uppercase tracking-widest border-b border-brand-line pb-2">ختم المؤسسة / الاعتماد</p>
                 <div className="h-24 w-24 border-2 border-dashed border-brand-line mx-auto opacity-20" />
              </div>
              <div className="text-center w-64 space-y-4">
                 <p className="text-[12px] font-bold text-gray-400 uppercase tracking-widest border-b border-brand-line pb-2">توقيع المستلم / العميل</p>
                 <div className="h-10" />
                 <p className="text-[10px] text-gray-300 font-mono italic">________________________</p>
              </div>
            </div>
         </div>
      </div>
    </div>
  );
}
