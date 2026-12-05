// Shapes returned by the SPMS API. Prisma Decimals arrive as strings — use num() from format.ts.
export type Role = 'ADMIN' | 'CASHIER';
export type PlotStatus = 'AVAILABLE' | 'RESERVED' | 'BOOKED' | 'SOLD';
export type SizeUnit = 'MARLA' | 'KANAL' | 'SQFT';
export type PlotCategory = 'RESIDENTIAL' | 'COMMERCIAL';
export type PlotAttribute = 'CORNER' | 'PARK_FACING' | 'BOULEVARD' | 'MAIN_ROAD';
export type PaymentType = 'FULL' | 'INSTALLMENT';
export type Frequency = 'MONTHLY' | 'QUARTERLY';
export type BookingStatus = 'ACTIVE' | 'PAID' | 'CANCELLED';
export type InstallmentStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';
export type PaymentMode = 'CASH' | 'BANK_TRANSFER' | 'CHEQUE' | 'ONLINE';
export type LeadStatus = 'NEW' | 'CONTACTED' | 'CONVERTED' | 'CLOSED';
type Dec = string | number;

export interface User { id: string; name: string; email: string; role: Role; isActive?: boolean; createdAt?: string }
export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number; pages: number }

export interface Society {
  id: string; name: string; tagline?: string; description?: string; address?: string; city?: string; phone?: string; email?: string;
  logoUrl?: string; masterPlanUrl?: string; lateFeeEnabled: boolean; lateFeeType: 'FLAT' | 'PERCENT'; lateFeeValue: Dec; graceDays: number;
}

export interface Phase { id: string; name: string; description?: string; sortOrder: number; blocks: BlockSummary[] }
export interface BlockSummary { id: string; name: string; counts: Record<string, number> }

export interface Plot {
  id: string; plotNumber: string; size: Dec; sizeUnit: SizeUnit; category: PlotCategory; attributes: PlotAttribute[];
  basePrice?: Dec; extraCharges?: Dec; totalPrice: Dec; status: PlotStatus; description?: string; isFeatured: boolean; blockId?: string;
  block: { id: string; name: string; phaseId?: string; phase: { id: string; name: string } };
  bookings?: { id: string; bookingNo: string; status?: BookingStatus; customer: { fullName: string; id?: string; cnic?: string } }[];
}

export interface Customer {
  id: string; fullName: string; cnic: string; phone: string; email?: string; address?: string;
  nomineeName?: string; nomineeCnic?: string; nomineeRelation?: string; _count?: { bookings: number }; bookings?: Booking[];
}

export interface Installment {
  id: string; number: number; label: string; dueDate: string; amountDue: number; amountPaid: number; lateFee: number;
  balance: number; status: InstallmentStatus; daysOverdue: number; locked: boolean;
}

export interface Summary {
  netAmount: number; lateFees: number; totalDue: number; totalPaid: number; remaining: number;
  nextDue: { installmentId: string; label: string; dueDate: string; amount: number } | null; overdueAmount: number; overdueCount: number;
}

export interface Payment {
  id: string; receiptNo: string; amount: Dec; mode: PaymentMode; reference?: string; paidAt: string; createdAt: string; notes?: string;
  isReversed: boolean; reversalOfId?: string; collectedBy?: { name: string };
  booking?: { bookingNo: string; customer: { fullName: string }; plot: { plotNumber: string; block: { name: string; phase?: { name: string } } } };
}

export interface Booking {
  id: string; bookingNo: string; paymentType: PaymentType; totalAmount: Dec; discount: Dec; netAmount: Dec; downPayment: Dec;
  installmentCount: number; frequency?: Frequency; startDate: string; status: BookingStatus; isCustomPlan: boolean; customPlanNote?: string;
  cancelReason?: string; createdAt: string; customer: Customer; plot: Plot; createdBy?: { name: string };
  installments?: Installment[]; payments?: Payment[]; summary?: Summary;
}

export interface Receipt {
  id: string; receiptNo: string; amount: number; mode: PaymentMode; reference?: string; paidAt: string; createdAt: string; notes?: string;
  isReversed: boolean; reversalOf: string | null; reversedBy: string | null; collectedBy: string;
  allocations: { label: string; number: number; dueDate: string; amount: number }[];
  booking: Booking; summary: Summary;
  society: { name: string; address?: string; city?: string; phone?: string; email?: string };
}

export interface Lead { id: string; name: string; phone: string; email?: string; message?: string; status: LeadStatus; notes?: string; createdAt: string; plot?: Plot }

export interface ReportColumn { key: string; header: string; format?: 'money' | 'date' | 'number' }
export interface Report { title: string; subtitle?: string; columns: ReportColumn[]; rows: Record<string, unknown>[]; totals?: Record<string, number>; extra?: Record<string, Record<string, number>> }
