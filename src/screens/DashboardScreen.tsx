import { useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandLogo } from '../components/BrandLogo';
import { Pressable, ScrollView, Text, TextInput, View } from '../components/ThemedPrimitives';
import { darkPalette, useAppTheme } from '../ThemeContext';
import type { User } from '../types';
import { Billing } from './Billing';
import { Customers } from './Customers';
import { Dashboard } from './Dashboard';
import { Expenses } from './Expenses';
import { Inventory } from './Inventory';
import { Invoice } from './Invoice';
import { Masters } from './Masters';
import { Purchases } from './Purchases';
import { Reports } from './Reports';
import type { ScreenRoute } from './ScreenUI';
import { Settings } from './Settings';
import { Staff } from './Staff';
import { Suppliers } from './Suppliers';

type NavItem = {
  key: string;
  icon: string;
  label: string;
  route: ScreenRoute;
};

const menu: NavItem[] = [
  { key: 'dashboard', icon: '⌂', label: 'Dashboard', route: 'dashboard' },
  { key: 'sales', icon: '▦', label: 'Sales & Billing', route: 'billing' },
  { key: 'purchase', icon: '⇄', label: 'Purchase', route: 'purchases' },
  { key: 'inventory', icon: '◫', label: 'Inventory & Stock', route: 'inventory' },
  { key: 'customers', icon: '♙', label: 'Customers', route: 'customers' },
  { key: 'suppliers', icon: '♧', label: 'Suppliers', route: 'suppliers' },
  { key: 'expenses', icon: '₹', label: 'Expenses', route: 'expenses' },
  { key: 'accounting', icon: '▤', label: 'Accounting', route: 'reports' },
  { key: 'reports', icon: '◩', label: 'Reports & Insights', route: 'reports' },
  { key: 'gst', icon: '◇', label: 'GST Reports', route: 'reports' },
  { key: 'masters', icon: '％', label: 'Taxes, Units & Categories', route: 'masters' },
  { key: 'settings', icon: '⚙', label: 'Settings', route: 'settings' },
  { key: 'users', icon: '♙', label: 'Users & Roles', route: 'staff' },
];

const primaryNav: Partial<Record<ScreenRoute, string>> = {
  dashboard: 'dashboard',
  billing: 'sales',
  invoice: 'sales',
  purchases: 'purchase',
  inventory: 'inventory',
  customers: 'customers',
  suppliers: 'suppliers',
  staff: 'users',
  expenses: 'expenses',
  reports: 'reports',
  masters: 'masters',
  settings: 'settings',
};

