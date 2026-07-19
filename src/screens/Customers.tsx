import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, StyleSheet, useWindowDimensions } from 'react-native';
import { Pressable, ScrollView, Text, TextInput, View } from '../components/ThemedPrimitives';
import { ApiError, createCustomer, createCustomerAddress, deleteCustomer, deleteCustomerAddress, listBills, listCustomerAddresses, listCustomers, updateCustomer, updateCustomerAddress } from '../api';
import type { CustomerAddressInput } from '../api';
import { EntityManager } from '../components/EntityManager';
import type { FormField, FormValue } from '../components/EntityManager';
import { colors } from '../theme';
import type { Bill, Customer, CustomerAddress } from '../types';

const fields: FormField[] = [
  { key: 'name', label: 'Customer name', placeholder: 'Name', required: true },
  { key: 'phone', label: 'Phone', placeholder: '9876543210', keyboardType: 'phone-pad' },
  { key: 'email', label: 'Email', placeholder: 'customer@example.com', keyboardType: 'email-address' },
  { key: 'gstin', label: 'GSTIN', placeholder: 'GST number' },
  { key: 'billingAddress', label: 'Primary billing address', placeholder: 'House / shop, street, city, state, PIN', multiline: true },
  { key: 'openingBalance', label: 'Opening balance', placeholder: '0', keyboardType: 'decimal-pad' },
  { key: 'preferredCommunication', label: 'Preferred communication', options: [
    { label: 'WhatsApp', value: 'WHATSAPP' }, { label: 'SMS', value: 'SMS' }, { label: 'Email', value: 'EMAIL' },
  ] },
];

