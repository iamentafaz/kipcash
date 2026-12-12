import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { supabase } from '../../lib/supabase';
import { colors, styles } from '../../lib/theme';
import type { Category, Payee } from '../../lib/types';
import { Field } from '../Field';

export function PayeesScreen({ userId, payees, categories, loading, onSaved }: {
  userId: string;
  payees: Payee[];
  categories: Category[];
  loading: boolean;
  onSaved: () => Promise<void>;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [defaultCategoryId, setDefaultCategoryId] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const rootCategories = categories.filter((category) => !category.archived && !category.parent_id);

  const save = async () => {
    if (!name.trim()) { setError('Give this payee a name.'); return; }
    if (!supabase) return;
    setSaving(true); setError('');
    const { error: saveError } = await supabase.from('payees').insert({
      user_id: userId,
      name: name.trim(),
      default_category_id: defaultCategoryId || null,
      archived: false,
    });
    setSaving(false);
    if (saveError) { setError(saveError.message); return; }
    setName(''); setDefaultCategoryId(''); setFormOpen(false);
    await onSaved();
  };

  return <>
    <View style={styles.pageHeading}><View><Text style={styles.eyebrow}>PEOPLE & MERCHANTS</Text><Text style={styles.pageTitle}>Payees</Text></View><Text style={styles.sectionMeta}>{payees.length} saved</Text></View>
    {!formOpen ? <Pressable style={styles.primaryButton} onPress={() => { setFormOpen(true); setError(''); }}><Text style={styles.primaryButtonText}>＋ Add payee</Text></Pressable> : <View style={styles.formCard}>
      <Text style={styles.sectionTitle}>Add payee / merchant</Text>
      <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Acme Supermarket" />
      <Text style={styles.fieldLabel}>Default category</Text>
      <View style={styles.choiceRow}><Pressable onPress={() => setDefaultCategoryId('')} style={[styles.choice, !defaultCategoryId && styles.choiceActive]}><Text style={!defaultCategoryId ? styles.choiceActiveText : styles.choiceText}>Choose later</Text></Pressable>{rootCategories.map((category) => <Pressable key={category.id} onPress={() => setDefaultCategoryId(category.id)} style={[styles.choice, defaultCategoryId === category.id && styles.choiceActive]}><Text style={defaultCategoryId === category.id ? styles.choiceActiveText : styles.choiceText}>{category.name}</Text></Pressable>)}</View>
      {!!error && <Text style={styles.errorText}>{error}</Text>}
      <Pressable style={styles.primaryButton} disabled={saving} onPress={() => void save()}><Text style={styles.primaryButtonText}>{saving ? 'Saving…' : 'Save payee'}</Text></Pressable>
      <Pressable style={styles.cancelButton} disabled={saving} onPress={() => { setFormOpen(false); setError(''); }}><Text style={styles.modeButtonText}>Cancel</Text></Pressable>
    </View>}
    <View style={[styles.sectionHeading, styles.accountListHeading]}><Text style={styles.sectionTitle}>Existing payees</Text></View>
    {loading ? <View style={styles.loadingCard}><ActivityIndicator color={colors.green} /></View> : payees.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No payees yet</Text><Text style={styles.emptyBody}>Add merchants, employers, or people you pay.</Text></View> : <View style={styles.listCard}>{payees.map((payee, index) => {
      const category = categories.find((item) => item.id === payee.default_category_id);
      return <View key={payee.id} style={[styles.payeeRow, index < payees.length - 1 && styles.rowDivider]}><View style={styles.accountIcon}><Text style={styles.accountIconText}>{payee.name.trim().charAt(0).toUpperCase() || 'P'}</Text></View><View style={styles.accountInfo}><Text style={styles.accountName}>{payee.name}</Text><Text style={styles.accountType}>{category ? `Default: ${category.name}` : 'No default category'}</Text></View></View>;
    })}</View>}
  </>;
}
