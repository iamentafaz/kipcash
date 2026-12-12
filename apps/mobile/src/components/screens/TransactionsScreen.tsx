import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { supabase } from '../../lib/supabase';
import { colors, styles } from '../../lib/theme';
import type { Account, EntryType } from '../../lib/types';
import { Field } from '../Field';

export function TransactionsScreen({ userId, accounts, onSaved, onOpenAccounts }: {
  userId: string;
  accounts: Account[];
  onSaved: () => Promise<void>;
  onOpenAccounts: () => void;
}) {
  const [type, setType] = useState<EntryType>('expense');
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState('');
  const [payee, setPayee] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const parsedAmount = Number(amount);
    if (!accountId || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Choose an account and enter an amount greater than zero.');
      return;
    }
    if (!supabase) return;
    setSaving(true);
    setError('');
    const account = accounts.find((item) => item.id === accountId);
    const { error: saveError } = await supabase.from('transactions').insert({
      user_id: userId,
      account_id: accountId,
      type,
      amount: parsedAmount,
      currency: account?.currency ?? 'INR',
      occurred_at: new Date().toISOString().slice(0, 10),
      payee: payee.trim() || null,
      description: description.trim() || null,
      status: 'cleared',
    });
    setSaving(false);
    if (saveError) { setError(saveError.message); return; }
    setAmount(''); setPayee(''); setDescription('');
    await onSaved();
  };

  return <>
    <View style={styles.pageHeading}><View><Text style={styles.eyebrow}>MONEY MOVEMENT</Text><Text style={styles.pageTitle}>Transactions</Text></View></View>
    <View style={styles.formCard}>
      <Text style={styles.sectionTitle}>Add transaction</Text>
      <View style={styles.choiceRow}>{(['expense', 'income', 'refund'] as EntryType[]).map((value) => <Pressable key={value} onPress={() => setType(value)} style={[styles.choice, type === value && styles.choiceActive]}><Text style={type === value ? styles.choiceActiveText : styles.choiceText}>{value}</Text></Pressable>)}</View>
      <Field label="Amount" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" />
      <Text style={styles.fieldLabel}>From account</Text>
      {accounts.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyBody}>Add an account before recording a transaction.</Text><Pressable style={styles.secondaryButton} onPress={onOpenAccounts}><Text style={styles.modeButtonText}>Go to Accounts</Text></Pressable></View> : <View style={styles.choiceRow}>{accounts.map((account) => <Pressable key={account.id} onPress={() => setAccountId(account.id)} style={[styles.choice, accountId === account.id && styles.choiceActive]}><Text style={accountId === account.id ? styles.choiceActiveText : styles.choiceText}>{account.name} · {account.currency}</Text></Pressable>)}</View>}
      <Field label="Payee / merchant (optional)" value={payee} onChangeText={setPayee} placeholder="e.g. Grocery store" />
      <Field label="Description (optional)" value={description} onChangeText={setDescription} placeholder="What was this for?" />
      {!!error && <Text style={styles.errorText}>{error}</Text>}
      <Pressable style={styles.primaryButton} disabled={saving || accounts.length === 0} onPress={() => void save()}><Text style={styles.primaryButtonText}>{saving ? 'Saving…' : 'Save transaction'}</Text></Pressable>
    </View>
  </>;
}