const emptyForm: Record<string, FormValue> = {
  name: '', phone: '', email: '', gstin: '', billingAddress: '', openingBalance: '0', preferredCommunication: 'WHATSAPP',
};
const emptyAddress = { lineOne: '', lineTwo: '', city: '', state: '', postalCode: '', country: '' };
type AddressForm = typeof emptyAddress;
const nullable = (value: FormValue) => String(value ?? '').trim() || null;
const money = (value: number) => `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const messageOf = (error: unknown) => error instanceof ApiError ? error.message : 'Request complete nahi ho saka.';
const customerBody = (form: Record<string, FormValue>) => ({
  name: String(form.name ?? '').trim(),
  phone: nullable(form.phone),
  email: nullable(form.email),
  gstin: nullable(form.gstin),
  billingAddress: nullable(form.billingAddress),
  openingBalance: Math.max(0, Number(form.openingBalance) || 0),
  preferredCommunication: (form.preferredCommunication || 'WHATSAPP') as 'SMS' | 'EMAIL' | 'WHATSAPP',
});
const create = (token: string, form: Record<string, FormValue>) => createCustomer(token, customerBody(form));
const update = (token: string, id: number, form: Record<string, FormValue>) => updateCustomer(token, id, customerBody(form));
const formatAddress = (address: CustomerAddress) => [address.lineOne, address.lineTwo, [address.city, address.state, address.postalCode].filter(Boolean).join(', '), address.country].filter(Boolean).join(' · ');

export function Customers({ token }: { token: string }) {
  const { width } = useWindowDimensions();
  const tablet = width >= 768;
  const [selected, setSelected] = useState<Customer | null>(null);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(null);
  const [addressForm, setAddressForm] = useState<AddressForm>(emptyAddress);
  const [addressSaving, setAddressSaving] = useState(false);

  const openDetails = async (customer: Customer) => {
    setSelected(customer);
    setAddresses([]);
    setBills([]);
    setDetailError(null);
    setDetailLoading(true);
    setAddressFormOpen(false);
    const [addressResult, billResult] = await Promise.allSettled([
      listCustomerAddresses(token, customer.id),
      listBills(token),
    ]);
    if (addressResult.status === 'fulfilled') setAddresses(addressResult.value);
    else setDetailError(`Addresses: ${messageOf(addressResult.reason)}`);
    if (billResult.status === 'fulfilled') {
      const customerName = customer.name.trim().toLowerCase();
      setBills(billResult.value.filter((bill) => bill.customerId === customer.id || (bill.customerId == null && bill.customerName.trim().toLowerCase() === customerName)));
    } else {
      setDetailError((current) => [current, `Bills: ${messageOf(billResult.reason)}`].filter(Boolean).join('\n'));
    }
    setDetailLoading(false);
  };

  const openAddressCreate = () => {
    setEditingAddress(null);
    setAddressForm({ ...emptyAddress });
    setAddressFormOpen(true);
    setDetailError(null);
  };
  const openAddressEdit = (address: CustomerAddress) => {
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
    const body: CustomerAddressInput = { lineOne: addressForm.lineOne.trim(), lineTwo: addressForm.lineTwo.trim() || null, city: addressForm.city.trim() || null, state: addressForm.state.trim() || null, postalCode: addressForm.postalCode.trim() || null, country: addressForm.country.trim() || null };
    setAddressSaving(true);
    setDetailError(null);
    try {
      const saved = editingAddress
        ? await updateCustomerAddress(token, selected.id, editingAddress.id, body)
        : await createCustomerAddress(token, selected.id, body);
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
  const removeAddress = (address: CustomerAddress) => {
    if (!selected) return;
    Alert.alert('Address delete karein?', formatAddress(address), [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => void (async () => {
      try {
        await deleteCustomerAddress(token, selected.id, address.id);
        setAddresses((current) => current.filter((row) => row.id !== address.id));
      } catch (error) { setDetailError(messageOf(error)); }
    })() }]);
  };

  const billTotal = bills.reduce((sum, bill) => sum + bill.totalAmount, 0);

  return <View>
    <EntityManager<Customer>
      title="Customers"
      singular="Customer"
      token={token}
      fields={fields}
      emptyForm={emptyForm}
      load={listCustomers}
      create={create}
      update={update}
      remove={deleteCustomer}
      toForm={(row) => ({ name: row.name, phone: row.phone, email: row.email, gstin: row.gstin, billingAddress: row.billingAddress, openingBalance: String(row.openingBalance ?? 0), preferredCommunication: row.preferredCommunication ?? 'WHATSAPP' })}
      titleFor={(row) => row.name}
      subtitleFor={(row) => [row.phone, row.email].filter(Boolean).join(' · ')}
      metaFor={(row) => [row.billingAddress ? `⌖ ${row.billingAddress}` : 'No billing address', row.gstin ? `GSTIN: ${row.gstin}` : '', `Wallet: ${money(Number(row.walletBalance ?? 0))}`].filter(Boolean).join('\n')}
      searchText={(row) => `${row.name} ${row.phone ?? ''} ${row.email ?? ''} ${row.gstin ?? ''} ${row.billingAddress ?? ''}`}
      onView={(row) => void openDetails(row)}
    />

    <Modal visible={selected != null} transparent animationType="slide" hardwareAccelerated statusBarTranslucent onRequestClose={() => setSelected(null)}>
      <View style={styles.backdrop}><View style={[styles.detailModal, tablet && styles.tabletModal]}>
        <View style={styles.detailHeader}><View style={styles.detailHeading}><Text style={styles.detailTitle}>Customer Details</Text><Text style={styles.detailSubtitle}>{selected?.name}</Text></View><Pressable onPress={() => setSelected(null)}><Text style={styles.close}>×</Text></Pressable></View>
        {selected && <ScrollView style={styles.detailScroll} contentContainerStyle={styles.detailContent} nestedScrollEnabled keyboardShouldPersistTaps="handled">
          {detailLoading && <View style={styles.loadingBanner}><ActivityIndicator color={colors.primary} size="small" /><Text style={styles.loadingBannerText}>Addresses aur bills load ho rahe hain...</Text></View>}
          {detailError && <View style={styles.errorBox}><Text style={styles.errorText}>{detailError}</Text></View>}
          <View style={styles.hero}><View style={styles.heroAvatar}><Text style={styles.heroAvatarText}>{selected.name.slice(0, 2).toUpperCase()}</Text></View><View style={styles.heroCopy}><Text style={styles.heroName}>{selected.name}</Text><Text style={styles.heroMeta}>{selected.phone || 'No mobile'}{selected.email ? ` · ${selected.email}` : ''}</Text><Text style={styles.heroAddress}>⌖ {selected.billingAddress || 'No primary billing address'}</Text></View></View>
          <View style={styles.stats}><View style={styles.stat}><Text style={styles.statLabel}>Linked Bills</Text><Text style={styles.statValue}>{bills.length}</Text></View><View style={styles.stat}><Text style={styles.statLabel}>Total Billing</Text><Text style={styles.statValue}>{money(billTotal)}</Text></View><View style={styles.stat}><Text style={styles.statLabel}>Wallet Balance</Text><Text style={styles.statValue}>{money(Number(selected.walletBalance ?? 0))}</Text></View></View>
          <View style={styles.sectionCard}><Text style={styles.sectionTitle}>Contact & Billing</Text><View style={styles.infoGrid}>{[['Phone', selected.phone || '—'], ['Email', selected.email || '—'], ['GSTIN', selected.gstin || '—'], ['Preferred', selected.preferredCommunication || 'WHATSAPP'], ['Opening Balance', money(Number(selected.openingBalance ?? 0))], ['Primary Address', selected.billingAddress || '—']].map(([label, value]) => <View key={label} style={styles.infoItem}><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>)}</View></View>

          <View style={styles.sectionCard}><View style={styles.sectionHead}><View><Text style={styles.sectionTitle}>Saved Addresses</Text><Text style={styles.sectionHint}>{addresses.length} address{addresses.length === 1 ? '' : 'es'}</Text></View><Pressable onPress={openAddressCreate} style={styles.addButton}><Text style={styles.addButtonText}>＋ Add Address</Text></Pressable></View>
            {addressFormOpen && <View style={styles.addressForm}><Text style={styles.formTitle}>{editingAddress ? 'Update Address' : 'Create Address'}</Text><Text style={styles.label}>Address line 1 *</Text><TextInput value={addressForm.lineOne} onChangeText={(value) => patchAddress('lineOne', value)} placeholder="House / shop / office, street" style={styles.input} /><Text style={styles.label}>Address line 2</Text><TextInput value={addressForm.lineTwo} onChangeText={(value) => patchAddress('lineTwo', value)} placeholder="Area / landmark" style={styles.input} /><View style={styles.formRow}><View style={styles.formCell}><Text style={styles.label}>City</Text><TextInput value={addressForm.city} onChangeText={(value) => patchAddress('city', value)} style={styles.input} /></View><View style={styles.formCell}><Text style={styles.label}>State</Text><TextInput value={addressForm.state} onChangeText={(value) => patchAddress('state', value)} style={styles.input} /></View></View><View style={styles.formRow}><View style={styles.formCell}><Text style={styles.label}>Postal code</Text><TextInput value={addressForm.postalCode} onChangeText={(value) => patchAddress('postalCode', value)} keyboardType="number-pad" style={styles.input} /></View><View style={styles.formCell}><Text style={styles.label}>Country</Text><TextInput value={addressForm.country} onChangeText={(value) => patchAddress('country', value)} style={styles.input} /></View></View><View style={styles.formActions}><Pressable onPress={() => setAddressFormOpen(false)} style={styles.cancelButton}><Text style={styles.cancelText}>Cancel</Text></Pressable><Pressable disabled={addressSaving} onPress={() => void saveAddress()} style={styles.saveButton}>{addressSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>{editingAddress ? 'Update' : 'Create'} Address</Text>}</Pressable></View></View>}
            {!addressFormOpen && addresses.length === 0 && <Text style={styles.emptyText}>No saved addresses yet.</Text>}
            {!addressFormOpen && addresses.map((address) => <View key={address.id} style={styles.addressRow}><View style={styles.addressIcon}><Text style={styles.addressIconText}>⌖</Text></View><Text style={styles.addressText}>{formatAddress(address)}</Text><View style={styles.rowActions}><Pressable onPress={() => openAddressEdit(address)} style={styles.iconButton}><Text style={styles.editText}>✎</Text></Pressable><Pressable onPress={() => removeAddress(address)} style={styles.iconButton}><Text style={styles.deleteText}>×</Text></Pressable></View></View>)}
          </View>

          <View style={styles.sectionCard}><View style={styles.sectionHead}><View><Text style={styles.sectionTitle}>Bills & Transactions</Text><Text style={styles.sectionHint}>{bills.length} linked invoice{bills.length === 1 ? '' : 's'}</Text></View><Text style={styles.billTotal}>{money(billTotal)}</Text></View>{bills.length === 0 ? <Text style={styles.emptyText}>Is customer ke naam ya ID se linked bill nahi mila.</Text> : bills.map((bill) => <View key={bill.id} style={styles.billRow}><View style={styles.billIcon}><Text style={styles.billIconText}>▧</Text></View><View style={styles.billCopy}><Text style={styles.billNo}>{bill.invoiceNo}</Text><Text numberOfLines={1} style={styles.billItems}>{bill.items.join(', ') || 'No items'} · {bill.paymentMode?.replace(/_/g, ' ') ?? 'CASH'}</Text><Text style={styles.billDate}>{new Date(bill.createdAt).toLocaleString()}</Text></View><Text style={styles.billAmount}>{money(bill.totalAmount)}</Text></View>)}</View>
        </ScrollView>}
      </View></View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(8, 24, 48, .62)' }, detailModal: { width: '100%', height: '94%', backgroundColor: '#F7F9FC', borderTopLeftRadius: 18, borderTopRightRadius: 18, overflow: 'hidden' }, tabletModal: { width: '90%', maxWidth: 940, height: '90%', alignSelf: 'center', borderRadius: 16, marginVertical: 24 }, detailHeader: { minHeight: 67, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.line }, detailHeading: { flex: 1 }, detailTitle: { color: colors.navy, fontSize: 18, fontWeight: '900' }, detailSubtitle: { color: colors.muted, fontSize: 9, marginTop: 4 }, close: { color: colors.muted, fontSize: 28 }, detailScroll: { flex: 1, minHeight: 0 }, detailContent: { padding: 13, gap: 10, paddingBottom: 30 }, loadingBanner: { minHeight: 42, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primarySoft, borderRadius: 8 }, loadingBannerText: { color: colors.primary, fontSize: 8.5, fontWeight: '800' }, errorBox: { padding: 10, backgroundColor: '#FFF0F0', borderRadius: 8 }, errorText: { color: '#B42318', fontSize: 9, lineHeight: 14 },
  hero: { minHeight: 105, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 11 }, heroAvatar: { width: 55, height: 55, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft }, heroAvatarText: { color: colors.primary, fontSize: 17, fontWeight: '900' }, heroCopy: { flex: 1 }, heroName: { color: colors.navy, fontSize: 17, fontWeight: '900' }, heroMeta: { color: '#344054', fontSize: 9, marginTop: 7 }, heroAddress: { color: colors.muted, fontSize: 8.5, marginTop: 7 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, stat: { flexGrow: 1, flexBasis: 140, minHeight: 72, padding: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 9 }, statLabel: { color: colors.muted, fontSize: 8 }, statValue: { color: colors.navy, fontSize: 15, fontWeight: '900', marginTop: 8 }, sectionCard: { padding: 13, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 10 }, sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 9, marginBottom: 10 }, sectionTitle: { color: colors.navy, fontSize: 12, fontWeight: '900' }, sectionHint: { color: colors.muted, fontSize: 7.5, marginTop: 4 }, infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }, infoItem: { flexGrow: 1, flexBasis: 180, minHeight: 55, padding: 9, backgroundColor: '#F8FAFC', borderRadius: 7 }, infoLabel: { color: colors.muted, fontSize: 7.5 }, infoValue: { color: colors.navy, fontSize: 9, fontWeight: '800', marginTop: 6, lineHeight: 13 },
  addButton: { height: 34, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 7 }, addButtonText: { color: '#fff', fontSize: 8, fontWeight: '900' }, addressForm: { padding: 11, backgroundColor: '#F8FAFC', borderRadius: 9 }, formTitle: { color: colors.navy, fontSize: 11, fontWeight: '900', marginBottom: 5 }, label: { color: '#475467', fontSize: 8, fontWeight: '800', marginTop: 9, marginBottom: 5 }, input: { minHeight: 41, paddingHorizontal: 10, color: colors.navy, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 7 }, formRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, formCell: { flex: 1, minWidth: 130 }, formActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 7, marginTop: 12 }, cancelButton: { height: 39, paddingHorizontal: 14, justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 7 }, cancelText: { color: colors.navy, fontSize: 8.5, fontWeight: '800' }, saveButton: { minWidth: 120, height: 39, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 7 }, saveText: { color: '#fff', fontSize: 8.5, fontWeight: '900' }, emptyText: { color: colors.muted, fontSize: 9, textAlign: 'center', paddingVertical: 22 },
  addressRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 9, borderTopWidth: 1, borderTopColor: '#EEF1F5' }, addressIcon: { width: 31, height: 31, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAF8F0', borderRadius: 7 }, addressIconText: { color: '#0B9850', fontSize: 14 }, addressText: { flex: 1, color: '#344054', fontSize: 8.5, lineHeight: 13 }, rowActions: { flexDirection: 'row', gap: 5 }, iconButton: { width: 29, height: 29, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 6 }, editText: { color: colors.primary, fontSize: 13 }, deleteText: { color: '#D92D20', fontSize: 18 },
  billTotal: { color: colors.primary, fontSize: 13, fontWeight: '900' }, billRow: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: '#EEF1F5' }, billIcon: { width: 35, height: 35, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft, borderRadius: 8 }, billIconText: { color: colors.primary, fontSize: 16 }, billCopy: { flex: 1, minWidth: 0 }, billNo: { color: colors.navy, fontSize: 9.5, fontWeight: '900' }, billItems: { color: colors.muted, fontSize: 7.5, marginTop: 4 }, billDate: { color: '#98A2B3', fontSize: 7, marginTop: 4 }, billAmount: { color: colors.navy, fontSize: 9, fontWeight: '900' },
});