function Sidebar({
  user,
  activeKey,
  mobile = false,
  onNavigate,
  onClose,
  onLogout,
}: {
  user: User;
  activeKey: string;
  mobile?: boolean;
  onNavigate: (item: NavItem) => void;
  onClose?: () => void;
  onLogout: () => void;
}) {
  const initials = user.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <View style={[styles.sidebar, mobile && styles.mobileSidebar]}>
      <View style={styles.brandRow}>
        <BrandLogo compact inverse />
        <Text style={styles.erp}>ERP</Text>
        {mobile && (
          <Pressable accessibilityLabel="Close menu" onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeText}>×</Text>
          </Pressable>
        )}
      </View>
      <Pressable style={styles.branchSwitcher}>
        <View style={styles.branchDot} />
        <View style={styles.branchCopy}>
          <Text style={styles.branchName} numberOfLines={1}>{user.branchName || 'Main Branch'}</Text>
          <Text style={styles.branchCaption}>Current branch</Text>
        </View>
        <Text style={styles.chevron}>⌄</Text>
      </Pressable>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.menu}>
        {menu.map((item) => {
          const active = activeKey === item.key;
          return (
            <Pressable
              accessibilityRole="button"
              key={item.key}
              onPress={() => onNavigate(item)}
              style={({ pressed }) => [styles.menuItem, active && styles.active, pressed && styles.menuPressed]}
            >
              <View style={[styles.iconBox, active && styles.iconBoxActive]}>
                <Text style={[styles.icon, active && styles.activeText]}>{item.icon}</Text>
              </View>
              <Text style={[styles.label, active && styles.activeText]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Pressable style={styles.helpCard}>
        <View style={styles.helpIcon}><Text style={styles.helpIconText}>?</Text></View>
        <View style={styles.helpCopy}>
          <Text style={styles.helpTitle}>Need Help?</Text>
          <Text style={styles.helpCaption}>Contact Support</Text>
        </View>
        <Text style={styles.helpArrow}>›</Text>
      </Pressable>
      <View style={styles.profileCard}>
        <View style={styles.profileAvatar}><Text style={styles.profileInitial}>{initials || 'SB'}</Text></View>
        <View style={styles.profileCopy}>
          <Text style={styles.profileName} numberOfLines={1}>{user.fullName}</Text>
          <Text style={styles.profileRole} numberOfLines={1}>{user.role.replace(/_/g, ' ')}</Text>
        </View>
        <Pressable accessibilityLabel="Log out" onPress={onLogout} hitSlop={8}>
          <Text style={styles.logoutIcon}>↪</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function DashboardScreen({ token, user, onUserUpdated, onLogout }: { token: string; user: User; onUserUpdated: (user: User) => void; onLogout: () => void }) {
  const { isDark } = useAppTheme();
  const { width } = useWindowDimensions();
  const desktop = width >= 768;
  const [route, setRoute] = useState<ScreenRoute>('dashboard');
  const [activeNav, setActiveNav] = useState('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingBillId, setEditingBillId] = useState<number | null>(null);
  const permissions = Array.isArray(user.permissions) ? user.permissions : [];
  const canManageBills = permissions.includes('CAN_CREATE_BILL');
  const activeRoute = route === 'invoice' ? 'billing' : route;

  const navigateToRoute = (target: ScreenRoute) => {
    if (target === 'billing') setEditingBillId(null);
    setActiveNav(primaryNav[target] ?? target);
    setRoute(target);
    setDrawerOpen(false);
  };
  const navigateFromMenu = (item: NavItem) => {
    if (item.route === 'billing') setEditingBillId(null);
    setActiveNav(item.key);
    setRoute(item.route);
    setDrawerOpen(false);
  };
  const openCreateBill = () => {
    if (!canManageBills) return;
    setEditingBillId(null);
    setActiveNav('sales');
    setRoute('invoice');
  };
  const openEditBill = (id: number) => {
    setEditingBillId(id);
    setActiveNav('sales');
    setRoute('invoice');
  };
  const closeInvoice = () => {
    setEditingBillId(null);
    setActiveNav('sales');
    setRoute('billing');
  };

  const screen = route === 'dashboard'
    ? <Dashboard token={token} user={user} navigate={navigateToRoute} />
    : route === 'billing'
      ? <Billing token={token} canManage={canManageBills} userName={user.fullName} onCreateBill={openCreateBill} onEditBill={openEditBill} />
      : route === 'invoice'
        ? <Invoice token={token} user={user} editBillId={editingBillId} onClose={closeInvoice} onSaved={closeInvoice} />
        : route === 'purchases'
          ? <Purchases token={token} user={user} />
          : route === 'inventory'
            ? <Inventory token={token} user={user} />
            : route === 'customers'
              ? <Customers token={token} />
              : route === 'suppliers'
                ? <Suppliers token={token} />
                : route === 'staff'
                  ? <Staff token={token} user={user} />
                  : route === 'expenses'
                    ? <Expenses />
                    : route === 'reports'
                      ? <Reports token={token} user={user} />
                      : route === 'masters'
                        ? <Masters token={token} user={user} />
                      : <Settings token={token} user={user} navigate={navigateToRoute} onUserUpdated={onUserUpdated} onLogout={onLogout} />;

  const invoiceMobile = !desktop && route === 'invoice';
  const currentTitle = menu.find((item) => item.key === activeNav)?.label ?? 'Dashboard';

  return (
    <SafeAreaView style={[styles.safe, isDark && { backgroundColor: darkPalette.canvas }]}>
      <View style={[styles.shell, isDark && { backgroundColor: darkPalette.canvas }]}>
        {desktop && <Sidebar user={user} activeKey={activeNav} onNavigate={navigateFromMenu} onLogout={onLogout} />}
        <View style={[styles.main, isDark && { backgroundColor: darkPalette.canvas }]}>
          {!invoiceMobile && (
            <View style={[styles.topbar, isDark && { backgroundColor: darkPalette.surface, borderBottomColor: darkPalette.line }]}>
              {!desktop && (
                <Pressable accessibilityLabel="Open menu" onPress={() => setDrawerOpen(true)} style={[styles.hamburgerButton, isDark && { borderColor: darkPalette.line }]}>
                  <Text style={[styles.hamburger, isDark && { color: darkPalette.text }]}>☰</Text>
                </Pressable>
              )}
              {desktop ? (
                <>
                  <View style={[styles.branchSelect, isDark && { borderColor: darkPalette.line }]}><Text style={[styles.branchSelectText, isDark && { color: darkPalette.text }]}>⌖　{user.branchName || 'Main Branch'}　⌄</Text></View>
                  <View style={[styles.globalSearch, isDark && { borderColor: darkPalette.line, backgroundColor: darkPalette.input }]}>
                    <Text style={styles.searchIcon}>⌕</Text>
                    <TextInput placeholder="Search anything..." placeholderTextColor={isDark ? darkPalette.muted : '#71809A'} style={[styles.searchInput, isDark && { color: darkPalette.text }]} />
                  </View>
                  <Text style={[styles.notification, isDark && { color: darkPalette.text }]}>♧</Text>
                  <View style={styles.userBadge}><Text style={styles.userInitial}>{user.fullName[0]?.toUpperCase()}</Text></View>
                  <View><Text style={[styles.userName, isDark && { color: darkPalette.text }]}>{user.fullName}</Text><Text style={[styles.userRole, isDark && { color: darkPalette.muted }]}>{user.role.replace(/_/g, ' ')}</Text></View>
                  <Text style={styles.topChevron}>⌄</Text>
                </>
              ) : (
                <>
                  <Text style={[styles.mobileTitle, isDark && { color: darkPalette.text }]}>{currentTitle}</Text>
                  <Text style={[styles.notification, isDark && { color: darkPalette.text }]}>♧</Text>
                </>
              )}
            </View>
          )}
          <ScrollView
            style={styles.pageScroll}
            contentContainerStyle={[styles.content, desktop && styles.desktopContent, invoiceMobile && styles.invoiceContent]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            nestedScrollEnabled
            showsVerticalScrollIndicator
          >
            {screen}
          </ScrollView>
          {!desktop && !invoiceMobile && (
            <View style={[styles.bottom, isDark && { backgroundColor: darkPalette.surface, borderTopColor: darkPalette.line }]}>
              <Pressable onPress={() => navigateToRoute('dashboard')} style={styles.nav}><Text style={styles.navIcon}>⌂</Text><Text style={[styles.navLabel, activeRoute === 'dashboard' && styles.navActive]}>Dashboard</Text></Pressable>
              <Pressable onPress={() => navigateToRoute('billing')} style={styles.nav}><Text style={styles.navIcon}>▦</Text><Text style={[styles.navLabel, activeRoute === 'billing' && styles.navActive]}>Sales</Text></Pressable>
              <Pressable onPress={openCreateBill} style={[styles.nav, styles.add]}><Text style={[styles.navIcon, styles.addText]}>＋</Text></Pressable>
              <Pressable onPress={() => navigateToRoute('reports')} style={styles.nav}><Text style={styles.navIcon}>◩</Text><Text style={[styles.navLabel, activeRoute === 'reports' && styles.navActive]}>Reports</Text></Pressable>
              <Pressable onPress={() => setDrawerOpen(true)} style={styles.nav}><Text style={styles.navIcon}>☰</Text><Text style={styles.navLabel}>More</Text></Pressable>
            </View>
          )}
        </View>
        {!desktop && drawerOpen && (
          <View style={styles.drawerLayer}>
            <Pressable accessibilityLabel="Close menu" onPress={() => setDrawerOpen(false)} style={styles.backdrop} />
            <Sidebar mobile user={user} activeKey={activeNav} onNavigate={navigateFromMenu} onClose={() => setDrawerOpen(false)} onLogout={onLogout} />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#071B33' },
  shell: { flex: 1, minHeight: 0, flexDirection: 'row', backgroundColor: '#F7F9FC' },
  sidebar: { width: 246, backgroundColor: '#071B33', paddingHorizontal: 14, paddingTop: 18, paddingBottom: 14 },
  mobileSidebar: { width: 280, maxWidth: '84%', height: '100%', position: 'absolute', left: 0, top: 0, zIndex: 3, shadowColor: '#000', shadowOffset: { width: 8, height: 0 }, shadowOpacity: 0.24, shadowRadius: 18, elevation: 18 },
  brandRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 },
  erp: { color: '#A9B8D0', fontSize: 11, fontWeight: '800', marginLeft: 5, marginTop: 2 },
  closeButton: { width: 34, height: 34, marginLeft: 'auto', alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: '#132D4C' },
  closeText: { color: '#DCE6F2', fontSize: 25, lineHeight: 28 },
  branchSwitcher: { minHeight: 48, marginTop: 8, marginHorizontal: 3, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', borderRadius: 9, backgroundColor: '#0D2643', borderWidth: 1, borderColor: '#183756' },
  branchDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#6775FF', marginRight: 10 },
  branchCopy: { flex: 1 },
  branchName: { color: '#F7FAFF', fontSize: 11, fontWeight: '800' },
  branchCaption: { color: '#8094AD', fontSize: 8, marginTop: 3 },
  chevron: { color: '#AAB9CA', fontSize: 14 },
  menu: { paddingTop: 10, paddingBottom: 7, gap: 1 },
  menuItem: { minHeight: 34, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, borderRadius: 7 },
  menuPressed: { opacity: 0.76 },
  active: { backgroundColor: '#4A45E6', shadowColor: '#4A45E6', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.28, shadowRadius: 9, elevation: 4 },
  iconBox: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center', borderRadius: 6, marginRight: 8 },
  iconBoxActive: { backgroundColor: 'rgba(255,255,255,0.12)' },
  icon: { color: '#B8C6D8', fontSize: 14, fontWeight: '800', textAlign: 'center' },
  label: { color: '#D7E0EB', fontSize: 10.5, fontWeight: '600', flex: 1 },
  activeText: { color: '#FFFFFF', fontWeight: '800' },
  helpCard: { minHeight: 54, flexDirection: 'row', alignItems: 'center', marginHorizontal: 2, marginBottom: 9, paddingHorizontal: 10, borderRadius: 9, backgroundColor: '#0D2847' },
  helpIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#6F85A0' },
  helpIconText: { color: '#DCE7F4', fontSize: 14, fontWeight: '900' },
  helpCopy: { flex: 1, marginLeft: 9 },
  helpTitle: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  helpCaption: { color: '#8DA0B7', fontSize: 8, marginTop: 3 },
  helpArrow: { color: '#8FA2B8', fontSize: 18 },
  profileCard: { minHeight: 58, flexDirection: 'row', alignItems: 'center', marginHorizontal: 2, paddingHorizontal: 10, borderRadius: 9, backgroundColor: '#102B4B' },
  profileAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#D8D7FF' },
  profileInitial: { color: '#4A45E6', fontSize: 10, fontWeight: '900' },
  profileCopy: { flex: 1, marginLeft: 9 },
  profileName: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  profileRole: { color: '#91A4BA', fontSize: 8, textTransform: 'capitalize', marginTop: 3 },
  logoutIcon: { color: '#A9B9CA', fontSize: 17, padding: 4 },
  drawerLayer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 20 },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(4, 16, 30, 0.58)' },
  main: { flex: 1, minWidth: 0, minHeight: 0 },
  pageScroll: { flex: 1, minHeight: 0 },
  topbar: { height: 66, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 24, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E6EAF2' },
  hamburgerButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 1, borderColor: '#E2E7EF' },
  hamburger: { color: '#173052', fontSize: 19 },
  branchSelect: { height: 38, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 7, borderWidth: 1, borderColor: '#DEE4ED' },
  branchSelectText: { color: '#14264A', fontSize: 10, fontWeight: '800' },
  globalSearch: { flex: 1, minWidth: 140, maxWidth: 300, height: 38, flexDirection: 'row', alignItems: 'center', borderRadius: 7, borderWidth: 1, borderColor: '#DEE4ED', paddingHorizontal: 12 },
  searchIcon: { color: '#71809A', fontSize: 18 },
  searchInput: { flex: 1, marginLeft: 8, color: '#14264A', fontSize: 11 },
  notification: { marginLeft: 'auto', color: '#14264A', fontSize: 21 },
  userBadge: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#EEEFFF', alignItems: 'center', justifyContent: 'center' },
  userInitial: { color: '#514CE6', fontWeight: '900' },
  userName: { color: '#14264A', fontSize: 10, fontWeight: '800' },
  userRole: { color: '#71809A', fontSize: 8, textTransform: 'capitalize', marginTop: 2 },
  topChevron: { color: '#6C788B', fontSize: 13 },
  mobileTitle: { flex: 1, color: '#102044', fontSize: 17, fontWeight: '900' },
  content: { flexGrow: 1, width: '100%', maxWidth: 1240, alignSelf: 'center', padding: 14, paddingBottom: 105 },
  desktopContent: { paddingHorizontal: 24, paddingTop: 22, paddingBottom: 50 },
  invoiceContent: { padding: 0, paddingBottom: 0 },
  bottom: { height: 68, position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E6EAF2', alignItems: 'center' },
  nav: { flex: 1, alignItems: 'center' },
  navIcon: { color: '#667085', fontSize: 18, fontWeight: '800' },
  navLabel: { color: '#667085', fontSize: 9, fontWeight: '700', marginTop: 4 },
  navActive: { color: '#3155D9' },
  add: { flex: 0, width: 48, height: 48, borderRadius: 24, backgroundColor: '#4E46E5', justifyContent: 'center', marginHorizontal: 12 },
  addText: { color: '#FFFFFF', fontSize: 26 },
});
