export type User = {
  userId: number;
  phone: string;
  fullName: string;
  email?: string | null;
  role: string;
  branchId: number;
  branchName: string;
  companyId: number;
  companyName: string;
  accessActive: boolean;
  accessState: string;
  permissions: string[];
  branchScopes?: number[];
  businessType?: string | null;
  businessCategory?: string | null;
  trialEndsAt?: string | null;
  subscriptionPaidUntil?: string | null;
};

export type AuthResponse = {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
};

export type OtpRequestResponse = { developmentOtp?: string | null };

export type Customer = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  gstin: string | null;
  billingAddress: string | null;
  preferredCommunication?: 'SMS' | 'EMAIL' | 'WHATSAPP';
  customerType?: 'INDIVIDUAL' | 'COMPANY';
  linkedCompanyId?: number | null;
  walletBalance?: number;
  openingBalance?: number;
};

export type CustomerAddress = {
  id: number;
  entityId: number;
  addressType: 'CUSTOMER';
  lineOne: string;
  lineTwo: string | null;
  country: string | null;
  state: string | null;
  city: string | null;
  postalCode: string | null;
};

export type SupplierAddress = {
  id: number;
  entityId: number;
  addressType: 'SUPPLIER';
  lineOne: string;
  lineTwo: string | null;
  country: string | null;
  state: string | null;
  city: string | null;
  postalCode: string | null;
};

export type Supplier = {
  id: number;
  name: string;
  contact: string | null;
  email: string | null;
  phone: string | null;
  companyName: string | null;
  gstin: string | null;
  panNumber: string | null;
  billingAddress: string | null;
  shippingAddress: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  country: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankIfsc: string | null;
  bankAccountHolderName: string | null;
  supplierType: string | null;
  suppliedCategories: string | null;
  defaultTaxPercent: string | null;
  priceListNotes: string | null;
  totalPurchaseAmount: string | null;
  totalPaid: string | null;
  outstandingBalance: string | null;
  lastPurchaseAt: string | null;
};

export type StaffMember = {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  address: string | null;
  role: string;
  branchId: number;
  branchName: string;
  active: boolean;
  gender: string | null;
  dateOfBirth: string | null;
  employeeNo: string | null;
};

export type Branch = {
  id: number;
  name: string;
  code: string;
  address: string | null;
  gstNo: string | null;
};

export type BillPaymentMode = 'CASH' | 'CARD' | 'UPI' | 'BANK_TRANSFER' | 'CREDIT' | 'CHEQUE';
export type BillValueType = 'FIXED' | 'PERCENT';

export type BillLineInput = {
  inventoryId: number | null;
  variantId: number | null;
  description: string;
  quantity: number;
  rate: number;
  discountValue?: number;
  discountType?: BillValueType;
  taxValue?: number | null;
  taxType?: BillValueType;
};

export type BillInput = {
  invoiceNo: string;
  customerName: string;
  customerId: number | null;
  branchId: number;
  lines: BillLineInput[];
  paymentMode?: BillPaymentMode;
  taxGroupId?: number | null;
  taxRateId?: number | null;
  taxRatePercent?: number;
  discountValue?: number;
  discountType?: BillValueType;
  walletAmountApplied?: number;
};

export type BillLine = {
  id: number;
  description: string;
  inventoryId: number | null;
  variantId: number | null;
  quantity: number;
  rate: number;
  lineAmount: number;
  discountValue?: number;
  discountType?: BillValueType;
  discountAmount?: number;
  taxValue?: number | null;
  taxType?: BillValueType;
  taxAmount?: number;
};

export type Bill = {
  id: number;
  invoiceNo: string;
  customerName: string;
  customerId?: number | null;
  branchId: number;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  returnAmount?: number;
  discountAmount?: number;
  discountValue?: number;
  discountType?: BillValueType;
  paymentMode?: BillPaymentMode;
  taxGroupId?: number | null;
  taxGroupName?: string | null;
  taxRateId?: number | null;
  taxRateName?: string | null;
  taxRatePercent?: number;
  walletAmountUsed?: number;
  createdAt: string;
  items: string[];
  lines: BillLine[];
};

export type InventoryItem = {
  id: number; name: string; sku: string; itemCode: string | null; unitId: number; unitCode: string; unitName: string;
  categoryId: number | null; categoryName: string | null; reorderLevel: number; barcode: string | null; hsnCode?: string | null;
  taxPercent: number; taxMode: 'INCLUSIVE' | 'EXCLUSIVE'; lowStockAlertEnabled: boolean; expiryTracked: boolean;
  costPrice: number | null; sellingPrice: number | null; sellingPriceEditCount: number; sellingPriceEditsRemaining: number;
};

