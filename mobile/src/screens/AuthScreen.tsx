import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, ErrorMessage, Field } from "../components/ui";
import { supabase } from "../services/supabase";
import { colors, spacing } from "../theme/tokens";

export function AuthScreen() {
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit() {
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = signup
        ? await supabase.auth.signUp({ email: email.trim(), password })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (result.error) throw result.error;
      if (signup && !result.data.session) {
        setNotice("If the account can be created, check your email for a confirmation link, then sign in.");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>CLOSET INTELLIGENCE</Text>
        <Text style={styles.hero}>Your wardrobe.{"\n"}Understood.</Text>
        <Text style={styles.intro}>A thoughtful space for the pieces you already own.</Text>
        <View style={styles.form}>
          <Text style={styles.heading}>{signup ? "Create your account" : "Welcome back"}</Text>
          <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
          {!!error && <ErrorMessage>{error}</ErrorMessage>}
          {!!notice && <Text style={styles.notice}>{notice}</Text>}
          <Button title={busy ? "Please wait..." : signup ? "Create account" : "Sign in"} onPress={submit} disabled={busy} />
          <Button
            title={signup ? "Already have an account? Sign in" : "New here? Create an account"}
            secondary
            disabled={busy}
            onPress={() => { setSignup(!signup); setError(""); setNotice(""); }}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, padding: spacing.lg, justifyContent: "center", gap: spacing.md },
  eyebrow: { color: colors.accent, fontSize: 11, letterSpacing: 2, fontWeight: "700" },
  hero: { color: colors.text, fontSize: 42, lineHeight: 50, fontFamily: Platform.OS === "ios" ? "Georgia" : "serif" },
  intro: { color: colors.secondary, fontSize: 16, lineHeight: 24 },
  form: { marginTop: spacing.lg, gap: spacing.md },
  heading: { color: colors.text, fontSize: 22, fontWeight: "600" },
  notice: { color: colors.sage, fontSize: 14, lineHeight: 20 },
});
