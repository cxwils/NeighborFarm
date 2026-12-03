import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '@/lib/theme';
import { SearchProvider } from '@/state/search';

export default function RootLayout() {
  return (
    <SearchProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.primary,
          headerStyle: { backgroundColor: colors.surface },
          headerTitleStyle: { color: colors.text },
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Farms' }} />
        <Stack.Screen
          name="filters"
          // 'modal' instead of 'formSheet': the native sheet could leave the map unable to
          // receive touches after closing ("Ended a touch event which was not counted").
          options={{ title: 'Filter by food', presentation: 'modal', headerShown: false }}
        />
        <Stack.Screen name="location" options={{ title: 'Where should we look?', presentation: 'modal' }} />
        <Stack.Screen name="farm/[id]" options={{ title: '' }} />
        <Stack.Screen name="privacy" options={{ title: 'Privacy' }} />
      </Stack>
    </SearchProvider>
  );
}
