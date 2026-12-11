import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ComponentProps } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

type Account = {
  id: string;
  name: string;
  type: string;
  currency: string;
  opening_balance: number;
};

type EntryType = 'expense' | 'income' | 'refund';

type Transaction = {
  id: string;
  account_id: string;
  type: 'income' | 'expense' | 'transfer' | 'refund';
  amount: number;
  currency: string;
  occurred_at: string;
  payee: string | null;
  description: string | null;
  transfer_direction: 'debit' | 'credit' | null;
};

const colors = {
  background: '#f6f8f6',
  card: '#ffffff',
  ink: '#17231e',
  muted: '#75827b',
  green: '#176b53',
  paleGreen: '#e7f2ed',
  border: '#e3e9e5',
  danger: '#b42318',
};

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function balanceFor(account: Account, transactions: Transaction[]) {
  return transactions.reduce((balance, transaction) => {
    if (transaction.account_id !== account.id) return balance;
    if (transaction.type === 'transfer') {
      return transaction.transfer_direction === 'credit'
        ? balance + Number(transaction.amount)
        : balance - Number(transaction.amount);
    }
    if (transaction.type === 'income' || transaction.type === 'refund') {
      return balance + Number(transaction.amount);
    }
    return balance - Number(transaction.amount);
  }, Number(account.opening_balance));
}

function readableType(type: Transaction['type']) {
  if (type === 'income') return 'Income';
  if (type === 'expense') return 'Expense';
  if (type === 'refund') return 'Refund';
  return 'Transfer';
}

export const App = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  if (!authReady) {
    return <LoadingScreen label="Loading KipCash…" />;
  }

  return session ? (
    <FinanceHome session={session} onSignOut={() => void supabase?.auth.signOut()} />
  ) : (
    <AuthScreen />
  );
};

function LoadingScreen({ label }: { label: string }) {
  return (
    <View style={styles.centered}>
      <StatusBar barStyle="dark-content" />
      <ActivityIndicator color={colors.green} size="large" />
      <Text style={styles.loadingLabel}>{label}</Text>
    </View>
  );
}

