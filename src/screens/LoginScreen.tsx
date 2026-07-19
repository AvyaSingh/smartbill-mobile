import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, useWindowDimensions, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError, requestOtp, verifyOtp } from '../api';
import { BrandLogo } from '../components/BrandLogo';
import { colors } from '../theme';
import type { AuthResponse } from '../types';

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const normalize = (value: string) => value.includes('@') ? value.trim().toLowerCase() : value.replace(/\D/g, '').slice(-10);

export function LoginScreen({ onLogin }: { onLogin: (auth: AuthResponse) => Promise<void> }) {
  const { width } = useWindowDimensions();
  const tablet = width >= 768;
  const [step, setStep] = useState<'identifier' | 'otp'>('identifier');
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [developmentOtp, setDevelopmentOtp] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(120);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const otpRef = useRef<TextInput>(null);

  useEffect(() => {
    if (step !== 'otp' || seconds <= 0) return;
    const timer = setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(timer);
  }, [step, seconds]);

  const sendOtp = async () => {
    const value = normalize(identifier);
    if (!(isEmail(value) || /^\d{10}$/.test(value))) {
      setError('Valid 10 digit mobile number ya email enter karein.');
      return;
    }
    setBusy(true); setError('');
    try {
      const result = await requestOtp(value);
      setIdentifier(value); setDevelopmentOtp(result?.developmentOtp ?? null);
      setOtp(''); setSeconds(120); setStep('otp');
      setTimeout(() => otpRef.current?.focus(), 150);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'OTP send nahi ho saka.');
    } finally { setBusy(false); }
  };

  const submitOtp = async () => {
    if (otp.length < 4) { setError('Verification code enter karein.'); return; }
    setBusy(true); setError('');
    try { await onLogin(await verifyOtp(normalize(identifier), otp)); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Sign in nahi ho saka.'); }
    finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.page, tablet && styles.pageTablet]} keyboardShouldPersistTaps="handled">
          {tablet && (
            <View style={styles.hero}>
              <BrandLogo />
              <Text style={styles.heroTitle}>Your Business,{`\n`}Simplified.</Text>
              <Text style={styles.heroCopy}>Billing, inventory, purchases, reports aur accounting—sab ek hi jagah.</Text>
              <View style={styles.moduleGrid}>
                {['Billing', 'Inventory', 'Purchases', 'Reports'].map((item) => <View key={item} style={styles.modulePill}><Text style={styles.moduleText}>{item}</Text></View>)}
              </View>
            </View>
          )}
          <View style={[styles.card, tablet && styles.cardTablet]}>
            {!tablet && <View style={styles.mobileBrand}><BrandLogo /></View>}
            <Text style={styles.title}>{step === 'identifier' ? 'Welcome Back!' : 'Verify OTP'}</Text>
            <Text style={styles.subtitle}>{step === 'identifier' ? 'Login to your SmartBill account' : `Code ${identifier} par bheja gaya hai`}</Text>

            {step === 'identifier' ? (
              <>
                <Text style={styles.label}>Mobile Number or Email</Text>
                <TextInput style={styles.input} value={identifier} onChangeText={setIdentifier} placeholder="9876543210 or name@email.com" placeholderTextColor="#98A2B3" autoCapitalize="none" keyboardType="email-address" returnKeyType="send" onSubmitEditing={sendOtp} />
              </>
            ) : (
              <>
                <Text style={styles.label}>Verification Code</Text>
                <TextInput ref={otpRef} style={[styles.input, styles.otpInput]} value={otp} onChangeText={(v) => setOtp(v.replace(/\D/g, '').slice(0, 8))} placeholder="• • • • • •" placeholderTextColor="#98A2B3" keyboardType="number-pad" maxLength={8} />
                {developmentOtp && (
                  <Pressable style={styles.devOtp} onPress={() => setOtp(developmentOtp)}>
                    <Text style={styles.devLabel}>DEVELOPMENT OTP</Text><Text style={styles.devCode}>{developmentOtp}</Text><Text style={styles.devHint}>Tap to fill</Text>
                  </Pressable>
                )}
              </>
            )}
            {!!error && <Text style={styles.error}>{error}</Text>}
            <Pressable disabled={busy} onPress={step === 'identifier' ? sendOtp : submitOtp} style={({ pressed }) => [styles.button, (pressed || busy) && styles.buttonPressed]}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{step === 'identifier' ? 'Send OTP' : 'Verify & Login'}</Text>}
            </Pressable>
            {step === 'otp' && (
              <View style={styles.otpFooter}>
                <Pressable onPress={() => { setStep('identifier'); setError(''); }}><Text style={styles.link}>Change account</Text></Pressable>
                <Pressable disabled={seconds > 0 || busy} onPress={sendOtp}><Text style={[styles.link, seconds > 0 && styles.disabled]}>{seconds > 0 ? `Resend in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : 'Resend OTP'}</Text></Pressable>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.primaryDark }, flex: { flex: 1 },
  page: { flexGrow: 1, justifyContent: 'center', padding: 20, backgroundColor: colors.canvas },
  pageTablet: { flexDirection: 'row', alignItems: 'center', gap: 48, paddingHorizontal: '8%', backgroundColor: '#F4F6FF' },
  hero: { flex: 1, maxWidth: 520 }, heroTitle: { marginTop: 50, fontSize: 48, lineHeight: 56, fontWeight: '900', color: colors.navy },
  heroCopy: { marginTop: 18, color: colors.muted, fontSize: 18, lineHeight: 28, maxWidth: 460 },
  moduleGrid: { marginTop: 32, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, modulePill: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, backgroundColor: '#fff' }, moduleText: { color: colors.primaryDark, fontWeight: '700' },
  card: { width: '100%', maxWidth: 440, alignSelf: 'center', backgroundColor: '#fff', borderRadius: 28, padding: 24, shadowColor: '#18234A', shadowOpacity: .12, shadowRadius: 28, elevation: 8 },
  cardTablet: { flex: 1, padding: 38, maxWidth: 480 }, mobileBrand: { alignItems: 'center', marginBottom: 40 },
  title: { fontSize: 28, fontWeight: '800', color: colors.navy }, subtitle: { marginTop: 8, marginBottom: 30, color: colors.muted, lineHeight: 21 },
  label: { color: colors.navy, fontWeight: '700', fontSize: 13, marginBottom: 9 }, input: { height: 56, borderWidth: 1, borderColor: '#D7DDEA', borderRadius: 13, paddingHorizontal: 16, color: colors.navy, backgroundColor: '#FAFBFD', fontSize: 16 }, otpInput: { textAlign: 'center', fontSize: 23, letterSpacing: 8, fontWeight: '700' },
  devOtp: { marginTop: 14, padding: 15, borderRadius: 13, backgroundColor: '#FFF8DC', borderWidth: 1, borderColor: '#F5D66B', alignItems: 'center' }, devLabel: { color: '#876700', fontSize: 10, fontWeight: '800', letterSpacing: 1.5 }, devCode: { color: '#594600', fontSize: 25, fontWeight: '900', letterSpacing: 6, marginTop: 4 }, devHint: { color: '#876700', fontSize: 11, marginTop: 2 },
  error: { color: colors.danger, marginTop: 13, lineHeight: 19 }, button: { height: 56, marginTop: 22, borderRadius: 13, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, buttonPressed: { opacity: .75 }, buttonText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  otpFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 }, link: { color: colors.primary, fontWeight: '700', fontSize: 13 }, disabled: { color: colors.muted },
});
