import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export function BrandLogo({ compact = false, inverse = false }: { compact?: boolean; inverse?: boolean }) {
  return (
    <View style={styles.row}>
      <View style={[styles.mark, compact && styles.markCompact]}><Text style={styles.s}>S</Text></View>
      <View>
        <Text style={[styles.name, compact && styles.nameCompact, inverse && styles.nameInverse]}>SmartBill</Text>
        {!compact && <Text style={[styles.erp, inverse && styles.erpInverse]}>ERP</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mark: { width: 58, height: 58, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '8deg' }] },
  markCompact: { width: 38, height: 38, borderRadius: 11 },
  s: { color: '#fff', fontSize: 28, fontWeight: '900', transform: [{ rotate: '-8deg' }] },
  name: { fontSize: 27, fontWeight: '800', color: colors.navy },
  nameCompact: { fontSize: 20 },
  nameInverse: { color: '#FFFFFF' },
  erp: { color: colors.primary, fontSize: 14, fontWeight: '700', letterSpacing: 4 },
  erpInverse: { color: '#AAB9FF' },
});