function AuthScreen() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const submit = async () => {
    setMessage('');
    setError('');
    const normalizedEmail = email.trim().toLowerCase();
    if (!supabase) {
      setError('Add the mobile Supabase URL and publishable key to apps/mobile/.env.');
      return;
    }
    if (!normalizedEmail || !password) {
      setError('Enter your email and password to continue.');
      return;
    }
    if (isSignUp && name.trim().length < 2) {
      setError('Enter your name to create an account.');
      return;
    }

    setBusy(true);
    try {
      if (isSignUp) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { data: { name: name.trim() } },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setMessage('Check your email to confirm your account, then sign in here.');
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (signInError) throw signInError;
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'We could not complete that request. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={styles.authContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandMark}>
          <Text style={styles.brandMarkText}>K</Text>
        </View>
        <Text style={styles.eyebrow}>CLARITY FOR EVERY RUPEE</Text>
        <Text style={styles.authTitle}>
          {isSignUp ? 'Make money feel simpler.' : 'Welcome back.'}
        </Text>
        <Text style={styles.authSubtitle}>
          Sign in to see your accounts and recent activity.
        </Text>

        <View style={styles.formCard}>
          {isSignUp && (
            <Field
              label="Name"
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              autoCapitalize="words"
              autoComplete="name"
            />
          )}
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
          />
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            secureTextEntry
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
          />
          {!!error && <Text style={styles.errorText}>{error}</Text>}
          {!!message && <Text style={styles.successText}>{message}</Text>}
          <Pressable
            accessibilityRole="button"
            onPress={() => void submit()}
            disabled={busy}
            style={({ pressed }) => [
              styles.primaryButton,
              (pressed || busy) && styles.buttonPressed,
            ]}
          >
            {busy ? (
              <ActivityIndicator color={colors.card} />
            ) : (
              <Text style={styles.primaryButtonText}>
                {isSignUp ? 'Create account' : 'Sign in'}
              </Text>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setIsSignUp((value) => !value);
              setMessage('');
              setError('');
            }}
            style={styles.modeButton}
          >
            <Text style={styles.modeButtonText}>
              {isSignUp
                ? 'Already have an account? Sign in'
                : 'New to KipCash? Create an account'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({
  label,
  ...inputProps
}: ComponentProps<typeof TextInput> & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        {...inputProps}
        style={styles.textInput}
        placeholderTextColor={colors.muted}
        autoCorrect={false}
      />
    </View>
  );
}

function FinanceHome({
  session,
  onSignOut,
}: {
  session: Session;
  onSignOut: () => void;
}) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [entryOpen, setEntryOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [entryType, setEntryType] = useState<EntryType>('expense');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryAccount, setEntryAccount] = useState('');
  const [entryPayee, setEntryPayee] = useState('');
  const [entryDescription, setEntryDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountType, setNewAccountType] = useState('bank');
  const [newAccountCurrency, setNewAccountCurrency] = useState('INR');
  const [newAccountBalance, setNewAccountBalance] = useState('0');

  const loadData = useCallback(async () => {
    if (!supabase) return;
    setError('');
    const userId = session.user.id;
    const [accountResult, transactionResult] = await Promise.all([
      supabase
        .from('accounts')
        .select('id, name, type, currency, opening_balance')
        .eq('user_id', userId)
        .eq('archived', false)
        .order('created_at', { ascending: true }),
      supabase
        .from('transactions')
        .select(
          'id, account_id, type, amount, currency, occurred_at, payee, description, transfer_direction'
        )
        .eq('user_id', userId)
        .order('occurred_at', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(40),
    ]);

    if (accountResult.error || transactionResult.error) {
      setError(
        accountResult.error?.message ??
          transactionResult.error?.message ??
          'Could not load your finance data.'
      );
    } else {
      setAccounts((accountResult.data ?? []) as Account[]);
      setTransactions((transactionResult.data ?? []) as Transaction[]);
    }
    setLoading(false);
    setRefreshing(false);
  }, [session.user.id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const latestTransactions = useMemo(
    () => transactions.slice(0, 8),
    [transactions]
  );

  const saveEntry = async () => {
    const amount = Number(entryAmount);
    if (!entryAccount || !Number.isFinite(amount) || amount <= 0) {
      setError('Choose an account and enter an amount greater than zero.');
      return;
    }
    if (!supabase) return;
    setSaving(true);
    const account = accounts.find((item) => item.id === entryAccount);
    const { error: saveError } = await supabase.from('transactions').insert({
      user_id: session.user.id,
      account_id: entryAccount,
      type: entryType,
      amount,
      currency: account?.currency ?? 'INR',
      occurred_at: new Date().toISOString().slice(0, 10),
      payee: entryPayee.trim() || null,
      description: entryDescription.trim() || null,
      status: 'cleared',
    });
    setSaving(false);
    if (saveError) { setError(saveError.message); return; }
    setEntryOpen(false);
    setEntryAmount(''); setEntryPayee(''); setEntryDescription(''); setError('');
    await loadData();
  };

  const saveAccount = async () => {
    if (!newAccountName.trim() || !supabase) { setError('Enter an account name.'); return; }
    setSaving(true);
    const { error: saveError } = await supabase.from('accounts').insert({
      user_id: session.user.id, name: newAccountName.trim(), type: newAccountType,
      currency: newAccountCurrency.trim().toUpperCase(), opening_balance: Number(newAccountBalance) || 0,
    });
    setSaving(false);
    if (saveError) { setError(saveError.message); return; }
    setAccountOpen(false); setNewAccountName(''); setError('');
    await loadData();
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={styles.homeContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadData();
            }}
            tintColor={colors.green}
          />
        }
      >
        <View style={styles.topBar}>
          <View>
            <Text style={styles.brandName}>KipCash</Text>
            <Text style={styles.brandCaption}>Your money workspace</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={onSignOut}
            style={styles.signOutButton}
          >
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View>

        <View style={styles.welcomeBlock}>
          <Text style={styles.eyebrow}>OVERVIEW</Text>
          <Text style={styles.homeTitle}>Your money, at a glance.</Text>
          <Text style={styles.authSubtitle}>{session.user.email}</Text>
        </View>

        {!!error && <Text style={styles.errorBanner}>{error}</Text>}

        <View style={styles.actionRow}>
          <Pressable style={[styles.primaryButton, styles.actionPrimary]} onPress={() => { setEntryOpen((v) => !v); setAccountOpen(false); }}><Text style={styles.primaryButtonText}>＋ Add transaction</Text></Pressable>
          <Pressable style={[styles.secondaryButton, styles.actionSecondary]} onPress={() => { setAccountOpen((v) => !v); setEntryOpen(false); }}><Text style={styles.modeButtonText}>＋ Account</Text></Pressable>
        </View>
        {entryOpen && <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Add transaction</Text>
          <View style={styles.choiceRow}>{(['expense', 'income', 'refund'] as EntryType[]).map((type) => <Pressable key={type} onPress={() => setEntryType(type)} style={[styles.choice, entryType === type && styles.choiceActive]}><Text style={entryType === type ? styles.choiceActiveText : styles.choiceText}>{type}</Text></Pressable>)}</View>
          <Field label="Amount" value={entryAmount} onChangeText={setEntryAmount} keyboardType="decimal-pad" placeholder="0.00" />
          <Text style={styles.fieldLabel}>Account</Text>
          <View style={styles.choiceRow}>{accounts.map((account) => <Pressable key={account.id} onPress={() => setEntryAccount(account.id)} style={[styles.choice, entryAccount === account.id && styles.choiceActive]}><Text style={entryAccount === account.id ? styles.choiceActiveText : styles.choiceText}>{account.name}</Text></Pressable>)}</View>
          <Field label="Payee / merchant (optional)" value={entryPayee} onChangeText={setEntryPayee} placeholder="e.g. Grocery store" />
          <Field label="Description (optional)" value={entryDescription} onChangeText={setEntryDescription} placeholder="What was this for?" />
          <Pressable style={styles.primaryButton} disabled={saving} onPress={() => void saveEntry()}><Text style={styles.primaryButtonText}>{saving ? 'Saving…' : 'Save transaction'}</Text></Pressable>
        </View>}
        {accountOpen && <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Add account</Text>
          <Field label="Account name" value={newAccountName} onChangeText={setNewAccountName} placeholder="e.g. Main bank" />
          <Text style={styles.fieldLabel}>Type</Text><View style={styles.choiceRow}>{[['bank','Bank'],['cash','Cash'],['credit_card','Credit card'],['wallet','Digital wallet']].map(([value,label]) => <Pressable key={value} onPress={() => setNewAccountType(value)} style={[styles.choice,newAccountType === value && styles.choiceActive]}><Text style={newAccountType === value ? styles.choiceActiveText : styles.choiceText}>{label}</Text></Pressable>)}</View>
          <Field label="Currency code" value={newAccountCurrency} onChangeText={setNewAccountCurrency} autoCapitalize="characters" placeholder="INR" />
          <Field label="Opening balance" value={newAccountBalance} onChangeText={setNewAccountBalance} keyboardType="decimal-pad" placeholder="0.00" />
          <Pressable style={styles.primaryButton} disabled={saving} onPress={() => void saveAccount()}><Text style={styles.primaryButtonText}>{saving ? 'Saving…' : 'Save account'}</Text></Pressable>
        </View>}

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Accounts</Text>
          <Text style={styles.sectionMeta}>{accounts.length} active</Text>
        </View>
        {loading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator color={colors.green} />
          </View>
        ) : accounts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No accounts yet</Text>
            <Text style={styles.emptyBody}>
              Your account balances will appear here once you add an account in
              KipCash.
            </Text>
          </View>
        ) : (
          <View style={styles.listCard}>
            {accounts.map((account, index) => (
              <View
                key={account.id}
                style={[
                  styles.accountRow,
                  index < accounts.length - 1 && styles.rowDivider,
                ]}
              >
                <View style={styles.accountIcon}>
                  <Text style={styles.accountIconText}>
                    {account.name.trim().charAt(0).toUpperCase() || 'A'}
                  </Text>
                </View>
                <View style={styles.accountInfo}>
                  <Text style={styles.accountName} numberOfLines={1}>
                    {account.name}
                  </Text>
                  <Text style={styles.accountType}>
                    {account.type.replace('_', ' ')}
                  </Text>
                </View>
                <Text style={styles.amountText}>
                  {money(balanceFor(account, transactions), account.currency)}
                </Text>
              </View>
            ))}
          </View>
        )}

        <View style={[styles.sectionHeading, styles.activityHeading]}>
          <Text style={styles.sectionTitle}>Recent activity</Text>
          <Text style={styles.sectionMeta}>Latest 8</Text>
        </View>
        {loading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator color={colors.green} />
          </View>
        ) : latestTransactions.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Nothing to show yet</Text>
            <Text style={styles.emptyBody}>
              Recent income, expenses, transfers, and refunds will show here.
            </Text>
          </View>
        ) : (
          <View style={styles.listCard}>
            {latestTransactions.map((transaction, index) => {
              const isOutflow = transaction.type === 'expense' || transaction.type === 'transfer';
              const title = transaction.payee || transaction.description || readableType(transaction.type);
              return (
                <View
                  key={transaction.id}
                  style={[
                    styles.transactionRow,
                    index < latestTransactions.length - 1 && styles.rowDivider,
                  ]}
                >
                  <View style={[styles.transactionIcon, isOutflow && styles.outflowIcon]}>
                    <Text style={[styles.transactionIconText, isOutflow && styles.outflowIconText]}>
                      {isOutflow ? '−' : '+'}
                    </Text>
                  </View>
                  <View style={styles.accountInfo}>
                    <Text style={styles.accountName} numberOfLines={1}>{title}</Text>
                    <Text style={styles.accountType}>
                      {readableType(transaction.type)} · {transaction.occurred_at}
                    </Text>
                  </View>
                  <Text style={[styles.amountText, isOutflow && styles.outflowAmount]}>
                    {isOutflow ? '−' : '+'}{money(Number(transaction.amount), transaction.currency)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
        <Text style={styles.footerNote}>KipCash · Private to your account</Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  loadingLabel: { marginTop: 12, color: colors.muted, fontSize: 14 },
  authContent: { flexGrow: 1, justifyContent: 'center', padding: 24, paddingTop: 64, paddingBottom: 40 },
  brandMark: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: colors.green,
    marginBottom: 28,
  },
  brandMarkText: { color: colors.card, fontWeight: '800', fontSize: 25 },
  eyebrow: { color: colors.green, fontSize: 11, letterSpacing: 1.7, fontWeight: '800' },
  authTitle: { color: colors.ink, fontSize: 32, lineHeight: 39, fontWeight: '800', marginTop: 10 },
  authSubtitle: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 9 },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 20,
    marginTop: 28,
    borderWidth: 1,
    borderColor: colors.border,
  },
  field: { marginBottom: 15 },
  fieldLabel: { color: colors.ink, fontSize: 13, fontWeight: '700', marginBottom: 7 },
  textInput: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    color: colors.ink,
    fontSize: 15,
    backgroundColor: '#fcfdfc',
  },
  primaryButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: colors.green,
    marginTop: 4,
  },
  buttonPressed: { opacity: 0.8 },
  primaryButtonText: { color: colors.card, fontSize: 15, fontWeight: '800' },
  modeButton: { alignItems: 'center', paddingTop: 19, paddingBottom: 3 },
  modeButtonText: { color: colors.green, fontSize: 13, fontWeight: '700' },
  errorText: { color: colors.danger, fontSize: 13, lineHeight: 19, marginBottom: 12 },
  errorBanner: {
    color: colors.danger,
    backgroundColor: '#fff1f0',
    padding: 13,
    borderRadius: 12,
    marginBottom: 16,
  },
  successText: { color: colors.green, fontSize: 13, lineHeight: 19, marginBottom: 12 },
  homeContent: { padding: 20, paddingTop: 16, paddingBottom: 36 },
  actionRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  actionPrimary: { flex: 1, paddingHorizontal: 8 },
  actionSecondary: { flex: 1 },
  secondaryButton: { minHeight: 52, flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  choice: { paddingVertical: 9, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  choiceActive: { backgroundColor: colors.paleGreen, borderColor: colors.green },
  choiceText: { color: colors.ink, fontSize: 12, textTransform: 'capitalize' },
  choiceActiveText: { color: colors.green, fontWeight: '800', fontSize: 12, textTransform: 'capitalize' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandName: { color: colors.green, fontSize: 21, fontWeight: '900', letterSpacing: -0.5 },
  brandCaption: { color: colors.muted, fontSize: 11, marginTop: 2 },
  signOutButton: { paddingVertical: 9, paddingHorizontal: 13, borderRadius: 11, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  signOutText: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  welcomeBlock: { marginTop: 30, marginBottom: 24 },
  homeTitle: { color: colors.ink, fontSize: 28, lineHeight: 34, fontWeight: '800', marginTop: 8 },
  sectionHeading: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 11 },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '800' },
  sectionMeta: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  activityHeading: { marginTop: 28 },
  listCard: { backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 },
  accountRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  transactionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  accountIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.paleGreen, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  accountIconText: { color: colors.green, fontSize: 16, fontWeight: '800' },
  accountInfo: { flex: 1, minWidth: 0, marginRight: 8 },
  accountName: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  accountType: { color: colors.muted, fontSize: 11, marginTop: 4, textTransform: 'capitalize' },
  amountText: { color: colors.ink, fontSize: 13, fontWeight: '800', textAlign: 'right' },
  outflowAmount: { color: colors.ink },
  transactionIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.paleGreen, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  outflowIcon: { backgroundColor: '#f3f4f2' },
  transactionIconText: { color: colors.green, fontSize: 20, fontWeight: '700' },
  outflowIconText: { color: colors.muted },
  emptyCard: { backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 18 },
  emptyTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  emptyBody: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 7 },
  loadingCard: { backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.border, minHeight: 80, alignItems: 'center', justifyContent: 'center' },
  footerNote: { color: colors.muted, fontSize: 11, textAlign: 'center', marginTop: 26 },
});

export default App;
