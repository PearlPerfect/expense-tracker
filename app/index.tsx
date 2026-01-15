import { Redirect, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/firebase/config';
import { ActivityIndicator, View } from 'react-native';
import { colors } from '@/constants/colors';

export default function Index() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setLoading(false);
      
      if (user) {
        if (user.emailVerified) {
          router.replace('/(tabs)');
        } else {
          router.replace({
            pathname: '/(auth)/verify-email',
            params: { email: user.email }
          });
        }
      } else {
        router.replace('/(auth)/login');
      }
    });

    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: '-center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return null;
}