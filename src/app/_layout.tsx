import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack>
      {/* מסתיר את הכותרת הכפולה של הסטאק כי לטאבים כבר יש כותרת משלהם */}
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      {/* מגדיר את מסך ההגדרות להיפתח מלמעלה */}
      <Stack.Screen name="settings" options={{ title: 'Settings', presentation: 'modal' }} />
    </Stack>
  );
}