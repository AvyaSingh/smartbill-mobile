import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, StyleSheet, useWindowDimensions } from 'react-native';
import { Pressable, ScrollView, Text, TextInput, View } from '../components/ThemedPrimitives';
import { ApiError, createSupplier, createSupplierAddress, deleteSupplier, deleteSupplierAddress, listPurchases, listSupplierAddresses, listSuppliers, updateSupplier, updateSupplierAddress } from '../api';
import type { SupplierAddressInput } from '../api';
import { EntityManager } from '../components/EntityManager';
import type { FormField, FormValue } from '../components/EntityManager';
import { colors } from '../theme';
import type { Purchase, Supplier, SupplierAddress } from '../types';

const fields: FormField[] = [
  { key: 'name', label: 'Supplier name', placeholder: 'Name', required: true },
  { key: 'companyName', label: 'Company name', placeholder: 'Business / company' },
  { key: 'contact', label: 'Contact person', placeholder: 'Contact name' },
  { key: 'phone', label: 'Phone', placeholder: '9876543210', keyboardType: 'phone-pad' },
  { key: 'email', label: 'Email', placeholder: 'supplier@example.com', keyboardType: 'email-address' },
  { key: 'gstin', label: 'GSTIN', placeholder: 'GST number' },
  { key: 'panNumber', label: 'PAN', placeholder: 'PAN number' },
  { key: 'supplierType', label: 'Supplier type', options: [
    { label: 'Not set', value: '' }, { label: 'Manufacturer', value: 'MANUFACTURER' },
    { label: 'Wholesaler', value: 'WHOLESALER' }, { label: 'Distributor', value: 'DISTRIBUTOR' },
  ] },
  { key: 'billingAddress', label: 'Primary billing address', placeholder: 'Full billing address', multiline: true },
  { key: 'shippingAddress', label: 'Primary shipping address', placeholder: 'Full shipping address', multiline: true },
  { key: 'city', label: 'City', placeholder: 'City' },
  { key: 'state', label: 'State', placeholder: 'State' },
  { key: 'pincode', label: 'Pincode', placeholder: 'Pincode', keyboardType: 'number-pad' },
  { key: 'country', label: 'Country', placeholder: 'India' },
  { key: 'suppliedCategories', label: 'Supplied categories', placeholder: 'Electronics, accessories...' },
  { key: 'defaultTaxPercent', label: 'Default tax %', placeholder: '0', keyboardType: 'decimal-pad' },
  { key: 'bankName', label: 'Bank name', placeholder: 'Bank name' },
  { key: 'bankAccountHolderName', label: 'Account holder', placeholder: 'Account holder name' },
  { key: 'bankAccountNumber', label: 'Account number', placeholder: 'Account number', keyboardType: 'number-pad' },
  { key: 'bankIfsc', label: 'IFSC', placeholder: 'IFSC code' },
  { key: 'priceListNotes', label: 'Price list notes', placeholder: 'Pricing or purchase notes', multiline: true },
];

