import { View } from 'react-native';
import { Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useAppTheme } from '../constants/appTheme';
import SettingsOverlay from '../components/settings/SettingsOverlay';
import { useLanguagePref } from '../store/languageStore';

export default function RootLayout() {
  const { colors, isDark } = useAppTheme();
  // לא מציגים כלום עד שהשפה שנבחרה נטענה, כדי שלא יוצג לרגע טקסט בשפה הלא נכונה
  const { loaded } = useLanguagePref();

  // ערכת הנושא של הניווט בצבעי האפליקציה. בלי זה, בזמן המעברים בין מסכים
  // מוצג לרגע הרקע הלבן של ברירת המחדל
  const base = isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.chrome,
      text: colors.text,
      border: colors.chromeBorder,
      primary: colors.accent,
    },
  };

  if (!loaded) return null;

  return (
    <ThemeProvider value={navTheme}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <Stack
          screenOptions={{
            contentStyle: { backgroundColor: colors.background },
            headerStyle: { backgroundColor: colors.chrome },
            headerTintColor: colors.text,
            headerShadowVisible: false,
          }}
        >
          {/* לטאבים יש כותרת משלהם */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
        {/* מסך ההגדרות: שכבה מעל הכל, מחליקה מלמטה */}
        <SettingsOverlay />
      </View>
    </ThemeProvider>
  );
}
