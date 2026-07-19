import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import type { TextInputProps } from 'react-native';
import { Pressable, ScrollView, Text, TextInput, View } from './ThemedPrimitives';
import { ApiError } from '../api';
import { colors } from '../theme';
import { darkPalette, useAppTheme } from '../ThemeContext';

export type FormValue = string | number | boolean | null | undefined;

export type FormField = {
  key: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  multiline?: boolean;
  keyboardType?: TextInputProps['keyboardType'];
  options?: Array<{ label: string; value: string | number | boolean }>;
};

type EntityManagerProps<T extends { id: number }> = {
  title: string;
  singular: string;
  token: string;
  canManage?: boolean;
  fields: FormField[];
  emptyForm: Record<string, FormValue>;
  load: (token: string) => Promise<T[]>;
  create: (token: string, form: Record<string, FormValue>) => Promise<T>;
  update: (token: string, id: number, form: Record<string, FormValue>) => Promise<T>;
  remove: (token: string, id: number) => Promise<void>;
  toForm: (row: T) => Record<string, FormValue>;
  titleFor: (row: T) => string;
  subtitleFor: (row: T) => string;
  metaFor: (row: T) => string;
  statusFor?: (row: T) => string;
  searchText: (row: T) => string;
  onView?: (row: T) => void;
};

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Request complete nahi ho saka. Dobara try karein.';
}

