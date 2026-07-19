import type { AuthResponse, Bill, BillInput, BillPaymentMode, Branch, CompanyProfile, Customer, CustomerAddress, InventoryItem, InventoryItemInput, InventoryStock, InventoryStockInput, InventoryVariant, InventoryVariantInput, ItemCategory, MeasureUnit, OtpRequestResponse, OwnerDashboard, Purchase, PurchaseInput, StaffMember, Supplier, SupplierAddress, TaxGroup, User } from './types';
import Constants from 'expo-constants';

function resolveApiUrl(): string {
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configuredUrl) return configuredUrl.replace(/\/$/, '');

  // During Expo development hostUri points to the computer running Metro.
  // The API runs on the same computer, but on Spring Boot's port 8085.
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const authority = hostUri.replace(/^https?:\/\//, '').split('/')[0];
    const hostname = authority.startsWith('[')
      ? authority.slice(1, authority.indexOf(']'))
      : authority.split(':')[0];
    if (hostname) return `http://${hostname}:8085`;
  }

  return 'http://10.0.2.2:8085';
}

export const API_URL = resolveApiUrl();

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError(`API se connect nahi ho saka (${API_URL})`, 0);
  }

  const text = await response.text();
  let payload: any = null;
  if (text) {
    try { payload = JSON.parse(text); } catch { payload = text; }
  }
  if (!response.ok) {
    throw new ApiError(payload?.message || 'Request failed', response.status, payload?.code);
  }
  return (payload?.data ?? payload) as T;
}

export const requestOtp = (identifier: string) =>
  request<OtpRequestResponse>('/api/v1/auth/otp/request', {
    method: 'POST', body: JSON.stringify({ identifier, phone: identifier }),
  });

export const verifyOtp = (identifier: string, code: string) =>
  request<AuthResponse>('/api/v1/auth/otp/verify', {
    method: 'POST', body: JSON.stringify({ identifier, phone: identifier, code }),
  });

export const getMe = (token: string) => request<User>('/api/v1/me', {}, token);
export const updateMe = (token: string, body: { fullName: string; email?: string | null }) => request<User>('/api/v1/me', { method: 'PUT', body: JSON.stringify(body) }, token);
export const getCompanyProfile = (token: string) => request<CompanyProfile>('/api/v1/company/profile', {}, token);
export const updateCompanyProfile = (token: string, name: string) => request<CompanyProfile>('/api/v1/company/profile', { method: 'PUT', body: JSON.stringify({ name }) }, token);
export const getOwnerDashboard = (token: string, companyId: number, filters?: { branchId?: number | null; paymentMode?: BillPaymentMode | 'ALL'; period?: 'ALL' | 'TODAY' | 'YESTERDAY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY' | 'CUSTOM'; from?: string; to?: string }) => {
  const query: string[] = [];
  const add = (key: string, value: string | number) => query.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  if (filters?.branchId != null) add('branchId', filters.branchId);
  if (filters?.paymentMode && filters.paymentMode !== 'ALL') add('paymentMode', filters.paymentMode);
  if (filters?.period) add('period', filters.period);
  if (filters?.from) add('from', filters.from);
  if (filters?.to) add('to', filters.to);
  return request<OwnerDashboard>(`/api/v1/dashboard/owner/${companyId}${query.length ? `?${query.join('&')}` : ''}`, {}, token);
};

type CustomerInput = Pick<Customer, 'name'> & Partial<Pick<Customer,
  'email' | 'phone' | 'gstin' | 'billingAddress' | 'preferredCommunication' | 'openingBalance'>>;

export const listCustomers = (token: string) => request<Customer[]>('/api/v1/customers', {}, token);
export const createCustomer = (token: string, body: CustomerInput) =>
  request<Customer>('/api/v1/customers', { method: 'POST', body: JSON.stringify(body) }, token);
export const updateCustomer = (token: string, id: number, body: CustomerInput) =>
  request<Customer>(`/api/v1/customers/${id}`, { method: 'PUT', body: JSON.stringify(body) }, token);
export const deleteCustomer = (token: string, id: number) =>
  request<void>(`/api/v1/customers/${id}`, { method: 'DELETE' }, token);

export type CustomerAddressInput = {
  lineOne: string;
  lineTwo?: string | null;
  country?: string | null;
  state?: string | null;
  city?: string | null;
  postalCode?: string | null;
};
export const listCustomerAddresses = (token: string, customerId: number) =>
  request<CustomerAddress[]>(`/api/v1/customers/${customerId}/addresses`, {}, token);
export const createCustomerAddress = (token: string, customerId: number, body: CustomerAddressInput) =>
  request<CustomerAddress>(`/api/v1/customers/${customerId}/addresses`, { method: 'POST', body: JSON.stringify(body) }, token);
