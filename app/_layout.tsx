import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Provider } from 'react-redux';
import { store } from '@/store/store';
import { useEffect, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '@/firebase/config';
import { ActivityIndicator, View, Text } from 'react-native';
import { colors } from '@/constants/colors';
import { verificationService } from '@/firebase/verificationService';

SplashScreen.preventAutoHideAsync();

function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log('AppContent: Initializing...');
    
    const unsubscribe = onAuthStateChanged(auth, 
      async (user) => {
        console.log('AppContent: Auth state changed, user:', user?.uid);
        setUser(user);
        setLoading(false);
        
        try {
          await SplashScreen.hideAsync();
          console.log('AppContent: Splash screen hidden');
        } catch (error) {
          console.error('AppContent: Error hiding splash screen:', error);
        }
      },
      (error) => {
        console.error('AppContent: Auth state change error:', error);
        setError('Authentication error: ' + error.message);
        setLoading(false);
        
        try {
          SplashScreen.hideAsync();
        } catch (e) {
          console.error('Error hiding splash screen on error:', e);
        }
      }
    );

    return unsubscribe;
  }, []);

  // Show loading indicator
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ marginTop: 16, color: colors.textSecondary }}>Initializing app...</Text>
      </View>
    );
  }

  // Show error
  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background, padding: 20 }}>
        <Text style={{ color: colors.error, fontSize: 18, marginBottom: 16, textAlign: 'center' }}>{error}</Text>
        <Text style={{ color: colors.textSecondary, textAlign: 'center', marginBottom: 24 }}>
          Please check your internet connection and try again.
        </Text>
        <TouchableOpacity 
          style={{ backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8 }}
          onPress={() => window.location.reload()}
        >
          <Text style={{ color: '#fff', fontWeight: '600' }}>Reload App</Text>
        </TouchableOpacity>
      </View>
    );
  }

  console.log('AppContent: Rendering Stack, user:', user ? 'exists' : 'null');
  
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {!user ? (
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      ) : (
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      )}
    </Stack>
  );
}

// Add TouchableOpacity import
import { TouchableOpacity } from 'react-native';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <Provider store={store}>
        <StatusBar style="auto" />
        <AppContent />
      </Provider>
    </SafeAreaProvider>
  );
}