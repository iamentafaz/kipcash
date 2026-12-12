import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { supabase } from '../../lib/supabase';
import { colors, styles } from '../../lib/theme';
import type { Category } from '../../lib/types';
import { Field } from '../Field';

export function CategoriesScreen({ userId, categories, loading, onSaved }: {
  userId: string;
  categories: Category[];
  loading: boolean;
  onSaved: () => Promise<void>;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<Category['kind']>('expense');
  const [parentId, setParentId] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const activeCategories = useMemo(() => categories.filter((category) => !category.archived), [categories]);
  const roots = useMemo(() => activeCategories.filter((category) => !category.parent_id), [activeCategories]);

  const save = async () => {
    if (!name.trim()) { setError('Give this category a name.'); return; }
    if (!supabase) return;
    setSaving(true); setError('');
    const { error: saveError } = await supabase.from('categories').insert({
      user_id: userId,
      name: name.trim(),
      kind,
      parent_id: parentId || null,
      archived: false,
    });
    setSaving(false);
    if (saveError) { setError(saveError.message); return; }
    setName(''); setKind('expense'); setParentId(''); setFormOpen(false);
    await onSaved();
  };

  return <>
    <View style={styles.pageHeading}><View><Text style={styles.eyebrow}>ORGANIZE</Text><Text style={styles.pageTitle}>Categories</Text></View><Text style={styles.sectionMeta}>{activeCategories.length} active</Text></View>
    {!formOpen ? <Pressable style={styles.primaryButton} onPress={() => { setFormOpen(true); setError(''); }}><Text style={styles.primaryButtonText}>＋ Add category</Text></Pressable> : <View style={styles.formCard}>
      <Text style={styles.sectionTitle}>Add category</Text>
      <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Dining out" />
      <Text style={styles.fieldLabel}>Kind</Text>
      <View style={styles.choiceRow}>{([['expense', 'Expense'], ['income', 'Income'], ['both', 'Income & expense']] as [Category['kind'], string][]).map(([value, label]) => <Pressable key={value} onPress={() => setKind(value)} style={[styles.choice, kind === value && styles.choiceActive]}><Text style={kind === value ? styles.choiceActiveText : styles.choiceText}>{label}</Text></Pressable>)}</View>
      <Text style={styles.fieldLabel}>Parent</Text>
      <View style={styles.choiceRow}><Pressable onPress={() => setParentId('')} style={[styles.choice, !parentId && styles.choiceActive]}><Text style={!parentId ? styles.choiceActiveText : styles.choiceText}>Top-level</Text></Pressable>{roots.map((category) => <Pressable key={category.id} onPress={() => setParentId(category.id)} style={[styles.choice, parentId === category.id && styles.choiceActive]}><Text style={parentId === category.id ? styles.choiceActiveText : styles.choiceText}>{category.name}</Text></Pressable>)}</View>
      {!!error && <Text style={styles.errorText}>{error}</Text>}
      <Pressable style={styles.primaryButton} disabled={saving} onPress={() => void save()}><Text style={styles.primaryButtonText}>{saving ? 'Saving…' : 'Save category'}</Text></Pressable>
      <Pressable style={styles.cancelButton} disabled={saving} onPress={() => { setFormOpen(false); setError(''); }}><Text style={styles.modeButtonText}>Cancel</Text></Pressable>
    </View>}
    <View style={[styles.sectionHeading, styles.accountListHeading]}><Text style={styles.sectionTitle}>Existing categories</Text></View>
    {loading ? <View style={styles.loadingCard}><ActivityIndicator color={colors.green} /></View> : activeCategories.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No categories yet</Text><Text style={styles.emptyBody}>Add categories to organize transactions.</Text></View> : <View style={styles.listCard}>{roots.map((root, index) => {
      const children = activeCategories.filter((category) => category.parent_id === root.id);
      const isExpanded = expandedIds.has(root.id);
      return <View key={root.id} style={index < roots.length - 1 && styles.rowDivider}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: isExpanded }} disabled={!children.length} onPress={() => setExpandedIds((previous) => {
          const next = new Set(previous);
          if (next.has(root.id)) next.delete(root.id); else next.add(root.id);
          return next;
        })} style={styles.categoryAccordionHeader}>
          <View style={styles.accountIcon}><Text style={styles.accountIconText}>#</Text></View>
          <View style={styles.accountInfo}><Text style={styles.accountName}>{root.name}</Text><Text style={styles.accountType}>{kindLabel(root.kind)}</Text></View>
          <Text style={styles.sectionMeta}>{children.length} sub</Text>
          <Text style={styles.categoryDisclosure}>{children.length ? isExpanded ? '⌄' : '›' : ''}</Text>
        </Pressable>
        {isExpanded && children.map((child, childIndex) => <View key={child.id} style={[styles.categoryChildRow, childIndex < children.length - 1 && styles.rowDivider]}><View style={styles.categoryChildMarker} /><View style={styles.accountInfo}><Text style={styles.accountName}>{child.name}</Text><Text style={styles.accountType}>{kindLabel(child.kind)}</Text></View></View>)}
      </View>;
    })}</View>}
  </>;
}

function kindLabel(kind: Category['kind']) {
  return kind === 'both' ? 'Income & expense' : kind;
}