const emptyForm: Record<string, FormValue> = {
  name: '', companyName: '', contact: '', phone: '', email: '', gstin: '', panNumber: '', supplierType: '',
  billingAddress: '', shippingAddress: '', city: '', state: '', pincode: '', country: 'India', bankName: '',
  bankAccountNumber: '', bankIfsc: '', bankAccountHolderName: '', suppliedCategories: '', defaultTaxPercent: '', priceListNotes: '',
};
const emptyAddress = { lineOne: '', lineTwo: '', city: '', state: '', postalCode: '', country: '' };
type AddressForm = typeof emptyAddress;
const nullable = (value: FormValue) => String(value ?? '').trim() || null;
const money = (value: number) => `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const messageOf = (error: unknown) => error instanceof ApiError ? error.message : 'Request complete nahi ho saka.';
const supplierBody = (form: Record<string, FormValue>) => ({
  name: String(form.name ?? '').trim(), contact: nullable(form.contact), email: nullable(form.email), phone: nullable(form.phone),
  companyName: nullable(form.companyName), gstin: nullable(form.gstin), panNumber: nullable(form.panNumber),
  billingAddress: nullable(form.billingAddress), shippingAddress: nullable(form.shippingAddress), city: nullable(form.city),
  state: nullable(form.state), pincode: nullable(form.pincode), country: nullable(form.country), bankName: nullable(form.bankName),
  bankAccountNumber: nullable(form.bankAccountNumber), bankIfsc: nullable(form.bankIfsc), bankAccountHolderName: nullable(form.bankAccountHolderName),
  supplierType: nullable(form.supplierType), suppliedCategories: nullable(form.suppliedCategories),
  defaultTaxPercent: String(form.defaultTaxPercent ?? '').trim() ? Number(form.defaultTaxPercent) : null,
  priceListNotes: nullable(form.priceListNotes),
});
const create = (token: string, form: Record<string, FormValue>) => createSupplier(token, supplierBody(form));
const update = (token: string, id: number, form: Record<string, FormValue>) => updateSupplier(token, id, supplierBody(form));
const formatAddress = (address: SupplierAddress) => [address.lineOne, address.lineTwo, [address.city, address.state, address.postalCode].filter(Boolean).join(', '), address.country].filter(Boolean).join(' · ');
const formatDate = (value: string | null) => value ? new Date(value).toLocaleString() : 'Date not available';

export function Suppliers({ token }: { token: string }) {
  const { width } = useWindowDimensions();
  const tablet = width >= 768;
  const [selected, setSelected] = useState<Supplier | null>(null);
  const [addresses, setAddresses] = useState<SupplierAddress[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<SupplierAddress | null>(null);
  const [addressForm, setAddressForm] = useState<AddressForm>(emptyAddress);
  const [addressSaving, setAddressSaving] = useState(false);

  const openDetails = async (supplier: Supplier) => {
    setSelected(supplier);
    setAddresses([]);
    setPurchases([]);
    setDetailError(null);
    setDetailLoading(true);
    setAddressFormOpen(false);
    const [addressResult, purchaseResult] = await Promise.allSettled([
      listSupplierAddresses(token, supplier.id),
      listPurchases(token),
    ]);
    if (addressResult.status === 'fulfilled') setAddresses(addressResult.value);
    else setDetailError(`Addresses: ${messageOf(addressResult.reason)}`);
    if (purchaseResult.status === 'fulfilled') setPurchases(purchaseResult.value.filter((purchase) => purchase.supplierId === supplier.id));
    else setDetailError((current) => [current, `Purchases: ${messageOf(purchaseResult.reason)}`].filter(Boolean).join('\n'));
    setDetailLoading(false);
  };

  const openAddressCreate = () => {
    setEditingAddress(null);
    setAddressForm({ ...emptyAddress, country: selected?.country || 'India' });
    setAddressFormOpen(true);
    setDetailError(null);
  };
  const openAddressEdit = (address: SupplierAddress) => {
    setEditingAddress(address);
    setAddressForm({ lineOne: address.lineOne ?? '', lineTwo: address.lineTwo ?? '', city: address.city ?? '', state: address.state ?? '', postalCode: address.postalCode ?? '', country: address.country ?? '' });
    setAddressFormOpen(true);
    setDetailError(null);
  };
  const patchAddress = (key: keyof AddressForm, value: string) => setAddressForm((current) => ({ ...current, [key]: value }));
  const saveAddress = async () => {
    if (!selected || !addressForm.lineOne.trim()) {
      setDetailError('Address line 1 required hai.');
      return;
    }
    const body: SupplierAddressInput = { lineOne: addressForm.lineOne.trim(), lineTwo: addressForm.lineTwo.trim() || null, city: addressForm.city.trim() || null, state: addressForm.state.trim() || null, postalCode: addressForm.postalCode.trim() || null, country: addressForm.country.trim() || null };
    setAddressSaving(true);
    setDetailError(null);
    try {
      const saved = editingAddress
        ? await updateSupplierAddress(token, selected.id, editingAddress.id, body)
        : await createSupplierAddress(token, selected.id, body);
      setAddresses((current) => editingAddress ? current.map((address) => address.id === saved.id ? saved : address) : [saved, ...current]);
      setAddressFormOpen(false);
      setEditingAddress(null);
      setAddressForm({ ...emptyAddress });
    } catch (error) {
      setDetailError(messageOf(error));
    } finally {
      setAddressSaving(false);
    }
  };
  const removeAddress = (address: SupplierAddress) => {
    if (!selected) return;
    Alert.alert('Address delete karein?', formatAddress(address), [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => void (async () => {
      try {
        await deleteSupplierAddress(token, selected.id, address.id);
        setAddresses((current) => current.filter((row) => row.id !== address.id));
      } catch (error) { setDetailError(messageOf(error)); }
    })() }]);
  };

  const purchaseTotal = purchases.reduce((sum, purchase) => sum + Number(purchase.totalAmount || 0), 0);
  const outstandingTotal = purchases.reduce((sum, purchase) => sum + Number(purchase.outstandingAmount || 0), 0);

  return <View>
    <EntityManager<Supplier>
      title="Suppliers" singular="Supplier" token={token} fields={fields} emptyForm={emptyForm}
      load={listSuppliers} create={create} update={update} remove={deleteSupplier}
      toForm={(row) => ({ ...row, defaultTaxPercent: row.defaultTaxPercent ?? '' })}
      titleFor={(row) => row.name}
      subtitleFor={(row) => [row.companyName, row.phone].filter(Boolean).join(' · ')}
      metaFor={(row) => [row.billingAddress ? `⌖ ${row.billingAddress}` : 'No billing address', `${row.supplierType ? row.supplierType.replace(/_/g, ' ') : 'Supplier'} · Outstanding ${money(Number(row.outstandingBalance ?? 0))}`].join('\n')}
      searchText={(row) => `${row.name} ${row.companyName ?? ''} ${row.contact ?? ''} ${row.phone ?? ''} ${row.email ?? ''} ${row.gstin ?? ''} ${row.billingAddress ?? ''}`}
      onView={(row) => void openDetails(row)}
    />

    <Modal visible={selected != null} transparent animationType="slide" hardwareAccelerated statusBarTranslucent onRequestClose={() => setSelected(null)}>
      <View style={styles.backdrop}><View style={[styles.detailModal, tablet && styles.tabletModal]}>
        <View style={styles.detailHeader}><View style={styles.detailHeading}><Text style={styles.detailTitle}>Supplier Details</Text><Text style={styles.detailSubtitle}>{selected?.name}</Text></View><Pressable onPress={() => setSelected(null)}><Text style={styles.close}>×</Text></Pressable></View>
        {selected && <ScrollView style={styles.detailScroll} contentContainerStyle={styles.detailContent} nestedScrollEnabled keyboardShouldPersistTaps="handled">
          {detailLoading && <View style={styles.loadingBanner}><ActivityIndicator color={colors.primary} size="small" /><Text style={styles.loadingBannerText}>Addresses aur purchase bills load ho rahe hain...</Text></View>}
          {detailError && <View style={styles.errorBox}><Text style={styles.errorText}>{detailError}</Text></View>}
          <View style={styles.hero}><View style={styles.heroAvatar}><Text style={styles.heroAvatarText}>{selected.name.slice(0, 2).toUpperCase()}</Text></View><View style={styles.heroCopy}><Text style={styles.heroName}>{selected.name}</Text><Text style={styles.heroCompany}>{selected.companyName || 'Independent supplier'}</Text><Text style={styles.heroMeta}>{selected.contact || 'No contact person'}{selected.phone ? ` · ${selected.phone}` : ''}{selected.email ? ` · ${selected.email}` : ''}</Text><Text style={styles.heroAddress}>⌖ {selected.billingAddress || 'No primary billing address'}</Text></View></View>
          <View style={styles.stats}><View style={styles.stat}><Text style={styles.statLabel}>Linked Purchases</Text><Text style={styles.statValue}>{purchases.length}</Text></View><View style={styles.stat}><Text style={styles.statLabel}>Total Purchase</Text><Text style={styles.statValue}>{money(purchaseTotal)}</Text></View><View style={styles.stat}><Text style={styles.statLabel}>Outstanding</Text><Text style={[styles.statValue, outstandingTotal > 0 && styles.dueValue]}>{money(outstandingTotal)}</Text></View></View>

          <View style={styles.sectionCard}><Text style={styles.sectionTitle}>Business & Contact</Text><View style={styles.infoGrid}>{[
            ['Company', selected.companyName || '—'], ['Contact Person', selected.contact || '—'], ['Phone', selected.phone || '—'], ['Email', selected.email || '—'], ['GSTIN', selected.gstin || '—'], ['PAN', selected.panNumber || '—'], ['Supplier Type', selected.supplierType?.replace(/_/g, ' ') || '—'], ['Categories', selected.suppliedCategories || '—'], ['Default Tax', selected.defaultTaxPercent != null ? `${selected.defaultTaxPercent}%` : '—'], ['Last Purchase', formatDate(selected.lastPurchaseAt)],
          ].map(([label, value]) => <View key={label} style={styles.infoItem}><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>)}</View></View>

          <View style={styles.sectionCard}><Text style={styles.sectionTitle}>Primary Addresses</Text><View style={styles.infoGrid}><View style={styles.infoItem}><Text style={styles.infoLabel}>Billing Address</Text><Text style={styles.infoValue}>{[selected.billingAddress, selected.city, selected.state, selected.pincode, selected.country].filter(Boolean).join(' · ') || '—'}</Text></View><View style={styles.infoItem}><Text style={styles.infoLabel}>Shipping Address</Text><Text style={styles.infoValue}>{selected.shippingAddress || '—'}</Text></View></View></View>

          <View style={styles.sectionCard}><Text style={styles.sectionTitle}>Bank Details</Text><View style={styles.infoGrid}>{[['Bank', selected.bankName || '—'], ['Account Holder', selected.bankAccountHolderName || '—'], ['Account Number', selected.bankAccountNumber || '—'], ['IFSC', selected.bankIfsc || '—']].map(([label, value]) => <View key={label} style={styles.infoItem}><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>)}</View></View>

          <View style={styles.sectionCard}><View style={styles.sectionHead}><View><Text style={styles.sectionTitle}>Saved Addresses</Text><Text style={styles.sectionHint}>{addresses.length} address{addresses.length === 1 ? '' : 'es'}</Text></View><Pressable onPress={openAddressCreate} style={styles.addButton}><Text style={styles.addButtonText}>＋ Add Address</Text></Pressable></View>
            {addressFormOpen && <View style={styles.addressForm}><Text style={styles.formTitle}>{editingAddress ? 'Update Address' : 'Create Address'}</Text><Text style={styles.label}>Address line 1 *</Text><TextInput value={addressForm.lineOne} onChangeText={(value) => patchAddress('lineOne', value)} placeholder="Shop / office, street" style={styles.input} /><Text style={styles.label}>Address line 2</Text><TextInput value={addressForm.lineTwo} onChangeText={(value) => patchAddress('lineTwo', value)} placeholder="Area / landmark" style={styles.input} /><View style={styles.formRow}><View style={styles.formCell}><Text style={styles.label}>City</Text><TextInput value={addressForm.city} onChangeText={(value) => patchAddress('city', value)} style={styles.input} /></View><View style={styles.formCell}><Text style={styles.label}>State</Text><TextInput value={addressForm.state} onChangeText={(value) => patchAddress('state', value)} style={styles.input} /></View></View><View style={styles.formRow}><View style={styles.formCell}><Text style={styles.label}>Postal code</Text><TextInput value={addressForm.postalCode} onChangeText={(value) => patchAddress('postalCode', value)} keyboardType="number-pad" style={styles.input} /></View><View style={styles.formCell}><Text style={styles.label}>Country</Text><TextInput value={addressForm.country} onChangeText={(value) => patchAddress('country', value)} style={styles.input} /></View></View><View style={styles.formActions}><Pressable onPress={() => setAddressFormOpen(false)} style={styles.cancelButton}><Text style={styles.cancelText}>Cancel</Text></Pressable><Pressable disabled={addressSaving} onPress={() => void saveAddress()} style={styles.saveButton}>{addressSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>{editingAddress ? 'Update' : 'Create'} Address</Text>}</Pressable></View></View>}
            {!addressFormOpen && addresses.length === 0 && <Text style={styles.emptyText}>No saved addresses yet.</Text>}
            {!addressFormOpen && addresses.map((address) => <View key={address.id} style={styles.addressRow}><View style={styles.addressIcon}><Text style={styles.addressIconText}>⌖</Text></View><Text style={styles.addressText}>{formatAddress(address)}</Text><View style={styles.rowActions}><Pressable onPress={() => openAddressEdit(address)} style={styles.iconButton}><Text style={styles.editText}>✎</Text></Pressable><Pressable onPress={() => removeAddress(address)} style={styles.iconButton}><Text style={styles.deleteText}>×</Text></Pressable></View></View>)}
          </View>

          <View style={styles.sectionCard}><View style={styles.sectionHead}><View><Text style={styles.sectionTitle}>Purchases & Bills</Text><Text style={styles.sectionHint}>{purchases.length} linked purchase{purchases.length === 1 ? '' : 's'}</Text></View><Text style={styles.purchaseTotal}>{money(purchaseTotal)}</Text></View>{purchases.length === 0 ? <Text style={styles.emptyText}>Is supplier ID se linked purchase bill nahi mila.</Text> : purchases.map((purchase) => <View key={purchase.id} style={styles.purchaseRow}><View style={styles.purchaseIcon}><Text style={styles.purchaseIconText}>▧</Text></View><View style={styles.purchaseCopy}><Text style={styles.purchaseNo}>{purchase.invoiceNumber || `Purchase #${purchase.id}`}</Text><Text style={styles.purchaseMeta}>{purchase.items.length} item{purchase.items.length === 1 ? '' : 's'} · {purchase.paymentMode?.replace(/_/g, ' ') || 'Payment not set'}</Text><Text style={styles.purchaseDate}>{formatDate(purchase.transactionDate)}</Text></View><View style={styles.amountCopy}><Text style={styles.purchaseAmount}>{money(Number(purchase.totalAmount || 0))}</Text>{Number(purchase.outstandingAmount || 0) > 0 && <Text style={styles.purchaseDue}>Due {money(Number(purchase.outstandingAmount))}</Text>}</View></View>)}</View>
        </ScrollView>}
      </View></View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(8, 24, 48, .62)' }, detailModal: { width: '100%', height: '94%', backgroundColor: '#F7F9FC', borderTopLeftRadius: 18, borderTopRightRadius: 18, overflow: 'hidden' }, tabletModal: { width: '90%', maxWidth: 940, height: '90%', alignSelf: 'center', borderRadius: 16, marginVertical: 24 }, detailHeader: { minHeight: 67, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.line }, detailHeading: { flex: 1 }, detailTitle: { color: colors.navy, fontSize: 18, fontWeight: '900' }, detailSubtitle: { color: colors.muted, fontSize: 9, marginTop: 4 }, close: { color: colors.muted, fontSize: 28 }, detailScroll: { flex: 1, minHeight: 0 }, detailContent: { padding: 13, gap: 10, paddingBottom: 30 },
  loadingBanner: { minHeight: 42, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primarySoft, borderRadius: 8 }, loadingBannerText: { color: colors.primary, fontSize: 8.5, fontWeight: '800' }, errorBox: { padding: 10, backgroundColor: '#FFF0F0', borderRadius: 8 }, errorText: { color: '#B42318', fontSize: 9, lineHeight: 14 },
  hero: { minHeight: 115, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 11 }, heroAvatar: { width: 55, height: 55, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAF8F0' }, heroAvatarText: { color: '#087A45', fontSize: 17, fontWeight: '900' }, heroCopy: { flex: 1 }, heroName: { color: colors.navy, fontSize: 17, fontWeight: '900' }, heroCompany: { color: colors.primary, fontSize: 9, fontWeight: '800', marginTop: 4 }, heroMeta: { color: '#344054', fontSize: 8.5, marginTop: 6 }, heroAddress: { color: colors.muted, fontSize: 8.5, marginTop: 6 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, stat: { flexGrow: 1, flexBasis: 140, minHeight: 72, padding: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 9 }, statLabel: { color: colors.muted, fontSize: 8 }, statValue: { color: colors.navy, fontSize: 15, fontWeight: '900', marginTop: 8 }, dueValue: { color: '#D92D20' },
  sectionCard: { padding: 13, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 10 }, sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 9, marginBottom: 10 }, sectionTitle: { color: colors.navy, fontSize: 12, fontWeight: '900' }, sectionHint: { color: colors.muted, fontSize: 7.5, marginTop: 4 }, infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }, infoItem: { flexGrow: 1, flexBasis: 180, minHeight: 55, padding: 9, backgroundColor: '#F8FAFC', borderRadius: 7 }, infoLabel: { color: colors.muted, fontSize: 7.5 }, infoValue: { color: colors.navy, fontSize: 9, fontWeight: '800', marginTop: 6, lineHeight: 13 },
  addButton: { height: 34, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 7 }, addButtonText: { color: '#fff', fontSize: 8, fontWeight: '900' }, addressForm: { padding: 11, backgroundColor: '#F8FAFC', borderRadius: 9 }, formTitle: { color: colors.navy, fontSize: 11, fontWeight: '900', marginBottom: 5 }, label: { color: '#475467', fontSize: 8, fontWeight: '800', marginTop: 9, marginBottom: 5 }, input: { minHeight: 41, paddingHorizontal: 10, color: colors.navy, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 7 }, formRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, formCell: { flex: 1, minWidth: 130 }, formActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 7, marginTop: 12 }, cancelButton: { height: 39, paddingHorizontal: 14, justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 7 }, cancelText: { color: colors.navy, fontSize: 8.5, fontWeight: '800' }, saveButton: { minWidth: 120, height: 39, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 7 }, saveText: { color: '#fff', fontSize: 8.5, fontWeight: '900' }, emptyText: { color: colors.muted, fontSize: 9, textAlign: 'center', paddingVertical: 22 },
  addressRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 9, borderTopWidth: 1, borderTopColor: '#EEF1F5' }, addressIcon: { width: 31, height: 31, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAF8F0', borderRadius: 7 }, addressIconText: { color: '#0B9850', fontSize: 14 }, addressText: { flex: 1, color: '#344054', fontSize: 8.5, lineHeight: 13 }, rowActions: { flexDirection: 'row', gap: 5 }, iconButton: { width: 29, height: 29, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 6 }, editText: { color: colors.primary, fontSize: 13 }, deleteText: { color: '#D92D20', fontSize: 18 },
  purchaseTotal: { color: colors.primary, fontSize: 13, fontWeight: '900' }, purchaseRow: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: '#EEF1F5' }, purchaseIcon: { width: 35, height: 35, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft, borderRadius: 8 }, purchaseIconText: { color: colors.primary, fontSize: 16 }, purchaseCopy: { flex: 1, minWidth: 0 }, purchaseNo: { color: colors.navy, fontSize: 9.5, fontWeight: '900' }, purchaseMeta: { color: colors.muted, fontSize: 7.5, marginTop: 4 }, purchaseDate: { color: '#98A2B3', fontSize: 7, marginTop: 4 }, amountCopy: { alignItems: 'flex-end' }, purchaseAmount: { color: colors.navy, fontSize: 9, fontWeight: '900' }, purchaseDue: { color: '#D92D20', fontSize: 7, fontWeight: '800', marginTop: 4 },
});
