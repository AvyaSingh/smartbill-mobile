import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Pressable, ScrollView, Text, View } from '../components/ThemedPrimitives';
import { createInventoryItem, createInventoryStock, createInventoryVariant, deleteInventoryItem, deleteInventoryStock, deleteInventoryVariant, listInventoryItems, listInventoryStock, listInventoryVariants, listItemCategories, listMeasureUnits, updateInventoryItem, updateInventoryStock, updateInventoryVariant } from '../api';
import { EntityManager } from '../components/EntityManager';
import type { FormField, FormValue } from '../components/EntityManager';
import type { InventoryItem, InventoryStock, InventoryVariant, ItemCategory, MeasureUnit, User } from '../types';
import { colors } from '../theme';

type Tab = 'ITEMS' | 'VARIANTS' | 'STOCK';
const nil = (value: FormValue) => String(value ?? '').trim() || null;
const num = (value: FormValue) => Math.max(0, Number(value) || 0);

export function Inventory({ token, user }: { token: string; user: User }) {
  const [tab, setTab] = useState<Tab>('ITEMS');
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [variants, setVariants] = useState<InventoryVariant[]>([]);
  const [units, setUnits] = useState<MeasureUnit[]>([]);
  const [categories, setCategories] = useState<ItemCategory[]>([]);

  const loadItems = useCallback(async (auth: string) => { const rows = await listInventoryItems(auth); setItems(rows); return rows; }, []);
  const loadVariants = useCallback(async (auth: string) => { const rows = await listInventoryVariants(auth); setVariants(rows); return rows; }, []);
  const loadStock = useCallback((auth: string) => listInventoryStock(auth, user.branchId), [user.branchId]);

  useEffect(() => { void Promise.all([listInventoryItems(token), listInventoryVariants(token), listMeasureUnits(token), listItemCategories(token)]).then(([itemRows, variantRows, unitRows, categoryRows]) => { setItems(itemRows); setVariants(variantRows); setUnits(unitRows); setCategories(categoryRows); }).catch(() => undefined); }, [token]);

  const itemFields = useMemo<FormField[]>(() => [
    { key: 'name', label: 'Item name', required: true }, { key: 'sku', label: 'SKU', required: true }, { key: 'itemCode', label: 'Item code' }, { key: 'barcode', label: 'Barcode' },
    { key: 'unitId', label: 'Unit', required: true, options: units.map((unit) => ({ label: `${unit.name} (${unit.code})`, value: unit.id })) },
    { key: 'categoryId', label: 'Category', options: [{ label: 'No category', value: '' }, ...categories.map((category) => ({ label: category.name, value: category.id }))] },
    { key: 'costPrice', label: 'Cost price', keyboardType: 'decimal-pad' }, { key: 'sellingPrice', label: 'Selling price', keyboardType: 'decimal-pad' },
    { key: 'reorderLevel', label: 'Reorder level', keyboardType: 'number-pad' }, { key: 'taxPercent', label: 'Tax %', keyboardType: 'decimal-pad' },
    { key: 'taxMode', label: 'Tax mode', options: [{ label: 'Exclusive', value: 'EXCLUSIVE' }, { label: 'Inclusive', value: 'INCLUSIVE' }] },
    { key: 'lowStockAlertEnabled', label: 'Low-stock alert', options: [{ label: 'Enabled', value: true }, { label: 'Disabled', value: false }] },
    { key: 'expiryTracked', label: 'Expiry tracking', options: [{ label: 'Enabled', value: true }, { label: 'Disabled', value: false }] },
  ], [categories, units]);
  const itemEmpty = useMemo<Record<string, FormValue>>(() => ({ name: '', sku: '', itemCode: '', barcode: '', unitId: units[0]?.id ?? '', categoryId: '', costPrice: '', sellingPrice: '', reorderLevel: '0', taxPercent: '0', taxMode: 'EXCLUSIVE', lowStockAlertEnabled: true, expiryTracked: false }), [units]);
  const itemBody = (form: Record<string, FormValue>) => ({ name: String(form.name ?? '').trim(), sku: String(form.sku ?? '').trim(), itemCode: nil(form.itemCode), unitId: Number(form.unitId), categoryId: form.categoryId === '' ? null : Number(form.categoryId), reorderLevel: num(form.reorderLevel), barcode: nil(form.barcode), taxPercent: num(form.taxPercent), taxMode: (form.taxMode || 'EXCLUSIVE') as 'INCLUSIVE' | 'EXCLUSIVE', lowStockAlertEnabled: form.lowStockAlertEnabled !== false, expiryTracked: form.expiryTracked === true, costPrice: String(form.costPrice ?? '').trim() ? num(form.costPrice) : null, sellingPrice: String(form.sellingPrice ?? '').trim() ? num(form.sellingPrice) : null });

  const variantFields = useMemo<FormField[]>(() => [
    { key: 'inventoryItemId', label: 'Item', required: true, options: items.map((item) => ({ label: `${item.name} · ${item.sku}`, value: item.id })) },
    { key: 'name', label: 'Variant name', required: true }, { key: 'sku', label: 'Variant SKU', required: true }, { key: 'barcode', label: 'Barcode' }, { key: 'price', label: 'Price', required: true, keyboardType: 'decimal-pad' },
  ], [items]);
  const variantEmpty = useMemo<Record<string, FormValue>>(() => ({ inventoryItemId: items[0]?.id ?? '', name: '', sku: '', barcode: '', price: '0' }), [items]);
  const variantBody = (form: Record<string, FormValue>) => ({ inventoryItemId: Number(form.inventoryItemId), name: String(form.name ?? '').trim(), sku: String(form.sku ?? '').trim(), barcode: nil(form.barcode), price: num(form.price) });

  const stockFields = useMemo<FormField[]>(() => [
    { key: 'inventoryItemId', label: 'Item', required: true, options: items.map((item) => ({ label: item.name, value: item.id })) },
    { key: 'variantId', label: 'Variant', options: [{ label: 'Base item', value: '' }, ...variants.map((variant) => ({ label: `${variant.name} · ${variant.sku}`, value: variant.id }))] },
    { key: 'location', label: 'Location' }, { key: 'onHand', label: 'On hand', required: true, keyboardType: 'number-pad' }, { key: 'reserved', label: 'Reserved', keyboardType: 'number-pad' }, { key: 'reorderLevel', label: 'Reorder level', keyboardType: 'number-pad' },
  ], [items, variants]);
  const stockEmpty = useMemo<Record<string, FormValue>>(() => ({ inventoryItemId: items[0]?.id ?? '', variantId: '', location: '', onHand: '0', reserved: '0', reorderLevel: '0' }), [items]);
  const stockBody = (form: Record<string, FormValue>) => ({ branchId: user.branchId, inventoryItemId: Number(form.inventoryItemId), variantId: form.variantId === '' ? null : Number(form.variantId), location: nil(form.location), onHand: num(form.onHand), reserved: num(form.reserved), reorderLevel: num(form.reorderLevel) });
  const itemName = (id: number) => items.find((item) => item.id === id)?.name ?? `Item #${id}`;
  const variantName = (id: number | null) => id ? variants.find((variant) => variant.id === id)?.name ?? `Variant #${id}` : 'Base item';

  const canItems = user.permissions.includes('CAN_MANAGE_INVENTORY');
  const canVariants = canItems || user.permissions.includes('CAN_MANAGE_VARIANT');
  const canStock = canItems || user.permissions.includes('CAN_MANAGE_STOCK');

  return <View><View style={styles.heading}><View><Text style={styles.title}>Inventory & Stock</Text><Text style={styles.subtitle}>{user.branchName} · live server data</Text></View></View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>{(['ITEMS', 'VARIANTS', 'STOCK'] as const).map((value) => <Pressable key={value} onPress={() => setTab(value)} style={[styles.tab, tab === value && styles.tabActive]}><Text style={[styles.tabText, tab === value && styles.tabTextActive]}>{value}</Text></Pressable>)}</ScrollView>
    {tab === 'ITEMS' && <EntityManager<InventoryItem> key="items" title="Inventory Items" singular="Item" token={token} canManage={canItems} fields={itemFields} emptyForm={itemEmpty} load={loadItems} create={(auth, form) => createInventoryItem(auth, itemBody(form))} update={(auth, id, form) => updateInventoryItem(auth, id, itemBody(form))} remove={deleteInventoryItem} toForm={(row) => ({ ...row, categoryId: row.categoryId ?? '', costPrice: row.costPrice ?? '', sellingPrice: row.sellingPrice ?? '' })} titleFor={(row) => row.name} subtitleFor={(row) => `${row.sku} · ${row.categoryName ?? 'Uncategorized'}`} metaFor={(row) => `${row.unitCode} · Cost ${row.costPrice ?? 0} · Sale ${row.sellingPrice ?? 0} · Reorder ${row.reorderLevel}`} searchText={(row) => `${row.name} ${row.sku} ${row.itemCode ?? ''} ${row.barcode ?? ''} ${row.categoryName ?? ''}`} />}
    {tab === 'VARIANTS' && <EntityManager<InventoryVariant> key="variants" title="Variants" singular="Variant" token={token} canManage={canVariants} fields={variantFields} emptyForm={variantEmpty} load={loadVariants} create={(auth, form) => createInventoryVariant(auth, variantBody(form))} update={(auth, id, form) => updateInventoryVariant(auth, id, variantBody(form))} remove={deleteInventoryVariant} toForm={(row) => ({ ...row, barcode: row.barcode ?? '' })} titleFor={(row) => row.name} subtitleFor={(row) => `${itemName(row.inventoryItemId)} · ${row.sku}`} metaFor={(row) => `Price ₹${row.price.toFixed(2)}${row.barcode ? ` · ${row.barcode}` : ''}`} searchText={(row) => `${row.name} ${row.sku} ${row.barcode ?? ''} ${itemName(row.inventoryItemId)}`} />}
    {tab === 'STOCK' && <EntityManager<InventoryStock> key="stock" title="Branch Stock" singular="Stock" token={token} canManage={canStock} fields={stockFields} emptyForm={stockEmpty} load={loadStock} create={(auth, form) => createInventoryStock(auth, stockBody(form))} update={(auth, id, form) => updateInventoryStock(auth, id, stockBody(form))} remove={deleteInventoryStock} toForm={(row) => ({ ...row, variantId: row.variantId ?? '', location: row.location ?? '', reorderLevel: row.reorderLevel ?? 0 })} titleFor={(row) => itemName(row.inventoryItemId)} subtitleFor={(row) => `${variantName(row.variantId)} · ${row.location ?? 'No location'}`} metaFor={(row) => `On hand ${row.onHand} · Reserved ${row.reserved} · Available ${row.availableQuantity ?? Math.max(0, row.onHand - row.reserved)}`} statusFor={(row) => (row.availableQuantity ?? row.onHand - row.reserved) <= (row.reorderLevel ?? 0) ? 'Low stock' : 'In stock'} searchText={(row) => `${itemName(row.inventoryItemId)} ${variantName(row.variantId)} ${row.location ?? ''}`} />}
  </View>;
}

const styles = StyleSheet.create({ heading: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 13 }, title: { color: colors.navy, fontSize: 24, fontWeight: '900' }, subtitle: { color: colors.muted, fontSize: 11, marginTop: 4 }, tabs: { gap: 7, marginBottom: 16 }, tab: { minWidth: 100, paddingHorizontal: 16, paddingVertical: 11, alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 9 }, tabActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary }, tabText: { color: colors.muted, fontSize: 10, fontWeight: '800' }, tabTextActive: { color: colors.primary } });
