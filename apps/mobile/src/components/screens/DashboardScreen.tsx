import { ActivityIndicator, Text, View } from 'react-native';
import { balanceFor, money, readableType } from '../../lib/finance';
import { colors, styles } from '../../lib/theme';
import type { Account, Transaction } from '../../lib/types';

type CurrencyTotals = Array<[string, { income: number; expenses: number }]>

export function DashboardScreen({ accounts, transactions, monthSummary, loading }: {
  accounts: Account[];
  transactions: Transaction[];
  monthSummary: CurrencyTotals;
  loading: boolean;
}) {
  return <>
    <View style={styles.welcomeBlock}>
      <Text style={styles.eyebrow}>OVERVIEW</Text>
      <Text style={styles.homeTitle}>Your money, at a glance.</Text>
      <Text style={styles.authSubtitle}>A quick look at your accounts and this month.</Text>
    </View>
    <View style={styles.dashboardSummary}>
      <SummaryCard title="Spent this month" values={monthSummary.map(([currency, value]) => ({ currency, amount: value.expenses }))} />
      <SummaryCard title="Income this month" values={monthSummary.map(([currency, value]) => ({ currency, amount: value.income }))} positive />
      <View style={styles.summaryCard}><Text style={styles.summaryLabel}>Active accounts</Text><Text style={styles.summaryValue}>{accounts.length}</Text><Text style={styles.summaryHint}>Ready for entries</Text></View>
    </View>
    <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Accounts</Text><Text style={styles.sectionMeta}>{accounts.length} active</Text></View>
    {loading ? <View style={styles.loadingCard}><ActivityIndicator color={colors.green} /></View> : accounts.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No accounts yet</Text><Text style={styles.emptyBody}>Your accounts will appear here once you add one from the Accounts tab.</Text></View> : <View style={styles.listCard}>{accounts.map((account, index) => <AccountRow key={account.id} account={account} balance={balanceFor(account, transactions)} last={index === accounts.length - 1} />)}</View>}
    <View style={[styles.sectionHeading, styles.activityHeading]}><Text style={styles.sectionTitle}>Recent activity</Text><Text style={styles.sectionMeta}>Latest 5</Text></View>
    {loading ? <View style={styles.loadingCard}><ActivityIndicator color={colors.green} /></View> : transactions.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>Nothing to show yet</Text><Text style={styles.emptyBody}>Your recent income, expenses, transfers, and refunds will show here.</Text></View> : <View style={styles.listCard}>{transactions.slice(0, 5).map((transaction, index) => <TransactionRow key={transaction.id} transaction={transaction} last={index === Math.min(transactions.length, 5) - 1} />)}</View>}
  </>;
}

function SummaryCard({ title, values, positive = false }: { title: string; values: Array<{ currency: string; amount: number }>; positive?: boolean }) {
  const rows = values.length ? values.slice(0, 2) : [{ currency: 'INR', amount: 0 }];
  return <View style={styles.summaryCard}>
    <Text style={styles.summaryLabel}>{title}</Text>
    {rows.map(({ currency, amount }) => <Text key={currency} numberOfLines={1} style={[styles.summaryAmount, positive && styles.summaryPositive]}>{money(amount, currency)}</Text>)}
    {values.length > 2 && <Text style={styles.summaryHint}>+ {values.length - 2} currencies</Text>}
  </View>;
}

export function AccountRow({ account, balance, last }: { account: Account; balance: number; last: boolean }) {
  return <View style={[styles.accountRow, !last && styles.rowDivider]}><View style={styles.accountIcon}><Text style={styles.accountIconText}>{account.name.trim().charAt(0).toUpperCase() || 'A'}</Text></View><View style={styles.accountInfo}><Text style={styles.accountName} numberOfLines={1}>{account.name}</Text><Text style={styles.accountType}>{account.type.replace('_', ' ')}</Text></View><Text style={styles.amountText}>{money(balance, account.currency)}</Text></View>;
}

function TransactionRow({ transaction, last }: { transaction: Transaction; last: boolean }) {
  const isOutflow = transaction.type === 'expense' || transaction.type === 'transfer';
  const title = transaction.payee || transaction.description || readableType(transaction.type);
  return <View style={[styles.transactionRow, !last && styles.rowDivider]}><View style={[styles.transactionIcon, isOutflow && styles.outflowIcon]}><Text style={[styles.transactionIconText, isOutflow && styles.outflowIconText]}>{isOutflow ? '−' : '+'}</Text></View><View style={styles.accountInfo}><Text style={styles.accountName} numberOfLines={1}>{title}</Text><Text style={styles.accountType}>{readableType(transaction.type)} · {transaction.occurred_at}</Text></View><Text style={[styles.amountText, isOutflow && styles.outflowAmount]}>{isOutflow ? '−' : '+'}{money(Number(transaction.amount), transaction.currency)}</Text></View>;
}
