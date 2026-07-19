import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Pressable, Text, View } from '../components/ThemedPrimitives';
import { createItemCategory, createMeasureUnit, createTaxGroup, deleteItemCategory, deleteMeasureUnit, deleteTaxGroup, listItemCategories, listMeasureUnits, listTaxGroups, updateItemCategory, updateMeasureUnit, updateTaxGroup } from '../api';
import { EntityManager } from '../components/EntityManager';
import type { FormField, FormValue } from '../components/EntityManager';
import { colors } from '../theme';
import type { ItemCategory, MeasureUnit, TaxGroup, User } from '../types';
import { darkPalette, useAppTheme } from '../ThemeContext';

type MasterTab = 'TAXES' | 'UNITS' | 'CATEGORIES';
const text = (value: FormValue) => String(value ?? '').trim();
const number = (value: FormValue) => Number(value) || 0;

const taxFields: FormField[] = [
  { key: 'name', label: 'Tax name', placeholder: 'GST 18%', required: true },
  { key: 'ratePercent', label: 'Tax rate %', placeholder: '18', required: true, keyboardType: 'decimal-pad' },
  { key: 'components', label: 'Components', placeholder: 'CGST 9% + SGST 9%' },
  { key: 'active', label: 'Status', options: [{ label: 'Active', value: true }, { label: 'Inactive', value: false }] },
  { key: 'sortIndex', label: 'Sort order', placeholder: '0', keyboardType: 'number-pad' },
];
const unitFields: FormField[] = [
  { key: 'name', label: 'Unit name', placeholder: 'Pieces', required: true },
  { key: 'code', label: 'Unit code', placeholder: 'PCS', required: true },
  { key: 'decimalAllowed', label: 'Decimal quantity', options: [{ label: 'Allowed', value: true }, { label: 'Whole numbers only', value: false }] },
  { key: 'sortIndex', label: 'Sort order', placeholder: '0', keyboardType: 'number-pad' },
];
const categoryFields: FormField[] = [
  { key: 'name', label: 'Category name', placeholder: 'Electronics', required: true },
  { key: 'code', label: 'Category code', placeholder: 'ELEC', required: true },
  { key: 'description', label: 'Description', placeholder: 'Products included in this category', multiline: true },
  { key: 'sortIndex', label: 'Sort order', placeholder: '0', keyboardType: 'number-pad' },
];

