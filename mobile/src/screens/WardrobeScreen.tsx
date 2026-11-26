import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Button, ErrorMessage, Field } from "../components/ui";
import { useWardrobe } from "../hooks/useWardrobe";
import { supabase } from "../services/supabase";
import { colors, spacing } from "../theme/tokens";
import { categories, type Category, type ClothingItem, type ItemInput } from "../types/api";

function priceToPaise(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) throw new Error("Enter a valid price in rupees (up to two decimal places).");
  const [whole, fraction = ""] = trimmed.split(".");
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(paise) || paise > 2_147_483_647) throw new Error("Price is too large.");
  return paise;
}

function ItemEditor({
  item,
  busy,
  onClose,
  onSave,
}: {
  item: ClothingItem | null;
  busy: boolean;
  onClose: () => void;
  onSave: (item: ItemInput) => Promise<void>;
}) {
  const [name, setName] = useState(item?.name ?? "");
  const [category, setCategory] = useState<Category>(item?.category ?? "topwear");
  const [color, setColor] = useState(item?.color ?? "");
  const [fabric, setFabric] = useState(item?.fabric ?? "");
  const [occasion, setOccasion] = useState(item?.occasion ?? "");
  const [price, setPrice] = useState(item?.price_paise == null ? "" : (item.price_paise / 100).toFixed(2));
  const [error, setError] = useState("");

  async function submit() {
    try {
      if (!name.trim()) throw new Error("Give this piece a name.");
      if (name.trim().length > 100 || color.trim().length > 50 || fabric.trim().length > 100 || occasion.trim().length > 100) {
        throw new Error("A field is too long. Use at most 50 characters for colour and 100 for other fields.");
      }
      setError("");
      await onSave({
        name: name.trim(), category, color: color.trim() || null, fabric: fabric.trim() || null,
        occasion: occasion.trim() || null, price_paise: priceToPaise(price),
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save this piece.");
    }
  }

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.editor} keyboardShouldPersistTaps="handled">
          <Text style={styles.eyebrow}>YOUR WARDROBE</Text>
          <Text style={styles.title}>{item ? "Edit piece" : "Add a piece"}</Text>
          <Text style={styles.caption}>The details make it yours.</Text>
          <Field label="Name" value={name} onChangeText={setName} />
          <Text style={styles.label}>Category</Text>
          <View style={styles.chips}>
            {categories.map(([value, label]) => (
              <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: category === value }} onPress={() => setCategory(value)} style={[styles.chip, category === value && styles.chipSelected]}>
                <Text style={[styles.chipText, category === value && styles.chipTextSelected]}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <Field label="Colour (optional)" value={color} onChangeText={setColor} />
          <Field label="Fabric (optional)" value={fabric} onChangeText={setFabric} />
          <Field label="Occasion (optional)" value={occasion} onChangeText={setOccasion} />
          <Field label="Price in ₹ (optional)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
          {!!error && <ErrorMessage>{error}</ErrorMessage>}
          <Button title={busy ? "Saving..." : "Save piece"} onPress={submit} disabled={busy} />
          <Button title="Cancel" secondary onPress={onClose} disabled={busy} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function WardrobeScreen({ userId }: { userId: string }) {
  const { items, save, remove } = useWardrobe(userId);
  const [editing, setEditing] = useState<ClothingItem | null | undefined>(undefined);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  async function signOut() {
    setSigningOut(true);
    setSignOutError("");
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (caught) {
      setSignOutError(caught instanceof Error ? caught.message : "Could not sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  function confirmDelete(item: ClothingItem) {
    Alert.alert("Remove this piece?", `"${item.name}" will be removed from your wardrobe.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove", style: "destructive", onPress: () => {
          remove.mutate(item.id, {
            onError: (error) => Alert.alert("Could not remove piece", error.message),
          });
        },
      },
    ]);
  }

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>CLOSET INTELLIGENCE</Text>
        <Text style={styles.title}>My wardrobe</Text>
        <Text style={styles.caption}>A little more clarity, one piece at a time.</Text>
        <Button title="+ Add a piece" onPress={() => setEditing(null)} />
        {items.isPending && <Text style={styles.caption}>Loading your wardrobe...</Text>}
        {items.isError && (
          <View style={styles.section}>
            <ErrorMessage>{items.error.message}</ErrorMessage>
            <Button title="Try again" secondary onPress={() => { void items.refetch(); }} />
          </View>
        )}
        {items.isSuccess && items.data.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>A wardrobe begins with one piece.</Text>
            <Text style={styles.caption}>Add something you love to start your collection.</Text>
          </View>
        )}
        {items.data?.map((item) => (
          <View key={item.id} style={styles.card}>
            <Text style={styles.category}>{categories.find(([value]) => value === item.category)?.[1] ?? item.category}</Text>
            <Text style={styles.itemName}>{item.name}</Text>
            <Text style={styles.caption}>{[item.color, item.fabric, item.occasion].filter(Boolean).join(" · ") || "No details added yet"}</Text>
            {item.price_paise != null && <Text style={styles.caption}>₹{(item.price_paise / 100).toFixed(2)}</Text>}
            <View style={styles.actions}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${item.name}`} onPress={() => setEditing(item)}><Text style={styles.action}>Edit</Text></Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${item.name}`} disabled={remove.isPending} onPress={() => confirmDelete(item)}><Text style={styles.action}>Remove</Text></Pressable>
            </View>
          </View>
        ))}
        {!!signOutError && <ErrorMessage>{signOutError}</ErrorMessage>}
        <Button title={signingOut ? "Signing out..." : "Sign out"} onPress={signOut} secondary disabled={signingOut} />
      </ScrollView>
      {editing !== undefined && (
        <ItemEditor
          item={editing}
          busy={save.isPending}
          onClose={() => setEditing(undefined)}
          onSave={async (item) => {
            await save.mutateAsync({ id: editing?.id, item });
            setEditing(undefined);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  editor: { padding: spacing.lg, paddingTop: spacing.xl, gap: spacing.md, paddingBottom: spacing.xl },
  eyebrow: { color: colors.accent, fontSize: 11, letterSpacing: 2, fontWeight: "700" },
  title: { color: colors.text, fontSize: 38, fontFamily: Platform.OS === "ios" ? "Georgia" : "serif" },
  caption: { color: colors.secondary, fontSize: 14, lineHeight: 21 },
  section: { gap: spacing.sm },
  empty: { backgroundColor: colors.card, padding: spacing.lg, gap: spacing.sm, marginVertical: spacing.md },
  emptyTitle: { color: colors.text, fontSize: 21, lineHeight: 28, fontFamily: Platform.OS === "ios" ? "Georgia" : "serif" },
  card: { backgroundColor: colors.card, padding: spacing.md, gap: spacing.xs, borderWidth: 1, borderColor: colors.border },
  category: { color: colors.sage, fontSize: 11, textTransform: "uppercase", letterSpacing: 1, fontWeight: "700" },
  itemName: { color: colors.text, fontSize: 21, fontFamily: Platform.OS === "ios" ? "Georgia" : "serif" },
  actions: { flexDirection: "row", gap: spacing.lg, marginTop: spacing.sm },
  action: { color: colors.accent, fontWeight: "600", paddingVertical: spacing.xs },
  label: { color: colors.secondary, fontSize: 13, fontWeight: "600" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  chip: { borderWidth: 1, borderColor: colors.border, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 20 },
  chipSelected: { backgroundColor: colors.text, borderColor: colors.text },
  chipText: { color: colors.text, fontSize: 13 },
  chipTextSelected: { color: colors.white },
});
