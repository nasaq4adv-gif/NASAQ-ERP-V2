export type OrderStatus = 'pending' | 'in_progress' | 'completed' | 'delivered' | 'cancelled';

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  orderDate: string;
  deliveryDate?: string;
  status: OrderStatus;
  totalAmount: number;
  discount: number;
  netAmount: number;
  paidAmount: number;
  remainingAmount: number;
  notes?: string;
}

export type ServiceType = 
  | 'PAPER_PRINTS' 
  | 'STICKERS' 
  | 'STICKER_PRINT_CUT' 
  | 'BANNER' 
  | 'STANDS' 
  | 'ACRYLIC' 
  | 'TROPHIES' 
  | 'FOREX_CUBES' 
  | 'LUMINOUS_BOXES' 
  | 'THREE_D_LETTERS' 
  | 'PAPER_CUPS' 
  | 'PAPER_BOXES' 
  | 'UV_DTF' 
  | 'OTHER';

export interface OrderItem {
  id: string;
  orderId: string;
  type: ServiceType;
  details: any; // Complex object based on type
  unitPrice: number;
  quantity: number;
  subtotal: number;
  notes?: string;
}

export interface Trophy {
  id: string;
  serialNumber: string;
  name: string;
  type: 'ready_made' | 'custom_acrylic';
  stock: number;
  cost: number;
  price: number;
}

export interface Employee {
  id: string;
  name: string;
  position: string;
  baseSalary: number;
}

export type LedgerType = 'salary_payment' | 'deduction' | 'advance' | 'bonus';

export interface EmployeeLedger {
  id: string;
  employeeId: string;
  date: string;
  amount: number;
  type: LedgerType;
  notes?: string;
}
