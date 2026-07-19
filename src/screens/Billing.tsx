import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, StyleSheet, useWindowDimensions } from 'react-native';
import { Pressable, ScrollView, Text, TextInput, View } from '../components/ThemedPrimitives';
import { ApiError, deleteBill, getBill, listBills } from '../api';
import type { Bill, BillPaymentMode } from '../types';
import { colors } from '../theme';
import { darkPalette, useAppTheme } from '../ThemeContext';

type TransactionStatus = 'PAID' | 'PART_PAID' | 'PENDING';
type Period = 'ALL' | 'TODAY' | 'MONTH';

function statusOf(bill: Bill): TransactionStatus {
  const total = Math.max(0, bill.totalAmount);
  const wallet = Math.max(0, bill.walletAmountUsed ?? 0);
  if (total <= 0 || wallet + 0.005 >= total || (bill.paymentMode ?? 'CASH') !== 'CREDIT') return 'PAID';
  return wallet > 0 ? 'PART_PAID' : 'PENDING';
}

const money = (value: number) => `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const errorMessage = (error: unknown) => error instanceof ApiError ? error.message : 'Bills load nahi ho sake.';

export function Billing({ token, canManage, userName, onCreateBill, onEditBill }: { token: string; canManage: boolean; userName: string; onCreateBill: () => void; onEditBill: (id: number) => void }) {
  const { isDark } = useAppTheme();
  const { width } = useWindowDimensions();
  const compactDetail = width < 900;
  const [bills, setBills] = useState<Bill[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'ALL' | TransactionStatus>('ALL');
  const [payment, setPayment] = useState<'ALL' | BillPaymentMode>('ALL');
  const [period, setPeriod] = useState<Period>('ALL');
  const [statusOpen, setStatusOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Bill | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true); setError(null);
    try { setBills(await listBills(token)); } catch (nextError) { setError(errorMessage(nextError)); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { void refresh(); }, [refresh]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = new Date();
    return bills.filter((bill) => {
      if (q && !`${bill.invoiceNo} ${bill.customerName} ${bill.items.join(' ')}`.toLowerCase().includes(q)) return false;
      if (status !== 'ALL' && statusOf(bill) !== status) return false;
      if (payment !== 'ALL' && (bill.paymentMode ?? 'CASH') !== payment) return false;
      if (period !== 'ALL') {
        const created = new Date(bill.createdAt);
        if (period === 'TODAY' && created.toDateString() !== now.toDateString()) return false;
        if (period === 'MONTH' && (created.getMonth() !== now.getMonth() || created.getFullYear() !== now.getFullYear())) return false;
      }
      return true;
    });
  }, [bills, payment, period, query, status]);

  const total = filtered.reduce((sum, bill) => sum + bill.totalAmount, 0);
  const pending = filtered.reduce((sum, bill) => sum + (statusOf(bill) === 'PAID' ? 0 : Math.max(0, bill.totalAmount - (bill.walletAmountUsed ?? 0))), 0);
  const selectedStatus = selected ? statusOf(selected) : 'PENDING';
  const selectedPaid = selected ? (selectedStatus === 'PAID' ? selected.totalAmount : Math.max(0, selected.walletAmountUsed ?? 0)) : 0;
  const selectedBalance = selected ? Math.max(0, selected.totalAmount - selectedPaid) : 0;

  const openDetail = async (bill: Bill) => {
    setSelected(bill); setDetailLoading(true);
    try { setSelected(await getBill(token, bill.id)); } catch (nextError) { setError(errorMessage(nextError)); }
    finally { setDetailLoading(false); }
  };

  const remove = (bill: Bill) => Alert.alert('Invoice delete karein?', 'Catalog stock server par restore ho jayega.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => void (async () => {
      try { await deleteBill(token, bill.id); setBills((rows) => rows.filter((row) => row.id !== bill.id)); setSelected(null); }
      catch (nextError) { setError(errorMessage(nextError)); }
    })() },
  ]);

  return <View style={isDark && styles.darkPage}>
    <View style={styles.pageHeader}><View><Text style={[styles.pageTitle, isDark && styles.darkText]}>Sales & Transactions</Text><Text style={[styles.pageSubtitle, isDark && styles.darkMuted]}>Created invoices and payment status</Text></View>{canManage && <Pressable onPress={onCreateBill} style={styles.create}><Text style={styles.createText}>＋ Create Invoice</Text></Pressable>}</View>
    <View style={styles.summary}>
      <View style={styles.stat}><Text style={styles.statLabel}>Transactions</Text><Text style={styles.statValue}>{filtered.length}</Text></View>
      <View style={styles.stat}><Text style={styles.statLabel}>Total sale</Text><Text style={styles.statValue}>{money(total)}</Text></View>
      <View style={styles.stat}><Text style={styles.statLabel}>Pending</Text><Text style={[styles.statValue, styles.pendingValue]}>{money(pending)}</Text></View>
    </View>
    <View style={styles.toolbar}>
      <View style={[styles.search, isDark && styles.darkInput]}><Text style={styles.searchIcon}>⌕</Text><TextInput value={query} onChangeText={setQuery} placeholder="Invoice, customer or item..." placeholderTextColor="#98A2B3" style={[styles.searchInput, isDark && styles.darkText]} /></View>
      <View style={[styles.dropdownWrap, statusOpen && styles.dropdownRaised]}><Pressable onPress={() => { setStatusOpen((open) => !open); setPaymentOpen(false); }} style={[styles.dropdownButton, status !== 'ALL' && styles.dropdownButtonActive]}><View><Text style={styles.dropdownLabel}>Status</Text><Text style={[styles.dropdownValue, status !== 'ALL' && styles.dropdownValueActive]}>{status.replace(/_/g, ' ')}</Text></View><Text style={styles.dropdownChevron}>{statusOpen ? '⌃' : '⌄'}</Text></Pressable>{statusOpen && <View style={styles.dropdownMenu}>{(['ALL', 'PAID', 'PART_PAID', 'PENDING'] as const).map((value) => <Pressable key={value} onPress={() => { setStatus(value); setStatusOpen(false); }} style={[styles.dropdownOption, status === value && styles.dropdownOptionActive]}><Text style={[styles.dropdownOptionText, status === value && styles.dropdownOptionTextActive]}>{value.replace(/_/g, ' ')}</Text>{status === value && <Text style={styles.check}>✓</Text>}</Pressable>)}</View>}</View>
      <View style={[styles.dropdownWrap, styles.paymentDropdown, paymentOpen && styles.dropdownRaised]}><Pressable onPress={() => { setPaymentOpen((open) => !open); setStatusOpen(false); }} style={[styles.dropdownButton, payment !== 'ALL' && styles.dropdownButtonActive]}><View><Text style={styles.dropdownLabel}>Payment Mode</Text><Text style={[styles.dropdownValue, payment !== 'ALL' && styles.dropdownValueActive]}>{payment.replace(/_/g, ' ')}</Text></View><Text style={styles.dropdownChevron}>{paymentOpen ? '⌃' : '⌄'}</Text></Pressable>{paymentOpen && <View style={styles.dropdownMenu}>{(['ALL', 'CASH', 'CARD', 'UPI', 'BANK_TRANSFER', 'CREDIT', 'CHEQUE'] as const).map((value) => <Pressable key={value} onPress={() => { setPayment(value); setPaymentOpen(false); }} style={[styles.dropdownOption, payment === value && styles.dropdownOptionActive]}><Text style={[styles.dropdownOptionText, payment === value && styles.dropdownOptionTextActive]}>{value.replace(/_/g, ' ')}</Text>{payment === value && <Text style={styles.check}>✓</Text>}</Pressable>)}</View>}</View>
      <Pressable onPress={() => void refresh()} style={styles.refresh}><Text style={styles.refreshText}>↻ Refresh</Text></Pressable>
    </View>
    <View style={styles.periodBar}><Text style={styles.filterLabel}>Period</Text><View style={styles.periods}>{(['ALL', 'TODAY', 'MONTH'] as const).map((value) => <Pressable key={value} onPress={() => setPeriod(value)} style={[styles.period, period === value && styles.periodActive]}><Text style={[styles.periodText, period === value && styles.periodTextActive]}>{value === 'MONTH' ? 'This month' : value}</Text></Pressable>)}</View></View>
    {error && <View style={styles.error}><Text style={styles.errorText}>{error}</Text></View>}
    {loading ? <View style={styles.state}><ActivityIndicator color={colors.primary} /><Text style={styles.stateText}>Transactions loading...</Text></View> : filtered.length === 0 ? <View style={styles.state}><Text style={styles.empty}>No transactions found</Text></View> : <View style={styles.list}>{filtered.map((bill) => {
      const billStatus = statusOf(bill);
      return <Pressable key={bill.id} onPress={() => void openDetail(bill)} style={styles.card}>
        <View style={styles.invoiceIcon}><Text style={styles.invoiceIconText}>▧</Text></View><View style={styles.cardMain}><View style={styles.titleLine}><Text style={styles.invoiceNo}>{bill.invoiceNo}</Text><Text style={[styles.badge, billStatus === 'PAID' ? styles.paid : billStatus === 'PART_PAID' ? styles.partPaid : styles.unpaid]}>{billStatus.replace(/_/g, ' ')}</Text></View><Text style={styles.customer}>{bill.customerName}</Text><Text numberOfLines={1} style={styles.items}>{bill.items.length ? bill.items.join(', ') : 'No items'} · {bill.paymentMode?.replace(/_/g, ' ') ?? 'CASH'}</Text><Text style={styles.date}>{new Date(bill.createdAt).toLocaleString()}</Text></View><View style={styles.cardRight}><Text style={styles.amount}>{money(bill.totalAmount)}</Text><Text style={styles.chevron}>›</Text></View>
      </Pressable>;
    })}</View>}

    <Modal visible={selected != null} transparent animationType="fade" onRequestClose={() => setSelected(null)}>
      <View style={styles.backdrop}>
        <View style={styles.modal}>
          <View style={styles.modalHead}>
            <Pressable onPress={() => setSelected(null)} style={styles.modalBack}><Text style={styles.modalBackText}>‹</Text></Pressable>
            <View style={styles.modalHeadingCopy}><Text style={styles.modalTitle}>Invoice Details</Text><Text style={styles.modalHint}>Home　›　Sales & Billing　›　Invoice Details</Text></View>
            <View style={styles.headerActions}>{!compactDetail && <><Pressable onPress={() => Alert.alert('Print Invoice', 'Print integration next step mein connect ki ja sakti hai.')} style={styles.headerAction}><Text style={styles.headerActionText}>▣　Print</Text></Pressable><Pressable onPress={() => Alert.alert('Share Invoice', 'Share integration next step mein connect ki ja sakti hai.')} style={styles.headerAction}><Text style={styles.headerActionText}>⌯　Share</Text></Pressable></>}<Pressable onPress={() => setSelected(null)} style={styles.closeButton}><Text style={styles.close}>×</Text></Pressable></View>
          </View>
          {detailLoading ? <View style={styles.detailLoading}><ActivityIndicator color={colors.primary} size="large" /></View> : selected && <ScrollView style={styles.detailScroll} contentContainerStyle={styles.detail} nestedScrollEnabled>
            <View style={[styles.detailColumns, compactDetail && styles.detailColumnsCompact]}>
              <View style={styles.detailMain}>
                <View style={styles.invoiceHero}>
                  <View style={styles.heroIcon}><Text style={styles.heroIconText}>▤</Text></View>
                  <View style={styles.heroCopy}><View style={styles.heroTitleRow}><Text style={styles.heroInvoice}>{selected.invoiceNo}</Text><Text style={[styles.badge, selectedStatus === 'PAID' ? styles.paid : selectedStatus === 'PART_PAID' ? styles.partPaid : styles.unpaid]}>{selectedStatus.replace(/_/g, ' ')}</Text></View><Text style={styles.heroCustomer}>♙　{selected.customerName}</Text><Text style={styles.heroDate}>▣　Invoice Date: {new Date(selected.createdAt).toLocaleString()}</Text></View>
                  <View style={styles.heroTotal}><Text style={styles.detailTotal}>{money(selected.totalAmount)}</Text><Text style={selectedStatus === 'PAID' ? styles.heroPaid : styles.heroPending}>{selectedStatus === 'PAID' ? 'Paid　●' : selectedStatus.replace(/_/g, ' ')}</Text></View>
                </View>

                <View style={styles.detailCard}>
                  <View style={styles.cardSectionHead}><Text style={styles.cardSectionIcon}>◈</Text><Text style={styles.cardSectionTitle}>Line Items ({selected.lines.length})</Text></View>
                  <View style={styles.invoiceTableHead}><Text style={styles.indexCell}>#</Text><Text style={styles.itemCell}>ITEM DETAILS</Text><Text style={styles.numberCell}>QTY</Text>{!compactDetail && <><Text style={styles.numberCell}>PRICE</Text><Text style={styles.numberCell}>DISC.</Text><Text style={styles.numberCell}>TAX</Text></>}<Text style={styles.amountCell}>AMOUNT</Text></View>
                  {selected.lines.map((line, index) => <View key={line.id} style={styles.invoiceLine}><Text style={styles.indexCell}>{index + 1}</Text><View style={styles.itemCell}><Text style={styles.lineName}>{line.description}</Text><Text style={styles.lineMeta}>{line.inventoryId ? `Inventory #${line.inventoryId}` : 'Custom item'}{compactDetail ? ` · ${money(line.rate)}` : ''}</Text></View><Text style={styles.numberCell}>{line.quantity}</Text>{!compactDetail && <><Text style={styles.numberCell}>{money(line.rate)}</Text><Text style={styles.numberCell}>{money(line.discountAmount ?? 0)}</Text><Text style={styles.numberCell}>{money(line.taxAmount ?? 0)}</Text></>}<Text style={[styles.amountCell, styles.lineAmount]}>{money(line.lineAmount + (line.taxAmount ?? 0))}</Text></View>)}
                  <View style={styles.orderNote}><Text style={styles.orderNoteText}>＋　Add Order Note</Text></View><Text style={styles.noNote}>No notes added</Text>
                </View>

                <View style={[styles.lowerCards, compactDetail && styles.lowerCardsCompact]}>
                  <View style={[styles.detailCard, styles.lowerCard]}><View style={styles.cardSectionHead}><Text style={styles.cardSectionIcon}>♙</Text><Text style={styles.cardSectionTitle}>Customer Details</Text></View>{[['Customer Name', selected.customerName], ['Mobile', 'Not available'], ['Billing Address', 'Not available']].map(([label, value]) => <View key={label} style={styles.infoRow}><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>)}</View>
                  <View style={[styles.detailCard, styles.lowerCard]}><View style={styles.cardSectionHead}><Text style={styles.cardSectionIcon}>▣</Text><Text style={styles.cardSectionTitle}>Billing Summary</Text></View>{[['Taxable Amount', money(selected.subtotal - (selected.discountAmount ?? 0))], ['Discount', money(selected.discountAmount ?? 0)], ['Tax', money(selected.taxAmount)]].map(([label, value]) => <View key={label} style={styles.infoRow}><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>)}<View style={styles.summaryTotal}><Text style={styles.summaryTotalLabel}>Total Amount</Text><Text style={styles.summaryTotalValue}>{money(selected.totalAmount)}</Text></View></View>
                </View>
              </View>

              <View style={[styles.detailSide, compactDetail && styles.detailSideCompact]}>
                <View style={styles.detailCard}><View style={styles.cardSectionHead}><Text style={styles.cardSectionIcon}>▣</Text><Text style={styles.cardSectionTitle}>Payment Summary</Text></View>{[['Payment Method', selected.paymentMode?.replace(/_/g, ' ') ?? 'CASH'], ['Subtotal', money(selected.subtotal)], ['Discount', money(selected.discountAmount ?? 0)], ['Tax', money(selected.taxAmount)], ['Total Amount', money(selected.totalAmount)]].map(([label, value], index) => <View key={label} style={[styles.infoRow, index === 4 && styles.paymentTotalRow]}><Text style={[styles.infoLabel, index === 4 && styles.paymentTotalLabel]}>{label}</Text><Text style={[styles.infoValue, index === 4 && styles.paymentTotalValue]}>{value}</Text></View>)}<View style={styles.paidRow}><Text style={styles.paidRowLabel}>Paid Amount</Text><Text style={styles.paidRowValue}>{money(selectedPaid)}</Text></View><View style={styles.infoRow}><Text style={styles.infoLabel}>Balance Amount</Text><Text style={styles.infoValue}>{money(selectedBalance)}</Text></View></View>
                <View style={styles.detailCard}><View style={styles.cardSectionHead}><Text style={styles.cardSectionIcon}>ⓘ</Text><Text style={styles.cardSectionTitle}>Invoice Information</Text></View><View style={styles.infoRow}><Text style={styles.infoLabel}>Invoice Created</Text><Text style={styles.infoValue}>{new Date(selected.createdAt).toLocaleString()}</Text></View><View style={styles.infoRow}><Text style={styles.infoLabel}>Created By</Text><Text style={styles.infoValue}>{userName}</Text></View><View style={styles.infoRow}><Text style={styles.infoLabel}>Last Updated</Text><Text style={styles.infoValue}>{new Date(selected.createdAt).toLocaleString()}</Text></View></View>
                <View style={styles.detailCard}><View style={styles.cardSectionHead}><Text style={styles.cardSectionIcon}>ϟ</Text><Text style={styles.cardSectionTitle}>Quick Actions</Text></View><View style={styles.quickGrid}>{[['▣', 'Print Invoice'], ['⌯', 'Share Invoice'], ['↓', 'Download PDF'], ['✉', 'Email Invoice'], ['◉', 'WhatsApp'], ['▧', 'Duplicate']].map(([icon, label]) => <Pressable key={label} onPress={() => Alert.alert(label, `${label} integration next step mein connect ki ja sakti hai.`)} style={styles.quickAction}><Text style={styles.quickIcon}>{icon}</Text><Text style={styles.quickLabel}>{label}</Text></Pressable>)}</View></View>
              </View>
            </View>
          </ScrollView>}
          {canManage && selected && <View style={styles.modalActions}><Pressable onPress={() => remove(selected)} style={styles.delete}><Text style={styles.deleteText}>⌫　Delete Invoice</Text></Pressable><Pressable onPress={() => { const id = selected.id; setSelected(null); onEditBill(id); }} style={styles.editOutline}><Text style={styles.editOutlineText}>✎　Edit Invoice</Text></Pressable><Pressable onPress={() => { const id = selected.id; setSelected(null); onEditBill(id); }} style={styles.edit}><Text style={styles.editText}>▣　View / Edit Payment</Text></Pressable></View>}
        </View>
      </View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  darkPage: { backgroundColor: darkPalette.canvas }, darkText: { color: darkPalette.text }, darkMuted: { color: darkPalette.muted }, darkInput: { backgroundColor: darkPalette.input, borderColor: darkPalette.line },
  pageHeader: { minHeight: 62, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 14 }, pageTitle: { color: colors.navy, fontSize: 24, fontWeight: '900' }, pageSubtitle: { color: colors.muted, fontSize: 11, marginTop: 5 },
  summary: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 14 }, stat: { flexGrow: 1, flexBasis: 150, padding: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 10 }, statLabel: { color: colors.muted, fontSize: 10, fontWeight: '700' }, statValue: { color: colors.navy, fontSize: 17, fontWeight: '900', marginTop: 7 }, pendingValue: { color: '#D92D20' },
  toolbar: { zIndex: 20, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 9 }, search: { flex: 1, minWidth: 240, height: 46, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 9 }, searchIcon: { color: colors.muted, fontSize: 19 }, searchInput: { flex: 1, marginLeft: 7, color: colors.navy }, refresh: { height: 46, paddingHorizontal: 13, justifyContent: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 9 }, refreshText: { color: colors.navy, fontSize: 10, fontWeight: '800' }, create: { height: 43, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 9, shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: .2, shadowRadius: 7, elevation: 3 }, createText: { color: '#fff', fontSize: 10, fontWeight: '900' },
  dropdownWrap: { position: 'relative', width: 145 }, paymentDropdown: { width: 165 }, dropdownRaised: { zIndex: 30, elevation: 12 }, dropdownButton: { height: 46, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 9 }, dropdownButtonActive: { borderColor: '#AAA7FF', backgroundColor: '#FCFCFF' }, dropdownLabel: { color: '#98A2B3', fontSize: 7, fontWeight: '700' }, dropdownValue: { color: colors.navy, fontSize: 9, fontWeight: '800', marginTop: 3 }, dropdownValueActive: { color: colors.primary }, dropdownChevron: { color: colors.muted, fontSize: 12 }, dropdownMenu: { position: 'absolute', top: 50, left: 0, right: 0, padding: 5, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 9, shadowColor: '#101828', shadowOffset: { width: 0, height: 7 }, shadowOpacity: .16, shadowRadius: 14, elevation: 12 }, dropdownOption: { minHeight: 34, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 6 }, dropdownOptionActive: { backgroundColor: colors.primarySoft }, dropdownOptionText: { color: '#475467', fontSize: 8.5, fontWeight: '700' }, dropdownOptionTextActive: { color: colors.primary, fontWeight: '900' }, check: { color: colors.primary, fontSize: 10, fontWeight: '900' },
  periodBar: { zIndex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 10 }, filterLabel: { color: colors.muted, fontSize: 9, fontWeight: '800' }, periods: { flexDirection: 'row', gap: 7 }, period: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 7 }, periodActive: { backgroundColor: '#E9E7FF' }, periodText: { color: colors.muted, fontSize: 9, fontWeight: '700' }, periodTextActive: { color: colors.primary },
  error: { padding: 11, marginBottom: 10, borderRadius: 8, backgroundColor: '#FFF0F0' }, errorText: { color: '#B42318', fontSize: 11 }, state: { minHeight: 180, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 11 }, stateText: { color: colors.muted, fontSize: 10, marginTop: 9 }, empty: { color: colors.muted, fontWeight: '800' }, list: { gap: 9 }, card: { minHeight: 104, padding: 13, flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 11 }, invoiceIcon: { width: 41, height: 41, borderRadius: 9, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }, invoiceIconText: { color: colors.primary, fontSize: 19 }, cardMain: { flex: 1, minWidth: 0 }, titleLine: { flexDirection: 'row', alignItems: 'center', gap: 7 }, invoiceNo: { color: colors.navy, fontSize: 12, fontWeight: '900' }, customer: { color: '#344A68', fontSize: 10, fontWeight: '700', marginTop: 5 }, items: { color: colors.muted, fontSize: 9, marginTop: 5 }, date: { color: '#98A2B3', fontSize: 8, marginTop: 5 }, cardRight: { alignItems: 'flex-end', gap: 13 }, amount: { color: colors.navy, fontSize: 12, fontWeight: '900' }, chevron: { color: colors.primary, fontSize: 22 }, badge: { overflow: 'hidden', borderRadius: 5, paddingHorizontal: 6, paddingVertical: 3, fontSize: 8, fontWeight: '900' }, paid: { color: '#087A45', backgroundColor: '#E7F8EF' }, partPaid: { color: '#B66200', backgroundColor: '#FFF1DC' }, unpaid: { color: '#C43238', backgroundColor: '#FFE9EA' },
  backdrop: { flex: 1, padding: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(5,18,39,.72)' },
  modal: { width: '100%', maxWidth: 1120, height: '95%', backgroundColor: '#F7F9FC', borderRadius: 16, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 14 }, shadowOpacity: .28, shadowRadius: 28, elevation: 20 },
  modalHead: { minHeight: 68, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.line },
  modalBack: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 7 }, modalBackText: { color: colors.navy, fontSize: 25, lineHeight: 27 }, modalHeadingCopy: { flex: 1 }, modalTitle: { color: colors.navy, fontSize: 17, fontWeight: '900' }, modalHint: { color: colors.muted, fontSize: 8, marginTop: 4 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 }, headerAction: { height: 34, paddingHorizontal: 10, justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 7 }, headerActionText: { color: colors.navy, fontSize: 8, fontWeight: '800' }, closeButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F7FA', borderRadius: 7 }, close: { color: colors.muted, fontSize: 23, lineHeight: 25 },
  detailLoading: { flex: 1, alignItems: 'center', justifyContent: 'center' }, detailScroll: { flex: 1 }, detail: { padding: 13 }, detailColumns: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 }, detailColumnsCompact: { flexDirection: 'column' }, detailMain: { flex: 1, width: '100%', gap: 11 }, detailSide: { width: 310, gap: 11 }, detailSideCompact: { width: '100%' },
  invoiceHero: { minHeight: 126, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 10 }, heroIcon: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E4F8EA', borderRadius: 10 }, heroIconText: { color: '#0AA454', fontSize: 26, fontWeight: '900' }, heroCopy: { flex: 1 }, heroTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 }, heroInvoice: { color: colors.navy, fontSize: 16, fontWeight: '900' }, heroCustomer: { color: '#344054', fontSize: 9, fontWeight: '700', marginTop: 10 }, heroDate: { color: colors.muted, fontSize: 8, marginTop: 8 }, heroTotal: { alignItems: 'flex-end' }, detailTotal: { color: colors.primary, fontSize: 21, fontWeight: '900' }, heroPaid: { color: '#0B9850', fontSize: 8, fontWeight: '900', marginTop: 12 }, heroPending: { color: '#D97706', fontSize: 8, fontWeight: '900', marginTop: 12 },
  detailCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 10, overflow: 'hidden' }, cardSectionHead: { minHeight: 49, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderBottomColor: colors.line }, cardSectionIcon: { color: colors.primary, fontSize: 13, fontWeight: '900' }, cardSectionTitle: { color: colors.navy, fontSize: 11, fontWeight: '900' },
  invoiceTableHead: { minHeight: 36, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC' }, invoiceLine: { minHeight: 64, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#EEF1F5' }, indexCell: { width: 25, color: colors.muted, fontSize: 7.5 }, itemCell: { flex: 1, minWidth: 90, paddingRight: 6, color: colors.muted, fontSize: 7, fontWeight: '800' }, numberCell: { width: 55, color: '#344054', textAlign: 'center', fontSize: 7.5 }, amountCell: { width: 70, color: '#344054', textAlign: 'right', fontSize: 7.5, fontWeight: '800' }, lineName: { color: colors.navy, fontSize: 8.5, fontWeight: '900' }, lineMeta: { color: colors.muted, fontSize: 7, marginTop: 5 }, lineAmount: { color: colors.navy, fontWeight: '900' },
  orderNote: { height: 34, marginHorizontal: 12, marginTop: 10, paddingHorizontal: 10, justifyContent: 'center', borderWidth: 1, borderColor: '#C9C7FF', borderRadius: 6 }, orderNoteText: { color: colors.primary, fontSize: 8, fontWeight: '800' }, noNote: { color: colors.muted, fontSize: 7, marginHorizontal: 13, marginTop: 7, marginBottom: 12 },
  lowerCards: { flexDirection: 'row', alignItems: 'stretch', gap: 11 }, lowerCardsCompact: { flexDirection: 'column' }, lowerCard: { flex: 1 }, infoRow: { minHeight: 35, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 9 }, infoLabel: { color: colors.muted, fontSize: 7.5 }, infoValue: { flexShrink: 1, color: colors.navy, textAlign: 'right', fontSize: 7.5, fontWeight: '800' }, summaryTotal: { minHeight: 37, marginTop: 3, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.primarySoft }, summaryTotalLabel: { color: colors.primary, fontSize: 8, fontWeight: '900' }, summaryTotalValue: { color: colors.primary, fontSize: 10, fontWeight: '900' },
  paymentTotalRow: { marginTop: 4, borderTopWidth: 1, borderTopColor: colors.line }, paymentTotalLabel: { color: colors.navy, fontWeight: '900' }, paymentTotalValue: { color: colors.navy, fontSize: 9, fontWeight: '900' }, paidRow: { minHeight: 37, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#EBF8F0' }, paidRowLabel: { color: '#098A48', fontSize: 8, fontWeight: '900' }, paidRowValue: { color: '#098A48', fontSize: 10, fontWeight: '900' },
  quickGrid: { padding: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, quickAction: { flexGrow: 1, flexBasis: 78, minHeight: 60, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FBFCFF', borderWidth: 1, borderColor: colors.line, borderRadius: 7 }, quickIcon: { color: colors.primary, fontSize: 15, fontWeight: '900' }, quickLabel: { color: '#344054', fontSize: 6.5, fontWeight: '800', marginTop: 6 },
  modalActions: { minHeight: 65, padding: 10, flexDirection: 'row', justifyContent: 'flex-end', gap: 8, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.line }, delete: { flex: 1, maxWidth: 230, height: 43, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FDA29B', borderRadius: 8 }, deleteText: { color: '#D92D20', fontSize: 9, fontWeight: '900' }, editOutline: { flex: 1, maxWidth: 230, height: 43, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#B9B5FF', borderRadius: 8 }, editOutlineText: { color: colors.primary, fontSize: 9, fontWeight: '900' }, edit: { flex: 1, maxWidth: 260, height: 43, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: colors.primary }, editText: { color: '#fff', fontSize: 9, fontWeight: '900' },
});
