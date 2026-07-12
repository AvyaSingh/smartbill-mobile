import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SecureStore from 'expo-secure-store';
import { ApiError, getMe } from './src/api';
import type { AuthResponse, User } from './src/types';
import { LoginScreen } from './src/screens/LoginScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { colors } from './src/theme';

const TOKEN_KEY = 'smartbill_mobile_jwt';

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    setToken(null);
    setUser(null);
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const savedToken = await SecureStore.getItemAsync(TOKEN_KEY);
      if (!savedToken) {
        if (active) setLoading(false);
        return;
      }
      try {
        const savedUser = await getMe(savedToken);
        if (active) {
          setToken(savedToken);
          setUser(savedUser);
        }
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.code === 'SUBSCRIPTION_EXPIRED')) {
          await SecureStore.deleteItemAsync(TOKEN_KEY);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const handleLogin = async (auth: AuthResponse) => {
    await SecureStore.setItemAsync(TOKEN_KEY, auth.accessToken);
    setToken(auth.accessToken);
    setUser(auth.user);
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={token ? 'dark' : 'light'} />
      {token && user ? (
        <DashboardScreen token={token} user={user} onLogout={logout} />
      ) : (
        <LoginScreen onLogin={handleLogin} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
});
