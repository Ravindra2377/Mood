import { StyleSheet, View, type ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useEntriesStore } from '@/store/entriesStore';
import { colors, fonts, getMoodTheme, radii } from '@/theme';
import { selectionHaptic } from '@/utils/haptics';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

function tabIcon(focusedName: IconName, unfocusedName: IconName) {
  return ({
    color,
    focused,
    size,
  }: {
    color: ColorValue;
    focused: boolean;
    size: number;
  }) => (
    <Ionicons
      name={focused ? focusedName : unfocusedName}
      size={size}
      color={typeof color === 'string' ? color : colors.inkSubtle}
    />
  );
}

export default function TabsLayout() {
  const activeThemeMood = useEntriesStore((state) => state.activeThemeMood);
  const theme = getMoodTheme(activeThemeMood);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: colors.inkSubtle,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 68,
          paddingTop: 6,
          paddingBottom: 10,
        },
        tabBarLabelStyle: {
          fontFamily: fonts.bodySemiBold,
          fontSize: 11,
        },
      }}
      screenListeners={{
        tabPress: () => {
          selectionHaptic();
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: tabIcon('sunny', 'sunny-outline'),
        }}
      />
      <Tabs.Screen
        name="journal"
        options={{
          title: 'Journal',
          tabBarIcon: tabIcon('book', 'book-outline'),
        }}
      />
      <Tabs.Screen
        name="unwind"
        options={{
          title: 'Unwind',
          tabBarIcon: ({ focused }) => (
            <View
              style={[
                styles.unwindCenterPill,
                {
                  backgroundColor: focused ? theme.accent : theme.accentSoft,
                },
              ]}
            >
              <Ionicons
                name={focused ? 'leaf' : 'leaf-outline'}
                size={20}
                color={focused ? '#FFFFFF' : theme.accent}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          tabBarIcon: tabIcon('calendar', 'calendar-outline'),
        }}
      />
      <Tabs.Screen
        name="insights"
        options={{
          title: 'Insights',
          tabBarIcon: tabIcon('sparkles', 'sparkles-outline'),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  unwindCenterPill: {
    width: 40,
    height: 28,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
