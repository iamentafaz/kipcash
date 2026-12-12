import type { ComponentProps } from 'react';
import { Text, TextInput, View } from 'react-native';
import { colors, styles } from '../lib/theme';

export function Field({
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
