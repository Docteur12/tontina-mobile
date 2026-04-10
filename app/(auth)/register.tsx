import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ScrollView, ActivityIndicator, Alert,
} from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/constants/colors";
import { apiFetch } from "@/lib/api";
import { useAuthStore, AuthUser } from "@/store/auth";

export default function RegisterScreen() {
  const router     = useRouter();
  const setSession = useAuthStore((s) => s.setSession);

  const [name,     setName]     = useState("");
  const [email,    setEmail]    = useState("");
  const [phone,    setPhone]    = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);

  async function handleRegister() {
    if (!name || !email || !password) {
      Alert.alert("Champs requis", "Nom, email et mot de passe sont obligatoires.");
      return;
    }
    setLoading(true);
    try {
      const data = await apiFetch<{ user: AuthUser; token: string }>(
        "/api/auth/mobile/register",
        { method: "POST", body: JSON.stringify({ name, email, phone, password }) }
      );
      await setSession(data.user, data.token);
    } catch (err: any) {
      Alert.alert("Erreur", err.message ?? "Impossible de créer le compte");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoBox}>
              <Text style={styles.logoIcon}>✨</Text>
            </View>
            <Text style={styles.title}>Créer un compte</Text>
            <Text style={styles.subtitle}>Rejoignez la tontine numérique du Cameroun</Text>
          </View>

          {/* Formulaire */}
          <View style={styles.form}>
            <Field label="Nom complet" value={name} onChangeText={setName} placeholder="Jean Dupont" />
            <Field label="Email" value={email} onChangeText={setEmail} placeholder="vous@email.com"
              keyboardType="email-address" autoCapitalize="none" />
            <Field label="Téléphone (optionnel)" value={phone} onChangeText={setPhone}
              placeholder="+237 6XX XXX XXX" keyboardType="phone-pad" />
            <Field label="Mot de passe" value={password} onChangeText={setPassword}
              placeholder="••••••••" secureTextEntry />

            <TouchableOpacity
              style={[styles.btn, loading && { opacity: 0.7 }]}
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.btnText}>Créer mon compte</Text>
              }
            </TouchableOpacity>
          </View>

          {/* Lien vers login */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Déjà un compte ? </Text>
            <TouchableOpacity onPress={() => router.push("/(auth)/login")}>
              <Text style={styles.footerLink}>Se connecter</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({
  label, value, onChangeText, placeholder,
  keyboardType, autoCapitalize, secureTextEntry,
}: {
  label: string; value: string; onChangeText: (v: string) => void; placeholder: string;
  keyboardType?: any; autoCapitalize?: any; secureTextEntry?: boolean;
}) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize ?? "words"}
        secureTextEntry={secureTextEntry}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 40 },
  header:    { alignItems: "center", marginBottom: 36 },
  logoBox: {
    width: 72, height: 72, borderRadius: 20,
    backgroundColor: Colors.green,
    alignItems: "center", justifyContent: "center",
    marginBottom: 16,
    borderWidth: 2, borderColor: Colors.primary,
  },
  logoIcon: { fontSize: 36 },
  title:    { fontSize: 26, fontWeight: "900", color: Colors.text },
  subtitle: { fontSize: 14, color: Colors.textMuted, marginTop: 6, textAlign: "center" },
  form:     {},
  label:    { fontSize: 13, fontWeight: "700", color: Colors.textLight, marginBottom: 6 },
  input: {
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: "rgba(184,134,11,0.2)",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: Colors.text,
  },
  btn: {
    marginTop: 8,
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
  },
  btnText:    { color: "#fff", fontWeight: "800", fontSize: 16 },
  footer:     { flexDirection: "row", justifyContent: "center", marginTop: 28 },
  footerText: { color: Colors.textMuted, fontSize: 14 },
  footerLink: { color: Colors.primary, fontWeight: "700", fontSize: 14 },
});
