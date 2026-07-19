import { StyleSheet } from 'react-native';
import { Pressable, Text, TextInput, View } from '../components/ThemedPrimitives';
import { colors } from '../theme';
import { darkPalette, useAppTheme } from '../ThemeContext';

export type ScreenRoute = 'dashboard' | 'billing' | 'invoice' | 'purchases' | 'inventory' | 'customers' | 'suppliers' | 'staff' | 'expenses' | 'reports' | 'masters' | 'settings' | 'more';
export type Navigate = (route: ScreenRoute) => void;

export function ScreenHeader({ title, subtitle, onBack }: { title: string; subtitle?: string; onBack?: () => void }) {
  const { isDark } = useAppTheme();
  return <View style={ui.header}><View style={ui.headerLeft}>{onBack && <Pressable onPress={onBack} style={[ui.back, isDark && { backgroundColor: darkPalette.surface }]}><Text style={[ui.backText, isDark && { color: darkPalette.text }]}>‹</Text></Pressable>}<View><Text style={[ui.title, isDark && { color: darkPalette.text }]}>{title}</Text>{subtitle && <Text style={[ui.subtitle, isDark && { color: darkPalette.muted }]}>{subtitle}</Text>}</View></View><View style={[ui.bell, isDark && { backgroundColor: darkPalette.surface, borderColor: darkPalette.line }]}><Text style={isDark && { color: darkPalette.text }}>♧</Text></View></View>;
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <View style={ui.search}><Text style={ui.searchIcon}>⌕</Text><TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#98A2B3" style={ui.searchInput} /></View>;
}

export function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={({ pressed }) => [ui.button, pressed && { opacity: .75 }]}><Text style={ui.buttonText}>＋ {label}</Text></Pressable>;
}

export function Status({ label }: { label: string }) {
  const tone = ['Paid', 'Received', 'In Stock'].includes(label) ? ui.green : ['Due', 'Overdue', 'Out of Stock'].includes(label) ? ui.red : ui.orange;
  return <Text style={[ui.badge, tone]}>{label}</Text>;
}

export function DataList({ rows }: { rows: string[][] }) {
  return <View style={ui.card}>{rows.map((row, index) => <View key={`${row[0]}-${index}`} style={ui.row}><View style={ui.avatar}><Text style={ui.avatarText}>{row[0][0]}</Text></View><View style={ui.grow}><Text style={ui.rowTitle}>{row[0]}</Text><Text style={ui.rowSubtitle}>{row[1]}</Text></View><View style={ui.right}><Text style={ui.amount}>{row[2]}</Text><Status label={row[3]} /></View></View>)}</View>;
}

export const ui = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }, headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 }, title: { color: colors.navy, fontSize: 24, fontWeight: '900' }, subtitle: { color: colors.muted, fontSize: 12, marginTop: 4 }, bell: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line }, back: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }, backText: { color: colors.navy, fontSize: 28, marginTop: -3 },
  search: { height: 48, borderRadius: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center' }, searchIcon: { color: colors.muted, fontSize: 20 }, searchInput: { flex: 1, marginLeft: 8, color: colors.navy }, tabs: { flexDirection: 'row', gap: 22, marginVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.line }, tab: { color: colors.muted, fontSize: 12, fontWeight: '700', paddingBottom: 10 }, tabActive: { color: colors.primary, borderBottomWidth: 2, borderBottomColor: colors.primary },
  card: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' }, row: { minHeight: 70, padding: 13, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.line }, avatar: { width: 38, height: 38, borderRadius: 9, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginRight: 11 }, avatarText: { color: colors.primary, fontWeight: '900' }, grow: { flex: 1 }, rowTitle: { color: colors.navy, fontWeight: '800', fontSize: 13 }, rowSubtitle: { color: colors.muted, fontSize: 10, marginTop: 5 }, right: { alignItems: 'flex-end', gap: 5 }, amount: { color: colors.navy, fontWeight: '900', fontSize: 12 }, badge: { overflow: 'hidden', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 4, fontSize: 10, fontWeight: '800' }, green: { color: '#087A45', backgroundColor: '#E7F8EF' }, red: { color: '#C43238', backgroundColor: '#FFE9EA' }, orange: { color: '#B66200', backgroundColor: '#FFF1DC' },
  button: { minHeight: 50, minWidth: 180, alignSelf: 'flex-end', marginTop: 18, borderRadius: 8, backgroundColor: colors.primary, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' }, buttonText: { color: '#fff', fontWeight: '900' }, section: { color: colors.navy, fontSize: 16, fontWeight: '900', marginTop: 20, marginBottom: 12 }, panel: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 16 }, statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, stat: { flexGrow: 1, flexBasis: 155, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 10, padding: 15 }, statLabel: { color: colors.muted, fontSize: 11, fontWeight: '700' }, statValue: { color: colors.navy, fontSize: 19, fontWeight: '900', marginTop: 9 },
});