export function EntityManager<T extends { id: number }>(props: EntityManagerProps<T>) {
  const { isDark } = useAppTheme();
  const { width } = useWindowDimensions();
  const tablet = width >= 768;
  const [rows, setRows] = useState<T[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<T | null>(null);
  const [form, setForm] = useState<Record<string, FormValue>>(props.emptyForm);
  const [modalOpen, setModalOpen] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await props.load(props.token));
    } catch (nextError) {
      setError(messageOf(nextError));
    } finally {
      setLoading(false);
    }
  }, [props.load, props.token]);

  useEffect(() => { void refresh(); }, [refresh]);

  const visibleRows = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return normalized
      ? rows.filter((row) => props.searchText(row).toLowerCase().includes(normalized))
      : rows;
  }, [props.searchText, query, rows]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...props.emptyForm });
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (row: T) => {
    setEditing(row);
    setForm(props.toForm(row));
    setError(null);
    setModalOpen(true);
  };

  const save = async () => {
    const missing = props.fields.find((field) => field.required && !String(form[field.key] ?? '').trim());
    if (missing) {
      setError(`${missing.label} required hai.`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const saved = editing
        ? await props.update(props.token, editing.id, form)
        : await props.create(props.token, form);
      setRows((current) => editing
        ? current.map((row) => row.id === saved.id ? saved : row)
        : [saved, ...current]);
      setModalOpen(false);
    } catch (nextError) {
      setError(messageOf(nextError));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (row: T) => {
    Alert.alert(
      `${props.singular} delete karein?`,
      `${props.titleFor(row)} permanently remove ho jayega.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive', onPress: () => void (async () => {
            try {
              await props.remove(props.token, row.id);
              setRows((current) => current.filter((item) => item.id !== row.id));
            } catch (nextError) {
              setError(messageOf(nextError));
            }
          })(),
        },
      ],
    );
  };

  return <View style={[styles.page, isDark && styles.darkPage]}>
    <View style={styles.heading}>
      <View style={styles.headingMain}>
        <Text style={[styles.title, isDark && styles.darkTitle]}>{props.title}</Text>
        <Text style={[styles.subtitle, isDark && styles.darkMuted]}>{rows.length} records · server se live data</Text>
      </View>
      <Pressable onPress={() => void refresh()} style={[styles.secondaryButton, isDark && styles.darkSurface]}><Text style={[styles.secondaryText, isDark && styles.darkTitle]}>↻ Refresh</Text></Pressable>
      {props.canManage !== false && <Pressable onPress={openCreate} style={styles.primaryButton}><Text style={styles.primaryText}>＋ Add {props.singular}</Text></Pressable>}
    </View>
    <View style={[styles.search, isDark && styles.darkInput]}>
      <Text style={styles.searchIcon}>⌕</Text>
      <TextInput value={query} onChangeText={setQuery} placeholder={`Search ${props.title.toLowerCase()}...`} placeholderTextColor={isDark ? darkPalette.muted : '#8995A8'} style={[styles.searchInput, isDark && styles.darkTitle]} />
    </View>
    {error && !modalOpen && <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View>}
    {loading ? <View style={styles.state}><ActivityIndicator color={colors.primary} /><Text style={styles.stateText}>Loading...</Text></View>
      : visibleRows.length === 0 ? <View style={[styles.state, isDark && styles.darkSurface]}><Text style={styles.emptyIcon}>◎</Text><Text style={[styles.emptyTitle, isDark && styles.darkTitle]}>Koi record nahi mila</Text><Text style={[styles.stateText, isDark && styles.darkMuted]}>Search badlein ya naya {props.singular.toLowerCase()} add karein.</Text></View>
      : <View style={[styles.grid, tablet && styles.tabletGrid]}>{visibleRows.map((row) => {
        const status = props.statusFor?.(row);
        return <View key={row.id} style={[styles.card, tablet && styles.tabletCard, isDark && styles.darkSurface]}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{props.titleFor(row).trim().slice(0, 2).toUpperCase()}</Text></View>
          <Pressable disabled={!props.onView} onPress={() => props.onView?.(row)} style={({ pressed }) => [styles.cardMain, pressed && props.onView && styles.cardMainPressed]}>
            <View style={styles.cardTitleLine}><Text numberOfLines={1} style={[styles.cardTitle, isDark && styles.darkTitle]}>{props.titleFor(row)}</Text>{status && <Text style={[styles.badge, status === 'Inactive' && styles.badgeInactive]}>{status}</Text>}</View>
            <Text numberOfLines={1} style={[styles.cardSubtitle, isDark && styles.darkMuted]}>{props.subtitleFor(row) || '—'}</Text>
            <Text numberOfLines={2} style={[styles.cardMeta, isDark && styles.darkMeta]}>{props.metaFor(row) || '—'}</Text>
          </Pressable>
          {(props.onView || props.canManage !== false) && <View style={styles.actions}>
            {props.onView && <Pressable onPress={() => props.onView?.(row)} style={styles.iconButton}><Text style={styles.viewText}>›</Text></Pressable>}
            {props.canManage !== false && <>
            <Pressable onPress={() => openEdit(row)} style={styles.iconButton}><Text style={styles.editText}>✎</Text></Pressable>
            <Pressable onPress={() => confirmDelete(row)} style={styles.iconButton}><Text style={styles.deleteText}>×</Text></Pressable>
            </>}
          </View>}
        </View>;
      })}</View>}

    <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
      <View style={styles.backdrop}>
        <View style={[styles.modal, tablet && styles.tabletModal, isDark && styles.darkModal]}>
          <View style={[styles.modalHeader, isDark && styles.darkSurface]}><View><Text style={[styles.modalTitle, isDark && styles.darkTitle]}>{editing ? 'Edit' : 'Add'} {props.singular}</Text><Text style={[styles.modalSubtitle, isDark && styles.darkMuted]}>Web app wali API mein save hoga</Text></View><Pressable onPress={() => setModalOpen(false)}><Text style={styles.close}>×</Text></Pressable></View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>
            {props.fields.map((field) => <View key={field.key} style={styles.field}>
              <Text style={[styles.label, isDark && styles.darkTitle]}>{field.label}{field.required ? ' *' : ''}</Text>
              {field.options ? <View style={styles.options}>{field.options.map((option) => {
                const selected = form[field.key] === option.value;
                return <Pressable key={String(option.value)} onPress={() => setForm((current) => ({ ...current, [field.key]: option.value }))} style={[styles.option, selected && styles.optionSelected]}><Text style={[styles.optionText, selected && styles.optionTextSelected]}>{option.label}</Text></Pressable>;
              })}</View> : <TextInput
                value={String(form[field.key] ?? '')}
                onChangeText={(value) => setForm((current) => ({ ...current, [field.key]: value }))}
                placeholder={field.placeholder}
                keyboardType={field.keyboardType}
                multiline={field.multiline}
                placeholderTextColor={isDark ? darkPalette.muted : '#98A2B3'}
                style={[styles.input, field.multiline && styles.multiline, isDark && styles.darkInput]}
              />}
            </View>)}
            {error && <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View>}
          </ScrollView>
          <View style={[styles.modalFooter, isDark && styles.darkSurface]}><Pressable disabled={saving} onPress={() => setModalOpen(false)} style={styles.cancelButton}><Text style={[styles.cancelText, isDark && styles.darkTitle]}>Cancel</Text></Pressable><Pressable disabled={saving} onPress={() => void save()} style={[styles.saveButton, saving && styles.disabled]}>{saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Save {props.singular}</Text>}</Pressable></View>
        </View>
      </View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, minHeight: 500 },
  darkPage: { backgroundColor: darkPalette.canvas }, darkSurface: { backgroundColor: darkPalette.surface, borderColor: darkPalette.line }, darkModal: { backgroundColor: darkPalette.canvas }, darkInput: { color: darkPalette.text, backgroundColor: darkPalette.input, borderColor: darkPalette.line }, darkTitle: { color: darkPalette.text }, darkMuted: { color: darkPalette.muted }, darkMeta: { color: '#B8C7D9' },
  heading: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 9, marginBottom: 14 },
  headingMain: { flex: 1, minWidth: 180 },
  title: { color: colors.navy, fontSize: 24, fontWeight: '900' },
  subtitle: { color: colors.muted, fontSize: 11, marginTop: 4 },
  primaryButton: { minHeight: 40, paddingHorizontal: 13, borderRadius: 8, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#fff', fontSize: 11, fontWeight: '900' },
  secondaryButton: { minHeight: 40, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.line, borderRadius: 8, backgroundColor: '#fff', justifyContent: 'center' },
  secondaryText: { color: colors.navy, fontSize: 11, fontWeight: '800' },
  search: { height: 48, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  searchIcon: { color: colors.muted, fontSize: 20 },
  searchInput: { flex: 1, marginLeft: 8, color: colors.navy },
  grid: { gap: 10 }, tabletGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  card: { minHeight: 94, padding: 13, flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#fff', borderRadius: 11, borderWidth: 1, borderColor: colors.line },
  tabletCard: { flexBasis: '48%', flexGrow: 1 },
  avatar: { width: 42, height: 42, borderRadius: 10, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.primary, fontSize: 13, fontWeight: '900' },
  cardMain: { flex: 1, minWidth: 0 }, cardMainPressed: { opacity: .65 }, cardTitleLine: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  cardTitle: { flexShrink: 1, color: colors.navy, fontSize: 13, fontWeight: '900' },
  cardSubtitle: { color: colors.muted, fontSize: 10, marginTop: 5 }, cardMeta: { color: '#334A6B', fontSize: 10, marginTop: 7, lineHeight: 15 },
  badge: { color: '#087A45', backgroundColor: '#E7F8EF', fontSize: 8, fontWeight: '800', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 5, overflow: 'hidden' },
  badgeInactive: { color: '#667085', backgroundColor: '#EAECF0' }, actions: { gap: 6 },
  iconButton: { width: 30, height: 30, borderRadius: 7, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  viewText: { color: colors.primary, fontSize: 22, fontWeight: '900', lineHeight: 23 }, editText: { color: colors.primary, fontSize: 15, fontWeight: '900' }, deleteText: { color: '#D92D20', fontSize: 19 },
  state: { minHeight: 230, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 20 },
  stateText: { color: colors.muted, fontSize: 11, marginTop: 9, textAlign: 'center' }, emptyIcon: { color: colors.primary, fontSize: 30 }, emptyTitle: { color: colors.navy, fontSize: 15, fontWeight: '900', marginTop: 10 },
  errorBox: { backgroundColor: '#FFF0F0', borderWidth: 1, borderColor: '#F6C7C7', borderRadius: 8, padding: 11, marginBottom: 12 }, errorText: { color: '#B42318', fontSize: 11 },
  backdrop: { flex: 1, backgroundColor: 'rgba(12, 27, 58, .55)', justifyContent: 'flex-end' },
  modal: { maxHeight: '92%', backgroundColor: '#F8FAFC', borderTopLeftRadius: 18, borderTopRightRadius: 18, overflow: 'hidden' },
  tabletModal: { width: 650, maxHeight: '88%', alignSelf: 'center', borderRadius: 16, marginBottom: 30 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.line },
  modalTitle: { color: colors.navy, fontSize: 19, fontWeight: '900' }, modalSubtitle: { color: colors.muted, fontSize: 10, marginTop: 4 }, close: { color: colors.muted, fontSize: 29 },
  form: { padding: 16, paddingBottom: 24 }, field: { marginBottom: 14 }, label: { color: colors.navy, fontSize: 11, fontWeight: '800', marginBottom: 7 },
  input: { minHeight: 46, paddingHorizontal: 13, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 8, color: colors.navy }, multiline: { minHeight: 82, paddingTop: 12, textAlignVertical: 'top' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, option: { paddingHorizontal: 11, paddingVertical: 9, borderRadius: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line },
  optionSelected: { backgroundColor: colors.primarySoft, borderColor: colors.primary }, optionText: { color: colors.muted, fontSize: 10, fontWeight: '700' }, optionTextSelected: { color: colors.primary },
  modalFooter: { padding: 14, flexDirection: 'row', justifyContent: 'flex-end', gap: 9, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.line },
  cancelButton: { height: 44, paddingHorizontal: 18, borderWidth: 1, borderColor: colors.line, borderRadius: 8, justifyContent: 'center' }, cancelText: { color: colors.navy, fontWeight: '800' },
  saveButton: { minWidth: 135, height: 44, paddingHorizontal: 18, borderRadius: 8, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, saveText: { color: '#fff', fontWeight: '900' }, disabled: { opacity: .65 },
});
