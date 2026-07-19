import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, useWindowDimensions } from 'react-native';
import { Pressable, ScrollView, Text, TextInput, View } from '../components/ThemedPrimitives';
import { ApiError, createBill, getBill, getNextInvoiceNumber, listCustomers, listInventoryItems, listInventoryStock, listInventoryVariants, updateBill } from '../api';
import type { Bill, BillInput, BillPaymentMode, BillValueType, Customer, InventoryItem, InventoryStock, InventoryVariant, User } from '../types';
import { colors } from '../theme';
import { darkPalette, useAppTheme } from '../ThemeContext';

type DraftLine = {
  key: string;
  inventoryId: number | null;
  variantId: number | null;
  description: string;
  quantity: string;
  rate: string;
  discount: string;
  discountType: BillValueType;
  tax: string;
  taxType: BillValueType;
};
type CatalogProduct = { key: string; inventoryId: number; variantId: number | null; name: string; sku: string; itemCode: string | null; barcode: string | null; price: number; tax: number; unitCode: string; categoryName: string | null };

const newLine = (): DraftLine => ({
  key: `${Date.now()}-${Math.random()}`,
  inventoryId: null,
  variantId: null,
  description: '',
  quantity: '1',
  rate: '0',
  discount: '0',
  discountType: 'PERCENT',
  tax: '0',
  taxType: 'PERCENT',
});
const modes: BillPaymentMode[] = ['CASH', 'CARD', 'UPI', 'BANK_TRANSFER', 'CREDIT', 'CHEQUE'];
const money = (value: number) => `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const nullableNumber = (value: string) => Math.max(0, Number(value) || 0);
const today = () => new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

export function Invoice({ token, user, editBillId, onClose, onSaved }: { token: string; user: User; editBillId: number | null; onClose: () => void; onSaved: () => void }) {
  const { isDark } = useAppTheme();
  const { width } = useWindowDimensions();
  const mobile = width < 768;
  const wide = width >= 1180;
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [variants, setVariants] = useState<InventoryVariant[]>([]);
  const [stock, setStock] = useState<InventoryStock[]>([]);
  const [invoiceNo, setInvoiceNo] = useState('');
  const [branchId, setBranchId] = useState(user.branchId);
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [paymentMode, setPaymentMode] = useState<BillPaymentMode>('CASH');
  const [discountValue, setDiscountValue] = useState('0');
  const [discountType, setDiscountType] = useState<BillValueType>('FIXED');
  const [walletAmount, setWalletAmount] = useState('0');
  const [lines, setLines] = useState<DraftLine[]>([newLine()]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerPickerOpen, setCustomerPickerOpen] = useState(false);
  const [productQuery, setProductQuery] = useState('');
  const [catalogWarning, setCatalogWarning] = useState<string | null>(null);
  const [category, setCategory] = useState('All');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const [customerRows, inventoryRows, variantRows, stockRows, billOrNext] = await Promise.all([
          listCustomers(token),
          listInventoryItems(token),
          listInventoryVariants(token),
          listInventoryStock(token, user.branchId),
          editBillId ? getBill(token, editBillId) : getNextInvoiceNumber(token, user.branchId),
        ]);
        if (!active) return;
        setCustomers(customerRows);
        setInventory(inventoryRows);
        setVariants(variantRows);
        setStock(stockRows);
        if (editBillId) {
          const bill = billOrNext as Bill;
          setInvoiceNo(bill.invoiceNo);
          setBranchId(bill.branchId);
          setCustomerId(bill.customerId ?? null);
          setCustomerName(bill.customerName);
          setPaymentMode(bill.paymentMode ?? 'CASH');
          setDiscountValue(String(bill.discountValue ?? 0));
          setDiscountType(bill.discountType ?? 'FIXED');
          setWalletAmount(String(bill.walletAmountUsed ?? 0));
          setLines(bill.lines.map((line) => ({
            key: String(line.id),
            inventoryId: line.inventoryId,
            variantId: line.variantId,
            description: line.description,
            quantity: String(line.quantity),
            rate: String(line.rate),
            discount: String(line.discountValue ?? 0),
            discountType: line.discountType ?? 'FIXED',
            tax: String(line.taxValue ?? bill.taxRatePercent ?? 0),
            taxType: line.taxType ?? 'PERCENT',
          })));
        } else {
          setInvoiceNo(billOrNext.invoiceNo);
        }
      } catch (nextError) {
        if (active) setError(nextError instanceof ApiError ? nextError.message : 'Invoice form load nahi hua.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [editBillId, token, user.branchId]);

  const selectedCustomer = customers.find((customer) => customer.id === customerId) ?? null;
  const filteredCustomers = useMemo(() => {
    const query = customerSearch.trim().toLowerCase();
    return customers.filter((customer) => !query || `${customer.name} ${customer.phone ?? ''} ${customer.email ?? ''} ${customer.gstin ?? ''}`.toLowerCase().includes(query)).slice(0, 12);
  }, [customerSearch, customers]);
  const showWalkIn = !customerSearch.trim() || 'walk-in customer'.includes(customerSearch.trim().toLowerCase());
  const catalogProducts = useMemo<CatalogProduct[]>(() => inventory.flatMap((item) => {
    const base: CatalogProduct = { key: `item-${item.id}`, inventoryId: item.id, variantId: null, name: item.name, sku: item.sku, itemCode: item.itemCode, barcode: item.barcode, price: item.sellingPrice ?? 0, tax: item.taxPercent ?? 0, unitCode: item.unitCode, categoryName: item.categoryName };
    const itemVariants = variants.filter((variant) => variant.inventoryItemId === item.id).map((variant): CatalogProduct => ({ key: `variant-${variant.id}`, inventoryId: item.id, variantId: variant.id, name: `${item.name} · ${variant.name}`, sku: variant.sku, itemCode: item.itemCode, barcode: variant.barcode, price: variant.sellingPrice ?? variant.price ?? item.sellingPrice ?? 0, tax: item.taxPercent ?? 0, unitCode: item.unitCode, categoryName: item.categoryName }));
    return [base, ...itemVariants];
  }), [inventory, variants]);
  const categories = useMemo(() => ['All', ...Array.from(new Set(inventory.map((item) => item.categoryName).filter((value): value is string => Boolean(value))))], [inventory]);
  const matchingProducts = useMemo(() => {
    const query = productQuery.trim().toLowerCase();
    return catalogProducts.filter((item) => {
      if (category !== 'All' && item.categoryName !== category) return false;
      return !query || `${item.name} ${item.sku} ${item.itemCode ?? ''} ${item.barcode ?? ''} ${item.categoryName ?? ''}`.toLowerCase().includes(query);
    });
  }, [catalogProducts, category, productQuery]);
  const filteredProducts = useMemo(() => productQuery.trim() ? matchingProducts : matchingProducts.slice(0, 5), [matchingProducts, productQuery]);
  const stockFor = (itemId: number, variantId: number | null) => stock
    .filter((row) => row.inventoryItemId === itemId && (row.variantId ?? null) === variantId)
    .reduce((sum, row) => sum + (row.availableQuantity ?? Math.max(0, row.onHand - row.reserved)), 0);

  const totals = useMemo(() => {
    const gross = lines.reduce((sum, line) => sum + nullableNumber(line.quantity) * nullableNumber(line.rate), 0);
    const lineDiscount = lines.reduce((sum, line) => {
      const base = nullableNumber(line.quantity) * nullableNumber(line.rate);
      const value = nullableNumber(line.discount);
      return sum + (line.discountType === 'PERCENT' ? base * Math.min(100, value) / 100 : Math.min(base, value));
    }, 0);
    const afterLines = Math.max(0, gross - lineDiscount);
    const billDiscount = discountType === 'PERCENT'
      ? afterLines * Math.min(100, nullableNumber(discountValue)) / 100
      : Math.min(afterLines, nullableNumber(discountValue));
    const ratio = afterLines > 0 ? billDiscount / afterLines : 0;
    const tax = lines.reduce((sum, line) => {
      const base = nullableNumber(line.quantity) * nullableNumber(line.rate);
      const discount = line.discountType === 'PERCENT'
        ? base * Math.min(100, nullableNumber(line.discount)) / 100
        : Math.min(base, nullableNumber(line.discount));
      const net = Math.max(0, base - discount) * (1 - ratio);
      return sum + (line.taxType === 'PERCENT' ? net * nullableNumber(line.tax) / 100 : nullableNumber(line.tax));
    }, 0);
    return { gross, lineDiscount, billDiscount, discount: lineDiscount + billDiscount, tax, taxable: Math.max(0, afterLines - billDiscount), total: Math.max(0, afterLines - billDiscount + tax) };
  }, [discountType, discountValue, lines]);

  const patchLine = (key: string, patch: Partial<DraftLine>) => setLines((rows) => rows.map((line) => line.key === key ? { ...line, ...patch } : line));
  const updateInvoiceDiscount = (value: string) => {
    const cleaned = value.replace(/[^0-9.]/g, '');
    const [whole = '', ...decimalParts] = cleaned.split('.');
    const normalized = decimalParts.length ? `${whole}.${decimalParts.join('').slice(0, 2)}` : whole;
    if (discountType === 'PERCENT' && normalized && Number(normalized) > 100) setDiscountValue('100');
    else setDiscountValue(normalized);
  };
  const normalizeInvoiceDiscount = () => {
    const value = discountType === 'PERCENT' ? Math.min(100, nullableNumber(discountValue)) : nullableNumber(discountValue);
    setDiscountValue(String(value));
  };
  const selectDiscountType = (type: BillValueType) => {
    setDiscountType(type);
    if (type === 'PERCENT' && nullableNumber(discountValue) > 100) setDiscountValue('100');
  };
  const removeLine = (key: string) => setLines((rows) => rows.length === 1 ? [newLine()] : rows.filter((line) => line.key !== key));
  const addProduct = (item: CatalogProduct) => {
    const available = stockFor(item.inventoryId, item.variantId);
    if (available <= 0) {
      setCatalogWarning(`${item.name} out of stock hai. Item invoice mein add nahi hua.`);
      return;
    }
    const existing = lines.find((line) => line.inventoryId === item.inventoryId && line.variantId === item.variantId);
    if (existing && nullableNumber(existing.quantity) >= available) {
      setCatalogWarning(`${item.name} ke sirf ${available} ${item.unitCode} available hain. Quantity aur nahi badh sakti.`);
      return;
    }
    setCatalogWarning(null);
    setLines((rows) => {
      if (existing) return rows.map((line) => line.key === existing.key ? { ...line, quantity: String(nullableNumber(line.quantity) + 1) } : line);
      const productLine: DraftLine = {
        ...newLine(),
        inventoryId: item.inventoryId,
        variantId: item.variantId,
        description: item.name,
        rate: String(item.price),
        tax: String(item.tax),
      };
      const onlyBlank = rows.length === 1 && !rows[0].description.trim();
      return onlyBlank ? [productLine] : [...rows, productLine];
    });
    setProductQuery('');
  };

  const selectCustomer = (customer: Customer | null) => {
    setCustomerId(customer?.id ?? null);
    setCustomerName(customer?.name ?? 'Walk-in Customer');
    setCustomerSearch('');
    setCustomerPickerOpen(false);
    if (!customer) setWalletAmount('0');
  };

  const save = async () => {
    setError(null);
    if (!invoiceNo.trim() || !customerName.trim()) {
      setError('Invoice number aur customer required hain.');
      return;
    }
    if (lines.some((line) => !line.description.trim() || nullableNumber(line.quantity) < 1)) {
      setError('Har item ka description aur quantity required hai.');
      return;
    }
    const body: BillInput = {
      invoiceNo: invoiceNo.trim(),
      customerName: customerName.trim(),
      customerId,
      branchId,
      paymentMode,
      discountValue: nullableNumber(discountValue),
      discountType,
      walletAmountApplied: customerId ? nullableNumber(walletAmount) : 0,
      taxGroupId: null,
      taxRateId: null,
      taxRatePercent: 0,
      lines: lines.map((line) => ({
        inventoryId: line.inventoryId,
        variantId: line.variantId,
        description: line.description.trim(),
        quantity: Math.max(1, Math.floor(nullableNumber(line.quantity))),
        rate: nullableNumber(line.rate),
        discountValue: nullableNumber(line.discount),
        discountType: line.discountType,
        taxValue: nullableNumber(line.tax),
        taxType: line.taxType,
      })),
    };
    setSaving(true);
    try {
      if (editBillId) await updateBill(token, editBillId, body);
      else await createBill(token, body);
      onSaved();
    } catch (nextError) {
      setError(nextError instanceof ApiError ? nextError.message : 'Invoice save nahi hua.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <View style={styles.loading}><ActivityIndicator color={colors.primary} size="large" /><Text style={styles.loadingText}>Sales workspace loading...</Text></View>;

  return (
    <View style={[styles.page, mobile && styles.mobilePage, isDark && styles.darkPage]}>
      <View style={[styles.heading, mobile && styles.mobileHeading]}>
        <Pressable onPress={onClose} style={styles.backButton}><Text style={styles.back}>‹</Text></Pressable>
        <View style={styles.headingCopy}>
          <Text style={[styles.title, isDark && styles.darkText]}>Sales & Billing</Text>
          <Text style={[styles.breadcrumb, isDark && styles.darkMuted]}>Home　›　Sales & Billing　›　{editBillId ? 'Edit Invoice' : 'New Invoice'}</Text>
        </View>
        <View style={styles.invoicePill}><Text style={styles.invoicePillLabel}>Invoice No.</Text><TextInput value={invoiceNo} onChangeText={setInvoiceNo} style={styles.invoicePillInput} /></View>
      </View>

      {error && <View style={styles.error}><Text style={styles.errorText}>{error}</Text></View>}

      <View style={[styles.customerBar, !wide && styles.customerBarWrap]}>
        <Pressable onPress={() => setCustomerPickerOpen((open) => !open)} style={[styles.infoCard, styles.customerCard]}><Text style={styles.fieldLabel}>Customer *</Text><View style={styles.customerSelectedRow}><View style={styles.selectedAvatar}><Text style={styles.selectedAvatarText}>{customerName.slice(0, 2).toUpperCase()}</Text></View><View style={styles.selectedCustomerCopy}><Text numberOfLines={1} style={styles.cleanInput}>{customerName}</Text><Text style={styles.infoHint}>{selectedCustomer?.phone || 'Walk-in sale'}</Text></View><Text style={styles.customerChevron}>{customerPickerOpen ? '⌃' : '⌄'}</Text></View></Pressable>
        <View style={styles.infoCard}><Text style={styles.fieldLabel}>Mobile</Text><Text style={styles.infoValue}>{selectedCustomer?.phone || 'Not available'}</Text></View>
        <View style={[styles.infoCard, styles.addressCard]}><Text style={styles.fieldLabel}>Billing Address</Text><Text numberOfLines={2} style={styles.infoValue}>{selectedCustomer?.billingAddress || 'Walk-in sale'}</Text></View>
        <View style={styles.infoCard}><Text style={styles.fieldLabel}>Invoice Date</Text><Text style={styles.infoValue}>▣　{today()}</Text></View>
        <View style={styles.infoCard}><Text style={styles.fieldLabel}>Salesman</Text><Text style={styles.infoValue} numberOfLines={1}>{user.fullName}</Text></View>
      </View>

      <View style={[styles.customerPicker, customerPickerOpen && styles.customerPickerRaised]}>
        <View style={[styles.customerSearchBox, customerPickerOpen && styles.customerSearchBoxActive]}><Text style={styles.customerSearchIcon}>⌕</Text><TextInput value={customerSearch} onFocus={() => setCustomerPickerOpen(true)} onChangeText={(value) => { setCustomerSearch(value); setCustomerPickerOpen(true); }} placeholder={`Search customer · ${customerName}`} placeholderTextColor="#98A2B3" style={styles.customerSearchInput} /><Pressable onPress={() => setCustomerPickerOpen((open) => !open)}><Text style={styles.customerSearchChevron}>{customerPickerOpen ? '⌃' : '⌄'}</Text></Pressable></View>
        {customerPickerOpen && <View style={styles.customerDropdown}><Text style={styles.customerDropdownLabel}>SELECT CUSTOMER</Text><ScrollView style={styles.customerResults} nestedScrollEnabled keyboardShouldPersistTaps="handled">
          {showWalkIn && <Pressable onPress={() => selectCustomer(null)} style={[styles.customerResult, customerId == null && styles.customerResultActive]}><View style={[styles.resultAvatar, styles.walkInAvatar]}><Text style={styles.walkInAvatarText}>WI</Text></View><View style={styles.resultCopy}><Text style={styles.resultName}>Walk-in Customer</Text><Text style={styles.resultMeta}>Quick sale without saved customer</Text></View>{customerId == null && <Text style={styles.resultCheck}>✓</Text>}</Pressable>}
          {filteredCustomers.map((customer) => <Pressable key={customer.id} onPress={() => selectCustomer(customer)} style={[styles.customerResult, customerId === customer.id && styles.customerResultActive]}><View style={styles.resultAvatar}><Text style={styles.resultAvatarText}>{customer.name.slice(0, 2).toUpperCase()}</Text></View><View style={styles.resultCopy}><Text style={styles.resultName}>{customer.name}</Text><Text numberOfLines={1} style={styles.resultMeta}>{customer.phone || 'No mobile'}{customer.email ? ` · ${customer.email}` : ''}</Text></View>{customerId === customer.id && <Text style={styles.resultCheck}>✓</Text>}</Pressable>)}
          {!showWalkIn && filteredCustomers.length === 0 && <View style={styles.noCustomer}><Text style={styles.noCustomerTitle}>No customer found</Text><Text style={styles.noCustomerText}>Name, mobile, email ya GSTIN se search karein.</Text></View>}
        </ScrollView></View>}
      </View>

      <View style={[styles.workspace, !wide && styles.workspaceStack]}>
        <View style={[styles.catalog, wide && styles.catalogWide]}>
          <View style={styles.tabs}><Text style={[styles.tab, styles.tabActive]}>Product Search</Text><Text style={styles.tab}>Recent Items</Text><Text style={styles.tab}>Favourite Items</Text></View>
          <View style={[styles.searchBox, productQuery.length > 0 && styles.searchBoxActive, isDark && styles.darkSearch, isDark && productQuery.length > 0 && styles.darkSearchActive]}><Text style={styles.searchIcon}>⌕</Text><TextInput value={productQuery} onChangeText={(value) => { setProductQuery(value); setCatalogWarning(null); }} onSubmitEditing={() => { if (filteredProducts.length === 1) addProduct(filteredProducts[0]); }} returnKeyType="search" placeholder="Search item, SKU, code or barcode..." placeholderTextColor="#98A2B3" style={[styles.searchInput, isDark && styles.darkText]} />{productQuery ? <Pressable onPress={() => { setProductQuery(''); setCatalogWarning(null); }}><Text style={styles.clearSearch}>×</Text></Pressable> : <Text style={styles.filterIcon}>⌘</Text>}</View>
          <View style={styles.resultSummary}><Text style={styles.resultSummaryText}>{productQuery.trim() ? `${matchingProducts.length} matching item${matchingProducts.length === 1 ? '' : 's'}` : `Showing ${filteredProducts.length} of ${matchingProducts.length} items`}</Text><Text style={styles.resultSummaryHint}>{productQuery.trim() ? 'Tap item to select' : 'Search to find more'}</Text></View>
          {catalogWarning && <View accessibilityRole="alert" style={[styles.stockWarning, isDark && styles.darkStockWarning]}><Text style={styles.stockWarningIcon}>!</Text><Text style={[styles.stockWarningText, isDark && styles.darkWarningText]}>{catalogWarning}</Text><Pressable onPress={() => setCatalogWarning(null)} hitSlop={8}><Text style={[styles.stockWarningClose, isDark && styles.darkWarningText]}>×</Text></Pressable></View>}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>{categories.map((value) => <Pressable key={value} onPress={() => setCategory(value)} style={[styles.category, category === value && styles.categoryActive]}><Text style={[styles.categoryText, category === value && styles.categoryTextActive]}>{value}</Text></Pressable>)}</ScrollView>
          <View style={styles.products}>
            {filteredProducts.length === 0 ? <View style={styles.emptyState}><Text style={styles.emptyTitle}>No products found</Text><Text style={styles.emptyText}>Search badlein ya custom item add karein.</Text></View> : filteredProducts.map((item, index) => { const available = stockFor(item.inventoryId, item.variantId); const outOfStock = available <= 0; return (
              <Pressable key={item.key} accessibilityLabel={`${item.name}, ${outOfStock ? 'out of stock' : `${available} available`}`} onPress={() => addProduct(item)} style={({ pressed }) => [styles.product, outOfStock && styles.productOutOfStock, isDark && outOfStock && styles.darkOutOfStock, pressed && styles.pressed]}>
                <View style={[styles.productIcon, { backgroundColor: ['#EEF1FF', '#E8F7EF', '#FFF3E5', '#FBEAF2'][index % 4] }]}><Text style={styles.productInitial}>{item.name.slice(0, 2).toUpperCase()}</Text></View>
                <View style={styles.productCopy}><Text numberOfLines={1} style={[styles.productName, outOfStock && styles.outOfStockName]}>{item.name}</Text><Text style={styles.productSku}>{item.sku}{item.variantId ? ' · Variant' : ''}</Text></View>
                <View style={styles.productRight}><Text style={[styles.productPrice, outOfStock && styles.outOfStockName]}>{money(item.price)}</Text><Text style={[styles.productStock, outOfStock && styles.outOfStockText]}>{outOfStock ? 'OUT OF STOCK' : `Stock: ${available} ${item.unitCode}`}</Text></View>
                <Text style={[styles.addProduct, outOfStock && styles.outOfStockAdd]}>{outOfStock ? '⊘' : '＋'}</Text>
              </Pressable>
            ); })}
          </View>
          <Pressable onPress={() => setLines((rows) => [...rows, newLine()])} style={styles.outlineButton}><Text style={styles.outlineButtonText}>＋ Add Custom Item</Text></Pressable>
        </View>

        <View style={[styles.cart, wide && styles.cartWide]}>
          <View style={styles.cartHead}><View><Text style={styles.panelTitle}>Invoice Items</Text><Text style={styles.panelSubtitle}>{lines.length} item line{lines.length === 1 ? '' : 's'} in this invoice</Text></View><View style={styles.cartActions}><Pressable onPress={() => setLines((rows) => [...rows, newLine()])} style={styles.smallAction}><Text style={styles.smallActionText}>＋ Custom</Text></Pressable><Pressable onPress={() => setLines([newLine()])} style={[styles.smallAction, styles.clearAction]}><Text style={styles.clearText}>⌫ Clear</Text></Pressable></View></View>
          <View style={styles.tableHeader}><Text style={[styles.th, styles.itemColumn]}>ITEM DETAILS</Text><Text style={styles.th}>QTY</Text><Text style={styles.th}>PRICE</Text><Text style={styles.th}>AMOUNT</Text></View>
          <View style={styles.lineList}>{lines.map((line, index) => {
            const amount = nullableNumber(line.quantity) * nullableNumber(line.rate);
            return <View key={line.key} style={styles.lineCard}>
              <View style={styles.lineTop}><View style={styles.lineNumber}><Text style={styles.lineNumberText}>{index + 1}</Text></View><TextInput value={line.description} onChangeText={(description) => patchLine(line.key, { description })} placeholder="Product / service name" placeholderTextColor="#98A2B3" style={styles.descriptionInput} /><Pressable onPress={() => removeLine(line.key)}><Text style={styles.remove}>⌫</Text></Pressable></View>
              <View style={styles.lineFields}>
                <View style={styles.quantityControl}><Pressable onPress={() => patchLine(line.key, { quantity: String(Math.max(1, nullableNumber(line.quantity) - 1)) })}><Text style={styles.step}>−</Text></Pressable><TextInput value={line.quantity} onChangeText={(quantity) => patchLine(line.key, { quantity })} keyboardType="number-pad" style={styles.quantityInput} /><Pressable onPress={() => patchLine(line.key, { quantity: String(nullableNumber(line.quantity) + 1) })}><Text style={styles.step}>＋</Text></Pressable></View>
                <View style={styles.lineField}><Text style={styles.lineFieldLabel}>Price ₹</Text><TextInput value={line.rate} onChangeText={(rate) => patchLine(line.key, { rate })} keyboardType="decimal-pad" style={styles.lineInput} /></View>
                <View style={styles.lineField}><Text style={styles.lineFieldLabel}>Disc. %</Text><TextInput value={line.discount} onChangeText={(discount) => patchLine(line.key, { discount, discountType: 'PERCENT' })} keyboardType="decimal-pad" style={styles.lineInput} /></View>
                <View style={styles.lineField}><Text style={styles.lineFieldLabel}>Tax %</Text><TextInput value={line.tax} onChangeText={(tax) => patchLine(line.key, { tax, taxType: 'PERCENT' })} keyboardType="decimal-pad" style={styles.lineInput} /></View>
                <View style={styles.amountField}><Text style={styles.lineFieldLabel}>Amount</Text><Text style={styles.lineAmount}>{money(amount)}</Text></View>
              </View>
            </View>;
          })}</View>
          <View style={styles.noteBlock}><Text style={styles.fieldLabel}>Add Order Note</Text><TextInput value={note} onChangeText={setNote} multiline maxLength={250} placeholder="Type order note here..." placeholderTextColor="#98A2B3" style={styles.noteInput} /><Text style={styles.noteCount}>{note.length} / 250</Text></View>
          <View style={styles.cartFooter}><Pressable onPress={onClose} style={styles.cancelButton}><Text style={styles.cancelText}>Cancel</Text></Pressable><Pressable disabled={saving} onPress={() => void save()} style={[styles.generateButton, saving && styles.disabledButton]}>{saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.generateText}>{editBillId ? 'Update Invoice' : 'Generate Invoice'}　→</Text>}</Pressable></View>
        </View>

        <View style={[styles.summaryColumn, wide && styles.summaryWide]}>
          <View style={styles.summaryCard}><Text style={styles.panelTitle}>Bill Summary</Text>
            <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Sub Total ({lines.length} items)</Text><Text style={styles.summaryValue}>{money(totals.gross)}</Text></View>
            <View style={styles.discountRow}><View style={styles.discountLabel}><Text style={styles.summaryLabel}>Invoice Discount</Text><View style={styles.discountTypes}><Pressable onPress={() => selectDiscountType('FIXED')}><Text style={[styles.discountType, discountType === 'FIXED' && styles.discountTypeActive]}>₹</Text></Pressable><Pressable onPress={() => selectDiscountType('PERCENT')}><Text style={[styles.discountType, discountType === 'PERCENT' && styles.discountTypeActive]}>%</Text></Pressable></View></View><View style={[styles.discountInputShell, isDark && styles.darkSearch]}><Text style={styles.discountSymbol}>{discountType === 'FIXED' ? '₹' : '%'}</Text><TextInput value={discountValue} onChangeText={updateInvoiceDiscount} onBlur={normalizeInvoiceDiscount} keyboardType="decimal-pad" selectTextOnFocus maxLength={12} placeholder="0" style={[styles.discountInput, isDark && styles.darkText]} /></View></View>
            <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Taxable Amount</Text><Text style={styles.summaryValue}>{money(totals.taxable)}</Text></View>
            <View style={styles.summaryRow}><Text style={styles.summaryLabel}>CGST</Text><Text style={styles.summaryValue}>{money(totals.tax / 2)}</Text></View>
            <View style={styles.summaryRow}><Text style={styles.summaryLabel}>SGST</Text><Text style={styles.summaryValue}>{money(totals.tax / 2)}</Text></View>
            <View style={styles.totalRow}><Text style={styles.totalLabel}>Total Amount</Text><Text style={styles.totalAmount}>{money(totals.total)}</Text></View>
            <View style={styles.payable}><Text style={styles.payableLabel}>Total Payable</Text><Text style={styles.payableAmount}>{money(totals.total)}</Text></View>
            {totals.discount > 0 && <View style={styles.savingRow}><Text style={styles.savingText}>◆ You save</Text><Text style={styles.savingText}>{money(totals.discount)}</Text></View>}
          </View>

          <View style={styles.summaryCard}><Text style={styles.panelTitle}>Payment Details</Text><Text style={styles.fieldLabel}>Payment Mode *</Text><View style={styles.modeGrid}>{modes.map((mode) => <Pressable key={mode} onPress={() => setPaymentMode(mode)} style={[styles.mode, paymentMode === mode && styles.modeActive]}><Text style={[styles.modeText, paymentMode === mode && styles.modeTextActive]}>{mode.replace(/_/g, ' ')}</Text></Pressable>)}</View>
            {customerId != null && <><Text style={styles.fieldLabel}>Use Customer Wallet</Text><TextInput value={walletAmount} onChangeText={setWalletAmount} keyboardType="decimal-pad" style={styles.walletInput} /></>}
            <View style={styles.balanceRow}><Text style={styles.summaryLabel}>Balance Amount</Text><Text style={styles.balanceValue}>{money(Math.max(0, totals.total - nullableNumber(walletAmount)))}</Text></View>
            <Pressable disabled={saving} onPress={() => void save()} style={[styles.paymentButton, saving && styles.disabledButton]}>{saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.paymentText}>{editBillId ? 'Update Invoice' : 'Complete Payment'}</Text>}</Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  darkPage: { backgroundColor: darkPalette.canvas }, darkText: { color: darkPalette.text }, darkMuted: { color: darkPalette.muted }, darkSearch: { backgroundColor: darkPalette.input, borderColor: darkPalette.line }, darkSearchActive: { backgroundColor: darkPalette.surfaceRaised, borderColor: '#697CE8' }, darkStockWarning: { backgroundColor: '#3A1D24', borderColor: '#7A3440' }, darkWarningText: { color: '#FDA29B' }, darkOutOfStock: { backgroundColor: '#281B22', borderColor: '#67303A' },
  page: { backgroundColor: '#F7F9FC' },
  mobilePage: { paddingBottom: 24 },
  loading: { minHeight: 450, alignItems: 'center', justifyContent: 'center' },
  loadingText: { color: colors.muted, fontSize: 11, marginTop: 10 },
  heading: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 12 },
  mobileHeading: { paddingHorizontal: 14, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: colors.line },
  backButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 8 },
  back: { color: colors.navy, fontSize: 27, lineHeight: 29 },
  headingCopy: { flex: 1 },
  title: { color: '#0D1735', fontSize: 21, fontWeight: '900' },
  breadcrumb: { color: '#667085', fontSize: 9, marginTop: 5 },
  invoicePill: { width: 175, padding: 9, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 9 },
  invoicePillLabel: { color: colors.muted, fontSize: 8, fontWeight: '700' },
  invoicePillInput: { color: colors.navy, fontSize: 10, fontWeight: '900', padding: 0, marginTop: 3 },
  error: { marginBottom: 11, padding: 11, backgroundColor: '#FFF0F0', borderRadius: 8 },
  errorText: { color: '#B42318', fontSize: 10 },
  customerBar: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  customerBarWrap: { flexWrap: 'wrap' },
  infoCard: { flex: 1, minWidth: 135, minHeight: 75, padding: 11, justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 9 },
  customerCard: { flex: 1.25, minWidth: 180 },
  addressCard: { flex: 1.2 },
  fieldLabel: { color: '#475467', fontSize: 8.5, fontWeight: '800', marginBottom: 6 },
  cleanInput: { color: colors.navy, fontSize: 11, fontWeight: '800', padding: 0 },
  infoHint: { color: colors.primary, fontSize: 7.5, marginTop: 5 },
  infoValue: { color: colors.navy, fontSize: 10, fontWeight: '700', lineHeight: 14 },
  customerSelectedRow: { flexDirection: 'row', alignItems: 'center' }, selectedAvatar: { width: 27, height: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft, borderRadius: 7 }, selectedAvatarText: { color: colors.primary, fontSize: 7.5, fontWeight: '900' }, selectedCustomerCopy: { flex: 1, minWidth: 0, marginLeft: 8 }, customerChevron: { color: colors.primary, fontSize: 12, marginLeft: 6 },
  customerPicker: { zIndex: 30, position: 'relative', marginBottom: 10 }, customerPickerRaised: { zIndex: 50, elevation: 15 }, customerSearchBox: { width: '100%', height: 43, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 8 }, customerSearchBoxActive: { borderColor: '#8985F5' }, customerSearchIcon: { color: '#667085', fontSize: 17 }, customerSearchInput: { flex: 1, marginLeft: 7, color: colors.navy, fontSize: 9.5 }, customerSearchChevron: { color: colors.primary, fontSize: 12, padding: 5 },
  customerDropdown: { position: 'absolute', top: 47, left: 0, width: '100%', maxWidth: 520, padding: 6, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 9, shadowColor: '#101828', shadowOffset: { width: 0, height: 8 }, shadowOpacity: .18, shadowRadius: 18, elevation: 15 }, customerDropdownLabel: { color: '#98A2B3', fontSize: 7, fontWeight: '900', letterSpacing: .6, paddingHorizontal: 8, paddingVertical: 7 }, customerResults: { maxHeight: 252 },
  customerResult: { minHeight: 50, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', borderRadius: 7 }, customerResultActive: { backgroundColor: colors.primarySoft }, resultAvatar: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E8EDFF', borderRadius: 8 }, resultAvatarText: { color: colors.primary, fontSize: 8, fontWeight: '900' }, walkInAvatar: { backgroundColor: '#E8F8EF' }, walkInAvatarText: { color: '#0B9850', fontSize: 8, fontWeight: '900' }, resultCopy: { flex: 1, minWidth: 0, marginLeft: 9 }, resultName: { color: colors.navy, fontSize: 9.5, fontWeight: '900' }, resultMeta: { color: colors.muted, fontSize: 7.5, marginTop: 4 }, resultCheck: { color: colors.primary, fontSize: 12, fontWeight: '900', marginLeft: 7 }, noCustomer: { minHeight: 90, alignItems: 'center', justifyContent: 'center' }, noCustomerTitle: { color: colors.navy, fontSize: 10, fontWeight: '900' }, noCustomerText: { color: colors.muted, fontSize: 8, marginTop: 5 },
  workspace: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  workspaceStack: { flexDirection: 'column' },
  catalog: { width: '100%', padding: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 10 },
  catalogWide: { width: '31%' },
  cart: { width: '100%', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 10, overflow: 'hidden' },
  cartWide: { flex: 1, width: 'auto' },
  summaryColumn: { width: '100%', gap: 9 },
  summaryWide: { width: 245 },
  tabs: { flexDirection: 'row', gap: 18, borderBottomWidth: 1, borderBottomColor: colors.line, marginBottom: 10 },
  tab: { color: colors.muted, fontSize: 9, fontWeight: '800', paddingVertical: 9 },
  tabActive: { color: colors.primary, borderBottomWidth: 2, borderBottomColor: colors.primary },
  searchBox: { height: 39, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 8 },
  searchBoxActive: { borderColor: '#8985F5', backgroundColor: '#FCFCFF' },
  searchIcon: { color: '#68758A', fontSize: 17 },
  searchInput: { flex: 1, color: colors.navy, fontSize: 9, marginLeft: 6 },
  filterIcon: { color: colors.primary, fontSize: 13 },
  clearSearch: { color: colors.muted, fontSize: 18, paddingHorizontal: 4 },
  resultSummary: { minHeight: 27, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, resultSummaryText: { color: colors.navy, fontSize: 7.5, fontWeight: '800' }, resultSummaryHint: { color: colors.primary, fontSize: 7 },
  stockWarning: { minHeight: 42, marginBottom: 8, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#FFF0F0', borderWidth: 1, borderColor: '#FDA29B', borderRadius: 7 },
  stockWarningIcon: { width: 20, height: 20, lineHeight: 20, textAlign: 'center', color: '#FFFFFF', backgroundColor: '#D92D20', borderRadius: 10, overflow: 'hidden', fontSize: 10, fontWeight: '900' },
  stockWarningText: { flex: 1, color: '#B42318', fontSize: 8, fontWeight: '800', lineHeight: 12 }, stockWarningClose: { color: '#B42318', fontSize: 18 },
  categories: { gap: 5, paddingVertical: 9 },
  category: { paddingHorizontal: 8, paddingVertical: 6, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 6 },
  categoryActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  categoryText: { color: colors.muted, fontSize: 7.5, fontWeight: '800' },
  categoryTextActive: { color: '#FFFFFF' },
  products: { gap: 5 },
  product: { minHeight: 59, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#EBEEF4', borderRadius: 8 },
  productOutOfStock: { opacity: .62, backgroundColor: '#FFF7F7', borderColor: '#FECACA' }, outOfStockName: { color: '#7A8290' }, outOfStockText: { color: '#D92D20', fontWeight: '900' }, outOfStockAdd: { color: '#D92D20' },
  pressed: { opacity: 0.68 },
  productIcon: { width: 37, height: 39, alignItems: 'center', justifyContent: 'center', borderRadius: 7 },
  productInitial: { color: colors.primary, fontSize: 9, fontWeight: '900' },
  productCopy: { flex: 1, minWidth: 0 },
  productName: { color: colors.navy, fontSize: 9, fontWeight: '900' },
  productSku: { color: colors.muted, fontSize: 7.5, marginTop: 4 },
  productRight: { alignItems: 'flex-end' },
  productPrice: { color: colors.navy, fontSize: 8.5, fontWeight: '900' },
  productStock: { color: colors.muted, fontSize: 7, marginTop: 4 },
  addProduct: { color: colors.primary, fontSize: 16, fontWeight: '800' },
  emptyState: { minHeight: 130, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: colors.navy, fontSize: 11, fontWeight: '900' },
  emptyText: { color: colors.muted, fontSize: 8, marginTop: 5 },
  outlineButton: { height: 38, marginTop: 9, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#9995FF', borderRadius: 7 },
  outlineButtonText: { color: colors.primary, fontSize: 9, fontWeight: '900' },
  cartHead: { minHeight: 63, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
  panelTitle: { color: colors.navy, fontSize: 12, fontWeight: '900' },
  panelSubtitle: { color: colors.muted, fontSize: 7.5, marginTop: 4 },
  cartActions: { flexDirection: 'row', gap: 5 },
  smallAction: { paddingHorizontal: 8, paddingVertical: 7, borderWidth: 1, borderColor: '#B8B5FF', borderRadius: 6 },
  smallActionText: { color: colors.primary, fontSize: 7.5, fontWeight: '800' },
  clearAction: { borderColor: '#FFD1D4', backgroundColor: '#FFF6F6' },
  clearText: { color: '#D92D20', fontSize: 7.5, fontWeight: '800' },
  tableHeader: { minHeight: 31, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#F8FAFC' },
  th: { width: 51, color: colors.muted, fontSize: 6.5, fontWeight: '900' },
  itemColumn: { flex: 1 },
  lineList: { backgroundColor: '#FFFFFF' },
  lineCard: { padding: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  lineTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lineNumber: { width: 22, height: 22, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  lineNumberText: { color: colors.primary, fontSize: 8, fontWeight: '900' },
  descriptionInput: { flex: 1, color: colors.navy, fontSize: 9.5, fontWeight: '800', paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: '#EEF0F5' },
  remove: { color: '#E5484D', fontSize: 15, padding: 4 },
  lineFields: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 6, marginTop: 8, paddingLeft: 30 },
  quantityControl: { width: 83, height: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.line, borderRadius: 6 },
  step: { width: 24, color: colors.primary, textAlign: 'center', fontSize: 13, fontWeight: '900' },
  quantityInput: { width: 28, color: colors.navy, textAlign: 'center', fontSize: 9, fontWeight: '900' },
  lineField: { width: 62 },
  lineFieldLabel: { color: colors.muted, fontSize: 6.5, marginBottom: 3 },
  lineInput: { height: 34, paddingHorizontal: 6, color: colors.navy, fontSize: 8.5, borderWidth: 1, borderColor: colors.line, borderRadius: 6 },
  amountField: { minWidth: 72, marginLeft: 'auto', alignItems: 'flex-end' },
  lineAmount: { color: colors.navy, fontSize: 9, fontWeight: '900', paddingVertical: 9 },
  noteBlock: { margin: 11, marginTop: 13 },
  noteInput: { minHeight: 75, padding: 9, color: colors.navy, fontSize: 9, textAlignVertical: 'top', borderWidth: 1, borderColor: colors.line, borderRadius: 7 },
  noteCount: { color: colors.muted, fontSize: 7, textAlign: 'right', marginTop: -14, marginRight: 8, marginBottom: 7 },
  cartFooter: { minHeight: 62, padding: 10, flexDirection: 'row', justifyContent: 'flex-end', gap: 7, backgroundColor: '#FBFCFF', borderTopWidth: 1, borderTopColor: colors.line },
  cancelButton: { height: 40, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 7 },
  cancelText: { color: colors.navy, fontSize: 9, fontWeight: '800' },
  generateButton: { minWidth: 135, height: 40, paddingHorizontal: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#4038DF', borderRadius: 7 },
  generateText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  disabledButton: { opacity: 0.62 },
  summaryCard: { padding: 11, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 10 },
  summaryRow: { minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  summaryLabel: { color: '#344054', fontSize: 8 },
  summaryValue: { color: colors.navy, fontSize: 8.5, fontWeight: '800' },
  discountRow: { minHeight: 43, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  discountLabel: { flex: 1 },
  discountTypes: { flexDirection: 'row', gap: 3, marginTop: 3 },
  discountType: { width: 22, paddingVertical: 2, textAlign: 'center', color: colors.muted, backgroundColor: '#F2F4F7', borderRadius: 4, overflow: 'hidden', fontSize: 7, fontWeight: '900' },
  discountTypeActive: { color: colors.primary, backgroundColor: colors.primarySoft },
  discountInputShell: { width: 94, height: 35, paddingHorizontal: 7, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 6 },
  discountSymbol: { width: 16, color: '#0B8F4A', fontSize: 9, fontWeight: '900' },
  discountInput: { flex: 1, height: 33, paddingHorizontal: 2, color: '#0B8F4A', textAlign: 'right', fontSize: 10, fontWeight: '900' },
  totalRow: { minHeight: 48, marginTop: 4, paddingTop: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.line },
  totalLabel: { color: colors.navy, fontSize: 9.5, fontWeight: '900' },
  totalAmount: { color: colors.primary, fontSize: 14, fontWeight: '900' },
  payable: { minHeight: 46, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#EAF8F0', borderRadius: 7 },
  payableLabel: { color: '#087A45', fontSize: 9, fontWeight: '800' },
  payableAmount: { color: '#087A45', fontSize: 14, fontWeight: '900' },
  savingRow: { minHeight: 35, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  savingText: { color: '#0B9850', fontSize: 8, fontWeight: '800' },
  modeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  mode: { paddingHorizontal: 7, paddingVertical: 6, borderWidth: 1, borderColor: colors.line, borderRadius: 6 },
  modeActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  modeText: { color: colors.muted, fontSize: 7, fontWeight: '800' },
  modeTextActive: { color: colors.primary },
  walletInput: { height: 37, paddingHorizontal: 9, color: colors.navy, fontSize: 9, borderWidth: 1, borderColor: colors.line, borderRadius: 7 },
  balanceRow: { minHeight: 43, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  balanceValue: { color: '#087A45', fontSize: 9, fontWeight: '900' },
  paymentButton: { height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0BA55A', borderRadius: 7 },
  paymentText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
});
