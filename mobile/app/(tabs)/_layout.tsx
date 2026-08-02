import { Tabs } from 'expo-router';
import CustomTabBar from '../../src/components/CustomTabBar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'PORTFOLIO',
        }}
      />
      <Tabs.Screen
        name="summary"
        options={{
          title: 'SUMMARY',
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: 'ADD TX',
        }}
      />
    </Tabs>
  );
}

