import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SecureStore from 'expo-secure-store';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import { ApiError, getMe } from './src/api';
import type { AuthResponse, User } from './src/types';
import { LoginScreen } from './src/screens/LoginScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { colors } from './src/theme';
import { darkPalette, ThemeProvider } from './src/ThemeContext';

const TOKEN_KEY = 'smartbill_mobile_jwt';
const DARK_MODE_KEY = 'smartbill_mobile_dark_mode';

const readToken = async () => {
  if (typeof SecureStore.getItemAsync !== 'function') return null;
  try { return await SecureStore.getItemAsync(TOKEN_KEY); } catch { return null; }
};

const saveToken = async (token: string) => {
  if (typeof SecureStore.setItemAsync !== 'function') return;
  try { await SecureStore.setItemAsync(TOKEN_KEY, token); } catch { /* Session still works in memory. */ }
};

const removeToken = async () => {
  if (typeof SecureStore.deleteItemAsync !== 'function') return;
  try { await SecureStore.deleteItemAsync(TOKEN_KEY); } catch { /* Local state is already cleared. */ }
};

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkModeState] = useState(false);

  const logout = useCallback(async () => {
    setToken(null);
    setUser(null);
    await removeToken();
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [savedToken, savedTheme] = await Promise.all([
          readToken(),
          typeof SecureStore.getItemAsync === 'function' ? SecureStore.getItemAsync(DARK_MODE_KEY).catch(() => null) : Promise.resolve(null),
        ]);
        if (active) setDarkModeState(savedTheme === 'true');
        if (!savedToken) return;
        const savedUser = await getMe(savedToken);
        if (active) {
          setToken(savedToken);
          setUser(savedUser);
        }
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.code === 'SUBSCRIPTION_EXPIRED')) {
          await removeToken();
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const handleLogin = async (auth: AuthResponse) => {
    await saveToken(auth.accessToken);
    setToken(auth.accessToken);
    setUser(auth.user);
  };

  const setDarkMode = useCallback((enabled: boolean) => {
    setDarkModeState(enabled);
    if (typeof SecureStore.setItemAsync === 'function') void SecureStore.setItemAsync(DARK_MODE_KEY, String(enabled)).catch(() => undefined);
  }, []);

  if (loading) {
    return (
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <View style={[styles.loader, darkMode && { backgroundColor: darkPalette.canvas }]}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <ThemeProvider value={{ isDark: darkMode, setDarkMode }}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <StatusBar style={token ? (darkMode ? 'light' : 'dark') : 'light'} animated />
        {token && user ? (
          <DashboardScreen token={token} user={user} onUserUpdated={setUser} onLogout={logout} />
        ) : (
          <LoginScreen onLogin={handleLogin} />
        )}
      </SafeAreaProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
});
