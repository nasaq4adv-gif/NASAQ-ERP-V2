import React from 'react';
import { Feather } from 'lucide-react';

interface PrintHeaderProps {
  title: string;
  subtitle?: string;
  refNumber?: string;
}

export const PrintHeader = ({ title, subtitle, refNumber }: PrintHeaderProps) => (
  <div className="flex flex-col gap-6 mb-10 border-b-2 border-brand-ink pb-8" dir="rtl">
    <div className="flex justify-between items-center">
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
        <p className="text-[10px] text-gray-400">REF: {refNumber || 'AUTO_GEN_001'}</p>
      </div>
    </div>
    <div className="bg-brand-accent text-white p-4 text-center">
      <h2 className="text-xl font-bold uppercase tracking-[0.2em]">{title}</h2>
      {subtitle && <p className="text-[10px] mt-1 opacity-60 italic">{subtitle}</p>}
    </div>
  </div>
);

export const PrintFooter = () => (
  <div className="mt-20 flex justify-between items-end border-t border-brand-line pt-10" dir="rtl">
    <div className="text-center w-64 space-y-6">
       <p className="text-[12px] font-bold text-gray-400 uppercase tracking-widest border-b border-brand-line pb-2">ختم المؤسسة / الاعتماد</p>
       <div className="h-24 w-24 border-2 border-dashed border-brand-line mx-auto opacity-20" />
    </div>
    <div className="text-center w-64 space-y-4">
       <p className="text-[12px] font-bold text-gray-400 uppercase tracking-widest border-b border-brand-line pb-2">توقيع المستلم / العميل</p>
       <div className="h-20" />
       <p className="text-[10px] text-gray-300 font-mono italic">________________________</p>
    </div>
  </div>
);

interface WorkOrderTemplateProps {
  order: any;
  items: any[];
}

export const WorkOrderTemplate = ({ order, items }: WorkOrderTemplateProps) => (
  <div className="p-16 max-w-5xl mx-auto bg-white print:p-0 print:m-0" id="printable-work-order">
    <PrintHeader title="أمر تشغيل خارجي / داخلي" subtitle="Internal & External Technical Work Order" refNumber={`#WO-${order.id.slice(-6).toUpperCase()}`} />
    
    <div className="grid grid-cols-2 gap-10 mb-10 text-right">
       <div className="space-y-1">
          <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-widest">معلومات العميل</label>
          <p className="text-lg font-bold text-brand-ink">{order.customerName}</p>
          <p className="text-sm font-mono text-gray-500">{order.customerPhone}</p>
       </div>
       <div className="space-y-1 text-left">
          <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-widest">تاريخ التسليم المتوقع</label>
          <p className="text-lg font-bold text-brand-accent">{order.deliveryDate || 'لم يحدد'}</p>
       </div>
    </div>

    <table className="w-full text-right border-collapse mb-10">
      <thead className="bg-brand-bg border-2 border-brand-ink text-[10px] font-bold uppercase tracking-widest text-brand-ink">
        <tr>
          <th className="p-4 border-l border-brand-ink">البند</th>
          <th className="p-4 border-l border-brand-ink">التفاصيل الفنية</th>
          <th className="p-4 border-l border-brand-ink">الكمية</th>
          <th className="p-4">ملاحظات</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-brand-line border-x-2 border-b-2 border-brand-ink">
        {items.map((item, idx) => (
          <tr key={idx}>
            <td className="p-4 font-bold text-sm">{item.type}</td>
            <td className="p-4 text-xs">
               <pre className="font-sans whitespace-pre-wrap">{JSON.stringify(item.details, null, 2)}</pre>
            </td>
            <td className="p-4 font-mono font-bold">{item.quantity}</td>
            <td className="p-4 text-[10px] text-gray-500 italic">{item.notes || '-'}</td>
          </tr>
        ))}
      </tbody>
    </table>

    <PrintFooter />
  </div>
);

interface SalarySlipProps {
  employee: any;
  ledger: any[];
  month: string;
}

export const SalarySlipTemplate = ({ employee, ledger, month }: SalarySlipProps) => (
  <div className="p-16 max-w-5xl mx-auto bg-white" id="printable-salary-slip">
    <PrintHeader title="مسير راتب شهري" subtitle="Monthly Salary Disbursement Slip" refNumber={`#EMP-${employee.id.slice(-6).toUpperCase()}`} />

    <div className="grid grid-cols-3 gap-8 mb-10 text-right">
       <div>
          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">الموظف</label>
          <p className="text-lg font-bold text-brand-ink">{employee.name}</p>
          <p className="text-[10px] font-mono text-gray-400 uppercase">{employee.position}</p>
       </div>
       <div>
          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">الشهر</label>
          <p className="text-lg font-bold text-brand-ink">{month}</p>
       </div>
       <div className="text-left font-mono">
          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">الراتب الأساسي</label>
          <p className="text-xl font-bold text-brand-ink">{employee.baseSalary.toLocaleString()} ر.س</p>
       </div>
    </div>

    <div className="space-y-4 mb-10">
       <h4 className="text-[11px] font-extrabold text-brand-ink uppercase tracking-[0.2em] border-r-4 border-brand-accent pr-3">تفاصيل العمليات المالية</h4>
       <table className="w-full text-right border-collapse border border-brand-line">
         <thead className="bg-brand-summary text-[10px] font-bold text-gray-500 uppercase tracking-widest">
           <tr>
             <th className="p-4 border-b border-brand-line">التفاصيل</th>
             <th className="p-4 border-b border-brand-line">المبلغ (مدين)</th>
             <th className="p-4 border-b border-brand-line">المبلغ (دائن)</th>
           </tr>
         </thead>
         <tbody className="divide-y divide-brand-line text-sm font-mono">
           {ledger.map((entry, idx) => (
             <tr key={idx}>
               <td className="p-4">{entry.notes || '-'}</td>
               <td className="p-4 text-red-500">{entry.type === 'deduction' ? entry.amount.toLocaleString() : '-'}</td>
               <td className="p-4 text-green-500">{entry.type !== 'deduction' ? entry.amount.toLocaleString() : '-'}</td>
             </tr>
           ))}
         </tbody>
       </table>
    </div>

    <div className="bg-brand-bg p-6 flex justify-between items-center mb-10 border-2 border-brand-ink">
       <span className="text-[12px] font-extrabold uppercase tracking-widest text-brand-ink">إجمالي المستلم الصافي</span>
       <span className="text-3xl font-black font-mono text-brand-accent">12,450.00 ر.س</span>
    </div>

    <div className="flex justify-between items-end mt-20 pt-10 border-t border-brand-line">
       <div className="text-center w-64 space-y-6">
          <p className="text-[12px] font-bold text-gray-400 uppercase tracking-widest border-b border-brand-line pb-2">توقيع الموظف</p>
          <div className="h-16" />
          <p className="text-[10px] text-gray-300 font-mono italic">________________________</p>
       </div>
       <div className="text-center w-64 space-y-6">
          <p className="text-[12px] font-bold text-gray-400 uppercase tracking-widest border-b border-brand-line pb-2">توقيع المدير المسؤول</p>
          <div className="h-16" />
          <p className="text-[10px] text-gray-300 font-mono italic">________________________</p>
       </div>
    </div>
  </div>
);
