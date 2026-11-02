import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import { Pressable, useColorScheme } from 'react-native';

export default function TabsLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  
  // הגדרת משתנים לצבעי הרקע והטקסט לפי מצב המכשיר
  const isDark = colorScheme === 'dark';
  const backgroundColor = isDark ? '#121212' : '#ffffff';
  const textColor = isDark ? '#ffffff' : '#000000';

  return (
    <Tabs screenOptions={{
      headerShown: true,
      
      // עיצוב תפריט הטאבים למטה
      tabBarStyle: {
        backgroundColor: backgroundColor,
        borderTopColor: isDark ? '#333333' : '#e0e0e0', // קו הפרדה עדין
      },
      tabBarActiveTintColor: textColor,
      tabBarInactiveTintColor: isDark ? '#888888' : '#666666',

      // עיצוב הכותרת העליונה
      headerStyle: {
        backgroundColor: backgroundColor,
        shadowColor: 'transparent', // מסיר את הצללית למראה נקי
        elevation: 0, // מסיר צללית באנדרואיד
      },
      headerTintColor: textColor, // צבע הטקסט של הכותרת
      
      headerRight: () => (
        <Pressable onPress={() => router.push('/settings')} style={{ marginRight: 15 }}>
          <Ionicons name="settings-outline" size={24} color={textColor} />
        </Pressable>
      )
    }}>
      <Tabs.Screen 
        name="index" 
        options={{ 
          title: 'Alarm',
          tabBarIcon: ({ color }) => <Ionicons name="alarm-outline" size={24} color={color as string} />
        }} 
      />
      <Tabs.Screen 
        name="timer" 
        options={{ 
          title: 'Timer',
          tabBarIcon: ({ color }) => <Ionicons name="timer-outline" size={24} color={color as string} />
        }} 
      />
      <Tabs.Screen 
        name="stopwatch" 
        options={{ 
          title: 'Stopwatch',
          tabBarIcon: ({ color }) => <Ionicons name="stopwatch-outline" size={24} color={color as string} />
        }} 
      />
      <Tabs.Screen 
        name="world-clock" 
        options={{ 
          title: 'World Clock',
          tabBarIcon: ({ color }) => <Ionicons name="globe-outline" size={24} color={color as string} />
        }} 
      />
    </Tabs>
  );
}