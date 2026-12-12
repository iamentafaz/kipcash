import { ActivityIndicator, StatusBar, Text, View } from 'react-native';
import { colors, styles } from '../lib/theme';

export function LoadingScreen({ label }: { label: string }) {
  return (
    <View style={styles.centered}>
      <StatusBar barStyle="light-content" />
      <ActivityIndicator color={colors.green} size="large" />
      <Text style={styles.loadingLabel}>{label}</Text>
    </View>
  );
}
