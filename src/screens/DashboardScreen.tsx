import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { BrandLogo } from '../components/BrandLogo';
import { colors } from '../theme';
import type { User } from '../types';

const modules = [
  ['▣', 'Dashboard'], ['₹', 'Sales & Billing'], ['⇄', 'Purchase Management'], ['□', 'Inventory & Stock'],
  ['♙', 'Customers & Suppliers'], ['₹', 'Expenses & Accounting'], ['▤', 'Reports & Insights'], ['⚙', 'User & Settings'],
];
const quick = [['＋', 'Sale'], ['⇄', 'Purchase'], ['♙', 'Customer'], ['₹', 'Expense']];

export function DashboardScreen({ user, onLogout }: { token: string; user: User; onLogout: () => void }) {
  const { width } = useWindowDimensions();
  const tablet = width >= 768;
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.shell}>
        {tablet && (
          <View style={styles.sidebar}>
            <BrandLogo compact />
            <View style={styles.menu}>{modules.map(([icon, label], index) => <Pressable key={label} style={[styles.menuItem, index === 0 && styles.menuActive]}><Text style={styles.menuIcon}>{icon}</Text><Text style={[styles.menuLabel, index === 0 && styles.menuLabelActive]}>{label}</Text></Pressable>)}</View>
            <Pressable onPress={onLogout} style={styles.logout}><Text style={styles.logoutText}>Log out</Text></Pressable>
          </View>
        )}
        <View style={styles.main}>
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.header}>
              <View><Text style={styles.hello}>Hello, {user.fullName.split(' ')[0]} 👋</Text><Text style={styles.branch}>{user.companyName} • {user.branchName}</Text></View>
              {!tablet && <Pressable onPress={onLogout}><Text style={styles.logoutText}>Logout</Text></Pressable>}
            </View>
            <Text style={styles.sectionTitle}>Dashboard</Text>
            <View style={styles.stats}>
              {[['Total Sales', '₹24,75,680', '+12.5%', colors.success], ['Total Purchase', '₹18,64,320', '+8.4%', colors.success], ['Total Expenses', '₹2,34,560', '+5.2%', colors.danger], ['Net Profit', '₹3,76,800', '+10.0%', colors.success]].map(([label, value, delta, tone]) => (
                <View key={label} style={[styles.statCard, tablet && styles.statTablet]}><Text style={styles.statLabel}>{label}</Text><Text style={styles.statValue}>{value}</Text><Text style={[styles.delta, { color: tone }]}>{delta} vs yesterday</Text></View>
              ))}
            </View>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            <View style={styles.quickRow}>{quick.map(([icon, label]) => <Pressable key={label} style={styles.quickCard}><Text style={styles.quickIcon}>{icon}</Text><Text style={styles.quickLabel}>{label}</Text></Pressable>)}</View>
            <Text style={styles.sectionTitle}>Business Overview</Text>
            <View style={[styles.overview, tablet && styles.overviewTablet]}>
              <View style={styles.chart}><Text style={styles.chartTitle}>Sales this week</Text><View style={styles.bars}>{[35, 54, 42, 78, 62, 90, 68].map((h, i) => <View key={i} style={[styles.bar, { height: h }]} />)}</View></View>
              <View style={styles.activity}><Text style={styles.chartTitle}>Recent activity</Text>{['Invoice INV-1005 created', 'Purchase PUR-1004 received', 'Low stock: USB Cable'].map((item, i) => <View key={item} style={styles.activityRow}><View style={[styles.dot, { backgroundColor: [colors.primary, colors.success, colors.warning][i] }]} /><Text style={styles.activityText}>{item}</Text></View>)}</View>
            </View>
          </ScrollView>
          {!tablet && <View style={styles.bottomNav}>{['⌂\nDashboard', '▤\nReports', '＋', '□\nStock', '☰\nMore'].map((item, index) => <Pressable key={item} style={[styles.navItem, index === 2 && styles.add]}><Text style={[styles.navText, index === 2 && styles.addText]}>{item}</Text></Pressable>)}</View>}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface }, shell: { flex: 1, flexDirection: 'row', backgroundColor: colors.canvas },
  sidebar: { width: 270, padding: 24, backgroundColor: '#fff', borderRightWidth: 1, borderRightColor: colors.line }, menu: { marginTop: 34, flex: 1, gap: 7 }, menuItem: { flexDirection: 'row', gap: 13, alignItems: 'center', padding: 14, borderRadius: 12 }, menuActive: { backgroundColor: colors.primarySoft }, menuIcon: { width: 20, color: colors.primary, fontSize: 18, fontWeight: '800' }, menuLabel: { color: colors.muted, fontWeight: '600' }, menuLabelActive: { color: colors.primaryDark, fontWeight: '800' }, logout: { padding: 14 }, logoutText: { color: colors.danger, fontWeight: '700' },
  main: { flex: 1 }, content: { padding: 20, paddingBottom: 100, maxWidth: 1250, width: '100%', alignSelf: 'center' }, header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }, hello: { color: colors.navy, fontSize: 22, fontWeight: '800' }, branch: { color: colors.muted, marginTop: 5 }, sectionTitle: { color: colors.navy, fontSize: 17, fontWeight: '800', marginBottom: 14, marginTop: 8 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 }, statCard: { width: '48%', minWidth: 150, flexGrow: 1, backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.line }, statTablet: { width: '22%' }, statLabel: { color: colors.muted, fontSize: 12, fontWeight: '600' }, statValue: { color: colors.navy, fontSize: 19, fontWeight: '900', marginVertical: 10 }, delta: { fontSize: 11, fontWeight: '700' },
  quickRow: { flexDirection: 'row', gap: 10, marginBottom: 27 }, quickCard: { flex: 1, alignItems: 'center', backgroundColor: '#fff', paddingVertical: 15, borderRadius: 14, borderWidth: 1, borderColor: colors.line }, quickIcon: { color: colors.primary, fontSize: 23, fontWeight: '800' }, quickLabel: { color: colors.navy, marginTop: 7, fontSize: 12, fontWeight: '700' },
  overview: { gap: 12 }, overviewTablet: { flexDirection: 'row' }, chart: { flex: 1.4, backgroundColor: '#fff', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: colors.line }, chartTitle: { color: colors.navy, fontWeight: '800', marginBottom: 20 }, bars: { height: 105, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', borderBottomWidth: 1, borderBottomColor: colors.line }, bar: { width: '8%', maxWidth: 28, backgroundColor: colors.primary, borderTopLeftRadius: 5, borderTopRightRadius: 5 }, activity: { flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: colors.line }, activityRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line }, dot: { width: 8, height: 8, borderRadius: 4, marginRight: 10 }, activityText: { color: colors.muted, fontSize: 13 },
  bottomNav: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 75, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.line, paddingHorizontal: 8 }, navItem: { flex: 1, alignItems: 'center' }, navText: { textAlign: 'center', color: colors.muted, fontSize: 10, lineHeight: 17, fontWeight: '700' }, add: { width: 50, height: 50, flex: 0, borderRadius: 25, backgroundColor: colors.primary, justifyContent: 'center', marginHorizontal: 12 }, addText: { color: '#fff', fontSize: 28 },
});
