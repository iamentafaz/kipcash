import { Pressable, Text, View } from 'react-native';
import { styles } from '../lib/theme';
import type { MobileTab } from '../lib/types';

const tabs: MobileTab[] = ['home', 'accounts', 'transactions'];
const labels: Record<MobileTab, string> = { home: 'Home', accounts: 'Accounts', transactions: 'Transactions', categories: 'Categories', payees: 'Payees' };
const icons: Record<MobileTab, string> = { home: '⌂', accounts: '▤', transactions: '↕', categories: '◈', payees: '◎' };

export function BottomTabBar({ activeTab, onChange, onProfilePress }: { activeTab: MobileTab; onChange: (tab: MobileTab) => void; onProfilePress: () => void }) {
  return <View style={styles.tabBar}>
    {tabs.map((tab) => <Pressable
      key={tab}
      accessibilityRole="button"
      accessibilityState={{ selected: activeTab === tab }}
      onPress={() => onChange(tab)}
      style={styles.tabButton}
    >
      <Text style={[styles.tabIcon, activeTab === tab && styles.tabSelected]}>{icons[tab]}</Text>
      <Text numberOfLines={1} style={[styles.tabLabel, activeTab === tab && styles.tabSelected]}>{labels[tab]}</Text>
    </Pressable>)}
    <Pressable accessibilityRole="button" onPress={onProfilePress} style={styles.tabButton}>
      <Text style={styles.tabIcon}>●</Text>
      <Text numberOfLines={1} style={styles.tabLabel}>Profile</Text>
    </Pressable>
  </View>;
}
