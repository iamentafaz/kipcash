import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, StatusBar, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { colors, styles } from '../lib/theme';
import type { Account, Category, MobileTab, MonthlyTransaction, Payee, Transaction } from '../lib/types';
import { BottomTabBar } from './BottomTabBar';
import { ProfileDrawer } from './ProfileDrawer';
import { AccountsScreen } from './screens/AccountsScreen';
import { CategoriesScreen } from './screens/CategoriesScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { PayeesScreen } from './screens/PayeesScreen';
import { TransactionsScreen } from './screens/TransactionsScreen';

export function FinanceHome({ session, onSignOut }: { session: Session; onSignOut: () => void }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [monthTransactions, setMonthTransactions] = useState<MonthlyTransaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [payees, setPayees] = useState<Payee[]>([]);
  const [activeTab, setActiveTab] = useState<MobileTab>('home');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const authMetadataName = session.user.user_metadata?.name;
  const fallbackName = typeof authMetadataName === 'string' && authMetadataName.trim()
    ? authMetadataName.trim()
    : session.user.email?.split('@')[0] || 'KipCash user';
  const [profileName, setProfileName] = useState(fallbackName);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    if (!supabase) return;
    setError('');
    const userId = session.user.id;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const toDateString = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const [accountResult, transactionResult, categoryResult, payeeResult, monthResult, profileResult] = await Promise.all([
      supabase.from('accounts').select('id, name, type, currency, opening_balance').eq('user_id', userId).eq('archived', false).order('created_at', { ascending: true }),
      supabase.from('transactions').select('id, account_id, type, amount, currency, occurred_at, payee, description, transfer_direction').eq('user_id', userId).order('occurred_at', { ascending: false }).order('created_at', { ascending: false }).limit(40),
      supabase.from('categories').select('id, user_id, name, parent_id, kind, archived').order('name', { ascending: true }),
      supabase.from('payees').select('id, name, default_category_id, archived').eq('user_id', userId).eq('archived', false).order('name', { ascending: true }),
      supabase.from('transactions').select('type, amount, currency, occurred_at').eq('user_id', userId).gte('occurred_at', toDateString(monthStart)).lt('occurred_at', toDateString(nextMonth)).order('occurred_at', { ascending: false }).limit(1000),
      supabase.from('profiles').select('name').eq('id', userId).maybeSingle(),
    ]);

    const queryError = accountResult.error ?? transactionResult.error ?? categoryResult.error ?? payeeResult.error ?? monthResult.error;
    if (queryError) {
      setError(queryError.message || 'Could not load your finance data.');
    } else {
      setAccounts((accountResult.data ?? []) as Account[]);
      setTransactions((transactionResult.data ?? []) as Transaction[]);
      setCategories((categoryResult.data ?? []) as Category[]);
      setPayees((payeeResult.data ?? []) as Payee[]);
      setMonthTransactions((monthResult.data ?? []) as MonthlyTransaction[]);
      setProfileName(profileResult.data?.name?.trim() || fallbackName);
    }
    setLoading(false);
    setRefreshing(false);
  }, [fallbackName, session.user.id]);

  useEffect(() => { void loadData(); }, [loadData]);

  const monthSummary = useMemo(() => {
    const currencies = new Map<string, { income: number; expenses: number }>();
    for (const transaction of monthTransactions) {
      const totals = currencies.get(transaction.currency) ?? { income: 0, expenses: 0 };
      if (transaction.type === 'income' || transaction.type === 'refund') totals.income += Number(transaction.amount);
      if (transaction.type === 'expense') totals.expenses += Number(transaction.amount);
      currencies.set(transaction.currency, totals);
    }
    return [...currencies.entries()].sort(([left], [right]) => left.localeCompare(right));
  }, [monthTransactions]);

  const onSaved = async () => { await loadData(); };

  return <SafeAreaView style={styles.screen}>
    <StatusBar barStyle="light-content" />
    <View pointerEvents="none" style={styles.ambientLayer}><View style={styles.purpleGlow} /><View style={styles.tealGlow} /></View>
    <ScrollView
      style={styles.mainScroll}
      contentContainerStyle={styles.homeContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void loadData(); }} tintColor={colors.green} />}
    >
      <View style={styles.topBar}>
        <Pressable onPress={() => setActiveTab('home')} style={styles.topBrand}>
          <Image source={require('../../assets/images/icon.png')} style={styles.smallBrandMark} />
          <View><Text style={styles.brandName}>KipCash</Text><Text style={styles.brandCaption}>Your money workspace</Text></View>
        </Pressable>
        <Text style={styles.signedInText} numberOfLines={1}>{session.user.email}</Text>
      </View>
      {!!error && <Text style={styles.errorBanner}>{error}</Text>}
      {activeTab === 'home' && <DashboardScreen accounts={accounts} transactions={transactions} monthSummary={monthSummary} loading={loading} />}
      {activeTab === 'accounts' && <AccountsScreen userId={session.user.id} accounts={accounts} transactions={transactions} loading={loading} onSaved={onSaved} />}
      {activeTab === 'transactions' && <TransactionsScreen userId={session.user.id} accounts={accounts} onSaved={onSaved} onOpenAccounts={() => setActiveTab('accounts')} />}
      {activeTab === 'categories' && <CategoriesScreen userId={session.user.id} categories={categories} loading={loading} onSaved={onSaved} />}
      {activeTab === 'payees' && <PayeesScreen userId={session.user.id} payees={payees} categories={categories} loading={loading} onSaved={onSaved} />}
    </ScrollView>
    <BottomTabBar activeTab={activeTab} onChange={setActiveTab} onProfilePress={() => setProfileMenuOpen(true)} />
    <ProfileDrawer open={profileMenuOpen} name={profileName} email={session.user.email ?? ''} onClose={() => setProfileMenuOpen(false)} onNavigate={setActiveTab} onSignOut={onSignOut} />
  </SafeAreaView>;
}
