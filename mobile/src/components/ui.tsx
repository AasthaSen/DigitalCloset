import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { colors, spacing } from "../theme/tokens";

export function Button({
  title,
  onPress,
  disabled = false,
  secondary = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, secondary && styles.secondaryButton, disabled && styles.disabled]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryText]}>{title}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  secureTextEntry,
  keyboardType,
  autoCapitalize = "sentences",
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: "default" | "email-address" | "decimal-pad";
  autoCapitalize?: "none" | "sentences";
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        placeholderTextColor={colors.secondary}
        style={styles.input}
      />
    </View>
  );
}

export function ErrorMessage({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="alert" style={styles.error}>{children}</Text>;
}

const styles = StyleSheet.create({
  button: { minHeight: 52, borderRadius: 4, backgroundColor: colors.accent, justifyContent: "center", alignItems: "center", paddingHorizontal: spacing.md },
  secondaryButton: { backgroundColor: "transparent", borderWidth: 1, borderColor: colors.border },
  disabled: { opacity: 0.55 },
  buttonText: { color: colors.white, fontSize: 15, fontWeight: "600" },
  secondaryText: { color: colors.text },
  field: { gap: spacing.xs },
  label: { color: colors.secondary, fontSize: 13, fontWeight: "600" },
  input: { borderWidth: 1, borderColor: colors.border, color: colors.text, borderRadius: 4, backgroundColor: colors.background, paddingHorizontal: 14, minHeight: 50, fontSize: 16 },
  error: { color: colors.danger, fontSize: 14, lineHeight: 20 },
});