export const updateCustomerAddress = (token: string, customerId: number, addressId: number, body: CustomerAddressInput) =>
  request<CustomerAddress>(`/api/v1/customers/${customerId}/addresses/${addressId}`, { method: 'PUT', body: JSON.stringify(body) }, token);
export const deleteCustomerAddress = (token: string, customerId: number, addressId: number) =>
  request<void>(`/api/v1/customers/${customerId}/addresses/${addressId}`, { method: 'DELETE' }, token);

export type SupplierInput = Pick<Supplier, 'name'> & Partial<Pick<Supplier,
  'contact' | 'email' | 'phone' | 'companyName' | 'gstin' | 'panNumber' |
  'billingAddress' | 'shippingAddress' | 'city' | 'state' | 'pincode' | 'country' |
  'bankName' | 'bankAccountNumber' | 'bankIfsc' | 'bankAccountHolderName' |
  'supplierType' | 'suppliedCategories' | 'priceListNotes'>> & { defaultTaxPercent?: number | null };

export const listSuppliers = (token: string) => request<Supplier[]>('/api/v1/suppliers', {}, token);
export const createSupplier = (token: string, body: SupplierInput) =>
  request<Supplier>('/api/v1/suppliers', { method: 'POST', body: JSON.stringify(body) }, token);
