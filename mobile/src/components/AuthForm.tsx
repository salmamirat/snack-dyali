import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Eye, EyeOff, Sandwich } from "lucide-react-native";
import { login, register, DEMO_EMAIL, DEMO_PASSWORD } from "../services/auth";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const isLogin = mode === "login";
  const [name, setName] = useState("");
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(isLogin ? (params.email || DEMO_EMAIL) : "");
  const [password, setPassword] = useState(isLogin && !params.email ? DEMO_PASSWORD : "");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!isLogin && password !== confirm) {
      Alert.alert("Erreur", "Les mots de passe ne correspondent pas.");
      return;
    }
    setLoading(true);
    try {
      if (isLogin) {
        await login(email, password);
        router.replace("/" as any);
      } else {
        await register(name, email, password);
        Alert.alert("Compte créé", "Votre compte a été créé. Vous pouvez maintenant vous connecter.", [{ text: "Se connecter", onPress: () => router.replace({ pathname: "/login", params: { email } } as any) }]);
      }
    } catch (e: any) {
      Alert.alert(isLogin ? "Erreur" : "Inscription", e?.message || "Une erreur est survenue.", [{ text: "OK" }]);
    } finally {
      setLoading(false);
    }
  };

  const passwordField = (
    label: string,
    value: string,
    setValue: (v: string) => void,
    show: boolean,
    setShow: (v: boolean) => void,
    placeholder: string
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label} <Text style={styles.required}>*</Text></Text>
      <View style={styles.passwordRow}>
        <TextInput
          style={styles.passwordInput}
          placeholder={placeholder}
          placeholderTextColor="#9a9a9a"
          value={value}
          onChangeText={setValue}
          secureTextEntry={!show}
          autoCapitalize="none"
        />
        <TouchableOpacity style={styles.eyeBtn} onPress={() => setShow(!show)}>
          {show ? <EyeOff size={20} color="#5f5e5e" /> : <Eye size={20} color="#5f5e5e" />}
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.logo}><Sandwich size={40} color="#ffffff" /></View>
        <Text style={styles.appName}>Snack Dyali</Text>
        <Text style={styles.title}>{isLogin ? "Connexion" : "Créer un compte"}</Text>
        <Text style={styles.subtitle}>
          {isLogin ? "Connecte-toi pour gérer ton menu." : "Crée ton compte pour gérer ton menu."}
        </Text>

        <View style={styles.card}>
          {!isLogin && (
            <View style={styles.field}>
              <Text style={styles.label}>Nom <Text style={styles.required}>*</Text></Text>
              <TextInput style={styles.input} placeholder="Ton nom" placeholderTextColor="#9a9a9a"
                value={name} onChangeText={setName} autoCapitalize="words" />
            </View>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>Email <Text style={styles.required}>*</Text></Text>
            <TextInput style={styles.input} placeholder="exemple@email.com" placeholderTextColor="#9a9a9a"
              value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          </View>

          {passwordField("Mot de passe", password, setPassword, showPassword, setShowPassword, "Ton mot de passe")}
          {!isLogin && passwordField("Confirmer le mot de passe", confirm, setConfirm, showConfirm, setShowConfirm, "Répète ton mot de passe")}

          <TouchableOpacity style={styles.btn} onPress={submit} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> :
              <Text style={styles.btnText}>{isLogin ? "Se connecter" : "S'inscrire"}</Text>}
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={() => router.replace((isLogin ? "/register" : "/login") as any)}>
          <Text style={styles.link}>
            {isLogin ? "Pas de compte ? S'inscrire" : "Déjà un compte ? Se connecter"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9f9f9" },
  scroll: { flexGrow: 1, padding: 24, justifyContent: "center" },
  logo: { width: 76, height: 76, borderRadius: 24, backgroundColor: "#ff8c42", alignItems: "center", justifyContent: "center", alignSelf: "center" },
  appName: { fontSize: 26, fontWeight: "700", color: "#9b4500", textAlign: "center", marginTop: 4 },
  title: { fontSize: 20, fontWeight: "700", color: "#1a1c1c", textAlign: "center", marginTop: 16 },
  subtitle: { fontSize: 14, color: "#5f5e5e", textAlign: "center", marginTop: 4, marginBottom: 20 },
  card: { backgroundColor: "#ffffff", borderRadius: 16, padding: 20, marginBottom: 20, elevation: 1, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
  field: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: "600", color: "#1a1c1c", marginBottom: 6 },
  required: { color: "#ba1a1a", fontWeight: "700" },
  input: { backgroundColor: "#f9f9f9", borderWidth: 1, borderColor: "#e2e2e2", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16, color: "#1a1c1c" },
  passwordRow: { flexDirection: "row", alignItems: "center", backgroundColor: "#f9f9f9", borderWidth: 1, borderColor: "#e2e2e2", borderRadius: 10 },
  passwordInput: { flex: 1, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16, color: "#1a1c1c" },
  eyeBtn: { paddingHorizontal: 14, paddingVertical: 10 },
  btn: { backgroundColor: "#ff8c42", padding: 15, borderRadius: 10, alignItems: "center", marginTop: 4 },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  link: { color: "#9b4500", textAlign: "center", fontSize: 15, fontWeight: "600" },
  demo: { color: "#5f5e5e", textAlign: "center", fontSize: 13, marginTop: 16 },
});
