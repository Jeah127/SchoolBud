import { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { auth } from '@/src/services/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { ThemeProvider } from '@/src/services/context/ThemeContext'; // <-- Inimport ang global theme context

export default function RootLayout() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === 'guest';

    // Kung may naka-login na user at nandun siya sa login/register, i-diretso sa home tabs
    if (user && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [user, loading, segments]);

  return (
    // Binalot natin ang buong app sa ThemeProvider para gumana ang dark mode sa kahit anong screen
    <ThemeProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="guest/login" />
        <Stack.Screen name="guest/register" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
      </Stack>
    </ThemeProvider>
  );
}