export type InventoryItemInput = {
  name: string; sku: string; itemCode?: string | null; unitId: number; categoryId: number | null; reorderLevel: number;
  barcode?: string | null; taxPercent?: number | null; taxMode?: 'INCLUSIVE' | 'EXCLUSIVE' | null;
  lowStockAlertEnabled?: boolean | null; expiryTracked?: boolean | null; costPrice?: number | null; sellingPrice?: number | null;
};

export type InventoryVariant = { id: number; inventoryItemId: number; name: string; sku: string; barcode: string | null; price: number; sellingPrice?: number | null };
export type InventoryVariantInput = { inventoryItemId: number; name: string; sku: string; barcode?: string | null; price: number };
export type InventoryStock = { id: number; branchId: number; inventoryItemId: number; variantId: number | null; location: string | null; onHand: number; reserved: number; incomingQuantity?: number; damagedQuantity?: number; availableQuantity?: number; reorderLevel?: number | null };
export type InventoryStockInput = { branchId: number; inventoryItemId: number; variantId: number | null; location?: string | null; onHand: number; reserved: number; reorderLevel?: number | null };
export type MeasureUnit = { id: number; name: string; code: string; sortIndex: number; decimalAllowed: boolean };
export type ItemCategory = { id: number; name: string; code: string; description: string | null; parentId: number | null; parentName: string | null; sortIndex: number };
export type TaxGroup = { id: number; name: string; ratePercent: number; components: string | null; active: boolean; sortIndex: number };

export type PurchaseItem = { id: number; inventoryItemId: number; variantId: number | null; sourceSalesLineId?: number | null; quantity: number; unitCost: number | null; discountValue: number; discountType: BillValueType; discountAmount: number; taxValue: number; taxType: BillValueType; taxAmount: number; amount: number | null };
export type Purchase = { id: number; branchId: number; supplierId: number; invoiceNumber: string | null; totalAmount: number; paidAmount: number; outstandingAmount: number; taxAmount?: number | null; taxType?: string | null; discountAmount?: number | null; discountType?: BillValueType | null; paymentMode?: BillPaymentMode | null; sourceSalesInvoiceId?: number | null; transactionDate: string | null; items: PurchaseItem[] };
export type PurchaseInput = { branchId: number; supplierId: number; invoiceNumber?: string | null; items: Array<{ inventoryItemId?: number | null; variantId?: number | null; quantity: number; unitCost?: number | null; discountValue?: number | null; discountType?: BillValueType | null; taxValue?: number | null; taxType?: BillValueType | null }>; payment?: number | null; taxAmount?: number | null; taxType?: string | null; discountAmount?: number | null; discountType?: BillValueType | null; paymentMode?: BillPaymentMode | null; transactionDate?: string | null };

export type OwnerDashboard = {
  sales: { totalSales: number; lastMonthSales: number; changePercent: number };
  purchases: { totalPurchases: number; totalPurchaseReturns: number; lastMonthPurchases: number; changePercent: number };
  profit: { totalProfit: number; profitMargin: number; breakeven: number };
  customerDues: { totalDue: number; overdueAmount: number; dueInDays: number };
  supplierPayments: { totalPayable: number; overduePayments: number; upcomingPayments: number };
  cashFlow: { inflow: number; outflow: number; netCashflow: number; bankBalance: number };
  businessCounts?: { totalBills: number; totalCustomers: number; totalSuppliers: number };
  branchCards?: { branchName: string; period: string; paymentMode: string; todaySales: number; todayPurchase: number; todayPurchaseReturn: number; availableStock: number; lowStockItems: number; pendingTransfers: number; cashCollection: number; onlinePayment: number; totalCustomers: number; totalExpenses: number; netProfit: number };
  paymentModeBreakdown?: Array<{ paymentMode: string; amount: number }>;
  recentTransactions?: Array<{ code: string; type: string; paymentMode: string; amount: number; status: string; createdAt: string | null }>;
};

export type CompanyProfile = { id: number; name: string; code: string; businessType?: string | null; businessCategory?: string | null; trialEndsAt: string | null; subscriptionPaidUntil: string | null; accessActive: boolean; accessState: string };
