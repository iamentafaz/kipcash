import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { supabase } from '../../lib/supabase';
import { balanceFor } from '../../lib/finance';
import { colors, styles } from '../../lib/theme';
import type { Account, Transaction } from '../../lib/types';
import { Field } from '../Field';
import { AccountRow } from './DashboardScreen';

const accountTypes = [
  ['bank', 'Bank account'],
  ['cash', 'Cash'],
  ['credit_card', 'Credit card'],
  ['wallet', 'Digital wallet'],
];

export function AccountsScreen({ userId, accounts, transactions, loading, onSaved }: {
  userId: string;
  accounts: Account[];
  transactions: Transaction[];
  loading: boolean;
  onSaved: () => Promise<void>;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState('bank');
  const [currency, setCurrency] = useState('INR');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const balance = Number(openingBalance);
    if (!name.trim()) { setError('Give this account a name.'); return; }
    if (!/^[A-Za-z]{3}$/.test(currency.trim())) { setError('Use a 3-letter currency code, such as INR or USD.'); return; }
    if (!Number.isFinite(balance)) { setError('Opening balance must be a valid number.'); return; }
    if (!supabase) return;
    setSaving(true);
    setError('');
    const { error: saveError } = await supabase.from('accounts').insert({
      user_id: userId,
      name: name.trim(),
      type,
      currency: currency.trim().toUpperCase(),
      opening_balance: balance,
    });
    setSaving(false);
    if (saveError) { setError(saveError.message); return; }
    setName(''); setType('bank'); setCurrency('INR'); setOpeningBalance('0'); setFormOpen(false);
    await onSaved();
  };

  return <>
    <View style={styles.pageHeading}><View><Text style={styles.eyebrow}>YOUR MONEY</Text><Text style={styles.pageTitle}>Accounts</Text></View><Text style={styles.sectionMeta}>{accounts.length} active</Text></View>
    {!formOpen ? <Pressable style={styles.primaryButton} onPress={() => { setFormOpen(true); setError(''); }}><Text style={styles.primaryButtonText}>＋ Add account</Text></Pressable> : <View style={styles.formCard}>
      <Text style={styles.sectionTitle}>Add an account</Text>
      <Field label="Account name" value={name} onChangeText={setName} placeholder="e.g. HDFC checking" />
      <Text style={styles.fieldLabel}>Account type</Text>
      <View style={styles.choiceRow}>{accountTypes.map(([value, label]) => <Pressable key={value} onPress={() => setType(value)} style={[styles.choice, type === value && styles.choiceActive]}><Text style={type === value ? styles.choiceActiveText : styles.choiceText}>{label}</Text></Pressable>)}</View>
      <Field label="Currency" value={currency} onChangeText={setCurrency} autoCapitalize="characters" placeholder="INR" maxLength={3} />
      <Field label="Opening balance" value={openingBalance} onChangeText={setOpeningBalance} keyboardType="decimal-pad" placeholder="0.00" />
      {!!error && <Text style={styles.errorText}>{error}</Text>}
      <Pressable style={styles.primaryButton} disabled={saving} onPress={() => void save()}><Text style={styles.primaryButtonText}>{saving ? 'Saving…' : 'Save account'}</Text></Pressable>
      <Pressable style={styles.cancelButton} disabled={saving} onPress={() => { setFormOpen(false); setError(''); }}><Text style={styles.modeButtonText}>Cancel</Text></Pressable>
    </View>}
    <View style={[styles.sectionHeading, styles.accountListHeading]}><Text style={styles.sectionTitle}>Your accounts</Text></View>
    {loading ? <View style={styles.loadingCard}><ActivityIndicator color={colors.green} /></View> : accounts.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No accounts yet</Text><Text style={styles.emptyBody}>Create a bank, cash, card, or wallet account to get started.</Text></View> : <View style={styles.listCard}>{accounts.map((account, index) => <AccountRow key={account.id} account={account} balance={balanceFor(account, transactions)} last={index === accounts.length - 1} />)}</View>}
  </>;
}