export const updateSupplier = (token: string, id: number, body: SupplierInput) =>
  request<Supplier>(`/api/v1/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(body) }, token);
export const deleteSupplier = (token: string, id: number) =>
  request<void>(`/api/v1/suppliers/${id}`, { method: 'DELETE' }, token);

export type SupplierAddressInput = CustomerAddressInput;
export const listSupplierAddresses = (token: string, supplierId: number) =>
  request<SupplierAddress[]>(`/api/v1/suppliers/${supplierId}/addresses`, {}, token);
export const createSupplierAddress = (token: string, supplierId: number, body: SupplierAddressInput) =>
  request<SupplierAddress>(`/api/v1/suppliers/${supplierId}/addresses`, { method: 'POST', body: JSON.stringify(body) }, token);
export const updateSupplierAddress = (token: string, supplierId: number, addressId: number, body: SupplierAddressInput) =>
  request<SupplierAddress>(`/api/v1/suppliers/${supplierId}/addresses/${addressId}`, { method: 'PUT', body: JSON.stringify(body) }, token);
export const deleteSupplierAddress = (token: string, supplierId: number, addressId: number) =>
  request<void>(`/api/v1/suppliers/${supplierId}/addresses/${addressId}`, { method: 'DELETE' }, token);

export type StaffInput = {
  phone: string;
  fullName: string;
  email?: string | null;
  address?: string | null;
  role: string;
  branchId: number;
  active?: boolean;
  gender?: string | null;
  dateOfBirth?: string | null;
  employeeNo?: string | null;
};

export const listStaff = (token: string) => request<StaffMember[]>('/api/v1/company/users', {}, token);
export const createStaff = (token: string, body: StaffInput) =>
  request<StaffMember>('/api/v1/company/users', { method: 'POST', body: JSON.stringify(body) }, token);
export const updateStaff = (token: string, id: number, body: StaffInput) =>
  request<StaffMember>(`/api/v1/company/users/${id}`, { method: 'PUT', body: JSON.stringify(body) }, token);
export const deleteStaff = (token: string, id: number) =>
  request<void>(`/api/v1/company/users/${id}`, { method: 'DELETE' }, token);
export const listBranches = (token: string) => request<Branch[]>('/api/v1/company/branches', {}, token);

export const listBills = (token: string) => request<Bill[]>('/api/v1/bills', {}, token);
export const getBill = (token: string, id: number) => request<Bill>(`/api/v1/bills/${id}`, {}, token);
export const getNextInvoiceNumber = (token: string, branchId: number) =>
  request<{ invoiceNo: string }>(`/api/v1/bills/next-invoice-number?branchId=${branchId}`, {}, token);
export const createBill = (token: string, body: BillInput) =>
  request<Bill>('/api/v1/bills', { method: 'POST', body: JSON.stringify(body) }, token);
export const updateBill = (token: string, id: number, body: BillInput) =>
  request<Bill>(`/api/v1/bills/${id}`, { method: 'PUT', body: JSON.stringify(body) }, token);
export const deleteBill = (token: string, id: number) =>
  request<void>(`/api/v1/bills/${id}`, { method: 'DELETE' }, token);

export const listInventoryItems = (token: string) => request<InventoryItem[]>('/api/v1/inventory/items', {}, token);
export const createInventoryItem = (token: string, body: InventoryItemInput) => request<InventoryItem>('/api/v1/inventory/items', { method: 'POST', body: JSON.stringify(body) }, token);
export const updateInventoryItem = (token: string, id: number, body: InventoryItemInput) => request<InventoryItem>(`/api/v1/inventory/items/${id}`, { method: 'PUT', body: JSON.stringify(body) }, token);
export const deleteInventoryItem = (token: string, id: number) => request<void>(`/api/v1/inventory/items/${id}`, { method: 'DELETE' }, token);
export const listMeasureUnits = (token: string) => request<MeasureUnit[]>('/api/v1/inventory/catalog/units', {}, token);
export const listItemCategories = (token: string) => request<ItemCategory[]>('/api/v1/inventory/catalog/categories', {}, token);
export type MeasureUnitInput = { name: string; code: string; sortIndex: number; decimalAllowed: boolean };
export const createMeasureUnit = (token: string, body: MeasureUnitInput) => request<MeasureUnit>('/api/v1/inventory/catalog/units', { method: 'POST', body: JSON.stringify(body) }, token);
export const updateMeasureUnit = (token: string, id: number, body: MeasureUnitInput) => request<MeasureUnit>(`/api/v1/inventory/catalog/units/${id}`, { method: 'PUT', body: JSON.stringify(body) }, token);
export const deleteMeasureUnit = (token: string, id: number) => request<void>(`/api/v1/inventory/catalog/units/${id}`, { method: 'DELETE' }, token);
export type ItemCategoryInput = { name: string; code: string; description?: string | null; parentId?: number | null; sortIndex: number };
export const createItemCategory = (token: string, body: ItemCategoryInput) => request<ItemCategory>('/api/v1/inventory/catalog/categories', { method: 'POST', body: JSON.stringify(body) }, token);
export const updateItemCategory = (token: string, id: number, body: Omit<ItemCategoryInput, 'parentId'>) => request<ItemCategory>(`/api/v1/inventory/catalog/categories/${id}`, { method: 'PUT', body: JSON.stringify(body) }, token);
export const deleteItemCategory = (token: string, id: number) => request<void>(`/api/v1/inventory/catalog/categories/${id}`, { method: 'DELETE' }, token);

export type TaxGroupInput = { name: string; ratePercent: number; components?: string | null; active: boolean; sortIndex: number };
export const listTaxGroups = (token: string) => request<TaxGroup[]>('/api/v1/tax-groups', {}, token);
export const createTaxGroup = (token: string, body: TaxGroupInput) => request<TaxGroup>('/api/v1/tax-groups', { method: 'POST', body: JSON.stringify(body) }, token);
export const updateTaxGroup = (token: string, id: number, body: TaxGroupInput) => request<TaxGroup>(`/api/v1/tax-groups/${id}`, { method: 'PUT', body: JSON.stringify(body) }, token);
export const deleteTaxGroup = (token: string, id: number) => request<void>(`/api/v1/tax-groups/${id}`, { method: 'DELETE' }, token);

export const listInventoryVariants = (token: string) => request<InventoryVariant[]>('/api/v1/inventory/variants', {}, token);
export const createInventoryVariant = (token: string, body: InventoryVariantInput) => request<InventoryVariant>('/api/v1/inventory/variants', { method: 'POST', body: JSON.stringify(body) }, token);
export const updateInventoryVariant = (token: string, id: number, body: InventoryVariantInput) => request<InventoryVariant>(`/api/v1/inventory/variants/${id}`, { method: 'PUT', body: JSON.stringify(body) }, token);
export const deleteInventoryVariant = (token: string, id: number) => request<void>(`/api/v1/inventory/variants/${id}`, { method: 'DELETE' }, token);

export const listInventoryStock = (token: string, branchId: number) => request<InventoryStock[]>(`/api/v1/inventory/stock?branchId=${branchId}`, {}, token);
export const createInventoryStock = (token: string, body: InventoryStockInput) => request<InventoryStock>('/api/v1/inventory/stock', { method: 'POST', body: JSON.stringify(body) }, token);
export const updateInventoryStock = (token: string, id: number, body: InventoryStockInput) => request<InventoryStock>(`/api/v1/inventory/stock/${id}`, { method: 'PUT', body: JSON.stringify(body) }, token);
export const deleteInventoryStock = (token: string, id: number) => request<void>(`/api/v1/inventory/stock/${id}`, { method: 'DELETE' }, token);

export const listPurchases = (token: string) => request<Purchase[]>('/api/v1/purchases', {}, token);
export const getPurchase = (token: string, id: number) => request<Purchase>(`/api/v1/purchases/${id}`, {}, token);
export const createPurchase = (token: string, body: PurchaseInput) => request<Purchase>('/api/v1/purchases', { method: 'POST', body: JSON.stringify(body) }, token);
export const updatePurchase = (token: string, id: number, body: PurchaseInput) => request<Purchase>(`/api/v1/purchases/${id}`, { method: 'PUT', body: JSON.stringify(body) }, token);