export function Masters({ token, user }: { token: string; user: User }) {
  const { isDark } = useAppTheme();
  const [tab, setTab] = useState<MasterTab>('TAXES');
  const canManage = user.permissions.includes('CAN_MANAGE_COMPANY_SETTINGS');
  return <View style={[styles.page, isDark && { backgroundColor: darkPalette.canvas }]}>
    <View style={styles.heading}><Text style={[styles.title, isDark && { color: darkPalette.text }]}>Taxes, Units & Categories</Text><Text style={[styles.subtitle, isDark && { color: darkPalette.muted }]}>Invoice tax rules and inventory catalog masters</Text></View>
    <View style={[styles.tabs, isDark && { backgroundColor: darkPalette.surfaceRaised }]}>{(['TAXES', 'UNITS', 'CATEGORIES'] as MasterTab[]).map((value) => <Pressable key={value} onPress={() => setTab(value)} style={[styles.tab, tab === value && styles.tabActive, isDark && tab === value && { backgroundColor: darkPalette.surface }]}><Text style={[styles.tabText, tab === value && styles.tabTextActive]}>{value === 'TAXES' ? 'Taxes' : value === 'UNITS' ? 'Units' : 'Categories'}</Text></Pressable>)}</View>
    {!canManage && <View style={styles.notice}><Text style={styles.noticeText}>Aap records dekh sakte hain. Add, edit aur delete ke liye company settings permission required hai.</Text></View>}
    {tab === 'TAXES' && <EntityManager<TaxGroup>
      title="Taxes" singular="Tax" token={token} canManage={canManage} fields={taxFields}
      emptyForm={{ name: '', ratePercent: '', components: '', active: true, sortIndex: '0' }}
      load={listTaxGroups}
      create={(auth, form) => createTaxGroup(auth, { name: text(form.name), ratePercent: number(form.ratePercent), components: text(form.components) || null, active: form.active !== false, sortIndex: number(form.sortIndex) })}
      update={(auth, id, form) => updateTaxGroup(auth, id, { name: text(form.name), ratePercent: number(form.ratePercent), components: text(form.components) || null, active: form.active !== false, sortIndex: number(form.sortIndex) })}
      remove={deleteTaxGroup} toForm={(row) => ({ ...row })} titleFor={(row) => row.name}
      subtitleFor={(row) => `${row.ratePercent}% · ${row.components || 'No components'}`}
      metaFor={(row) => `Sort order: ${row.sortIndex}`} statusFor={(row) => row.active ? 'Active' : 'Inactive'}
      searchText={(row) => `${row.name} ${row.ratePercent} ${row.components ?? ''}`}
    />}
    {tab === 'UNITS' && <EntityManager<MeasureUnit>
      title="Units" singular="Unit" token={token} canManage={canManage} fields={unitFields}
      emptyForm={{ name: '', code: '', decimalAllowed: false, sortIndex: '0' }} load={listMeasureUnits}
      create={(auth, form) => createMeasureUnit(auth, { name: text(form.name), code: text(form.code).toUpperCase(), decimalAllowed: form.decimalAllowed === true, sortIndex: number(form.sortIndex) })}
      update={(auth, id, form) => updateMeasureUnit(auth, id, { name: text(form.name), code: text(form.code).toUpperCase(), decimalAllowed: form.decimalAllowed === true, sortIndex: number(form.sortIndex) })}
      remove={deleteMeasureUnit} toForm={(row) => ({ ...row })} titleFor={(row) => row.name}
      subtitleFor={(row) => row.code} metaFor={(row) => `${row.decimalAllowed ? 'Decimal quantity allowed' : 'Whole quantity only'} · Sort ${row.sortIndex}`}
      searchText={(row) => `${row.name} ${row.code}`}
    />}
    {tab === 'CATEGORIES' && <EntityManager<ItemCategory>
      title="Categories" singular="Category" token={token} canManage={canManage} fields={categoryFields}
      emptyForm={{ name: '', code: '', description: '', sortIndex: '0' }} load={listItemCategories}
      create={(auth, form) => createItemCategory(auth, { name: text(form.name), code: text(form.code).toUpperCase(), description: text(form.description) || null, parentId: null, sortIndex: number(form.sortIndex) })}
      update={(auth, id, form) => updateItemCategory(auth, id, { name: text(form.name), code: text(form.code).toUpperCase(), description: text(form.description) || null, sortIndex: number(form.sortIndex) })}
      remove={deleteItemCategory} toForm={(row) => ({ ...row })} titleFor={(row) => row.name}
      subtitleFor={(row) => `${row.code}${row.parentName ? ` · ${row.parentName}` : ''}`}
      metaFor={(row) => row.description || `Sort order: ${row.sortIndex}`} searchText={(row) => `${row.name} ${row.code} ${row.description ?? ''} ${row.parentName ?? ''}`}
    />}
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1 }, heading: { marginBottom: 14 }, title: { color: colors.navy, fontSize: 24, fontWeight: '900' }, subtitle: { color: colors.muted, fontSize: 11, marginTop: 4 }, tabs: { flexDirection: 'row', padding: 4, gap: 4, marginBottom: 15, alignSelf: 'flex-start', backgroundColor: '#EAECF0', borderRadius: 10 }, tab: { minWidth: 88, minHeight: 38, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', borderRadius: 7 }, tabActive: { backgroundColor: '#fff' }, tabText: { color: colors.muted, fontSize: 10, fontWeight: '800' }, tabTextActive: { color: colors.primary }, notice: { padding: 11, marginBottom: 12, backgroundColor: '#FFF7E8', borderRadius: 8 }, noticeText: { color: '#8A4B08', fontSize: 9, lineHeight: 14 },
});
