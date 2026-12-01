import type { MessageKey } from '@aurarisk/shared';
import { Tabs } from 'expo-router';
import { useT } from '../../i18n';

const TABS: { name: string; title: MessageKey }[] = [
  { name: 'index', title: 'mobile.tabRisk' },
  { name: 'map', title: 'mobile.tabMap' },
  { name: 'report', title: 'mobile.tabReport' },
  { name: 'alerts', title: 'mobile.tabAlerts' },
  { name: 'settings', title: 'mobile.tabSettings' },
];

export default function TabsLayout() {
  const { t } = useT();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#0b5cad',
        // Text-only tabs: no icons.
        tabBarIconStyle: { display: 'none' },
        tabBarLabelStyle: { fontSize: 14, fontWeight: '600' },
        tabBarLabelPosition: 'below-icon',
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{ title: t(tab.title) }}
        />
      ))}
    </Tabs>
  );
}
