import { View, Text, StyleSheet, useColorScheme } from 'react-native';

export default function PlaceholderScreen() {
  const isDarkMode = useColorScheme() === 'dark';
  return (
    <View style={[styles.container, isDarkMode ? styles.darkContainer : styles.lightContainer]}>
      <Text style={[styles.text, isDarkMode ? styles.darkText : styles.lightText]}>Screen Name</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  lightContainer: { backgroundColor: '#ffffff' },
  darkContainer: { backgroundColor: '#121212' },
  text: { fontSize: 24, fontWeight: 'bold' },
  lightText: { color: '#000000' },
  darkText: { color: '#ffffff' },
});