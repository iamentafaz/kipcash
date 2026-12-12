import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Dimensions, Modal, Pressable, Text, View } from 'react-native';
import { styles } from '../lib/theme';
import type { MobileTab } from '../lib/types';

const drawerWidth = Math.min(Dimensions.get('window').width * 0.86, 360);

export function ProfileDrawer({ open, name, email, onClose, onNavigate, onSignOut }: {
  open: boolean;
  name: string;
  email: string;
  onClose: () => void;
  onNavigate: (tab: Extract<MobileTab, 'categories' | 'payees'>) => void;
  onSignOut: () => void;
}) {
  const [rendered, setRendered] = useState(false);
  const translateX = useRef(new Animated.Value(-drawerWidth)).current;

  useEffect(() => {
    if (open) {
      if (!rendered) {
        setRendered(true);
        translateX.setValue(-drawerWidth);
        requestAnimationFrame(() => Animated.timing(translateX, { toValue: 0, duration: 230, useNativeDriver: true }).start());
      }
      return;
    }
    if (rendered) {
      Animated.timing(translateX, { toValue: -drawerWidth, duration: 180, useNativeDriver: true }).start(() => setRendered(false));
    }
  }, [open, rendered, translateX]);

  const confirmSignOut = () => Alert.alert(
    'Log out?',
    'Are you sure you want to log out of KipCash?',
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: onSignOut },
    ],
    { cancelable: true },
  );

  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'U';

  return <Modal visible={rendered} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
    <View style={styles.drawerOverlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={onClose} style={styles.drawerBackdrop} />
      <Animated.View style={[styles.drawerPanel, { width: drawerWidth, transform: [{ translateX }] }]}>
        <View style={styles.drawerHeader}>
          <View style={styles.drawerAvatar}><Text style={styles.drawerAvatarText}>{initials}</Text></View>
          <Text style={styles.drawerDisplayName} numberOfLines={2}>{name}</Text>
          <Text style={styles.drawerEmail} numberOfLines={2}>{email}</Text>
        </View>
        <Text style={styles.drawerSectionLabel}>MANAGE</Text>
        <Pressable style={styles.drawerMenuItem} onPress={() => { onClose(); onNavigate('categories'); }}><Text style={styles.drawerMenuIcon}>◈</Text><Text style={styles.drawerMenuText}>Categories</Text></Pressable>
        <Pressable style={styles.drawerMenuItem} onPress={() => { onClose(); onNavigate('payees'); }}><Text style={styles.drawerMenuIcon}>◎</Text><Text style={styles.drawerMenuText}>Payees</Text></Pressable>
        <View style={styles.drawerFooter}>
          <Pressable accessibilityRole="button" onPress={confirmSignOut} style={styles.drawerLogoutButton}><Text style={styles.drawerLogoutText}>Log out</Text></Pressable>
        </View>
      </Animated.View>
    </View>
  </Modal>;
}
