import { Tabs } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Platform, ActivityIndicator, View } from 'react-native';
import { auth } from '@/src/services/firebase';
import { useAppTheme } from '@/src/services/context/ThemeContext';

export default function TabLayout() {
  const [isGuest, setIsGuest] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);
  const { theme, isDarkMode } = useAppTheme(); 

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user:any) => {
      if (user) {
        setIsGuest(false); 
      } else {
        setIsGuest(true); 
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.bg }}>
        <ActivityIndicator size="small" color="#4F46E5" />
      </View>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#4F46E5', 
        tabBarInactiveTintColor: theme.textSub, 
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
          marginBottom: Platform.OS === 'ios' ? 0 : 4, // <-- Itinaas ang text nang kaunti sa Android
        },
        tabBarIconStyle: {
          marginTop: Platform.OS === 'ios' ? 0 : 2, // <-- Binigyan ng kaunting puwang sa itaas
        },
        tabBarStyle: {
          backgroundColor: theme.card, 
          // Idinagdag natin ang height para maging mas malaki ang safe zone sa ilalim
          height: Platform.OS === 'ios' ? 85 : 78, // <-- Ginawang 78 mula 70 para mas mataas ang tab bar
          paddingBottom: Platform.OS === 'ios' ? 25 : 18, // <-- Ginawang 18 mula 12 para lumayo sa soft keys ng phone
          paddingTop: 10,
          borderTopWidth: 1,
          borderTopColor: theme.border, 
          elevation: isDarkMode ? 0 : 2, 
          shadowOpacity: isDarkMode ? 0 : 0.05, 
        },
      }}>
      
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "home" : "home-outline"} color={color} size={22} />
          ),
        }}
      />

      <Tabs.Screen
        name="events"
        options={{
          title: 'Events',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "flash" : "flash-outline"} color={color} size={22} />
          ),
        }}
      />

      <Tabs.Screen
        name="schedule"
        options={{
          title: 'Schedule',
          href: isGuest ? null : '/schedule', 
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "calendar" : "calendar-outline"} color={color} size={22} />
          ),
        }}
      />

      <Tabs.Screen
        name="todo"
        options={{
          title: 'Tasks',
          href: isGuest ? null : '/todo',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "checkbox" : "checkbox-outline"} color={color} size={22} />
          ),
        }}
      />

      <Tabs.Screen
        name="Partner"
        options={{
          title: 'AI Reviewer',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "sparkles" : "sparkles-outline"} color={color} size={22} />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "person" : "person-outline"} color={color} size={22} />
          ),
        }}
      />
    </Tabs>
  );
}