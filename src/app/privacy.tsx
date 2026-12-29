import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Link, Text, TopBar } from '@/components/ui';
import { PRIVACY, PRIVACY_DATE } from '@/content/privacy';
import { PRIVACY_URL, SUPPORT_URL } from '@/links';
import { colors, space } from '@/theme';

/** The full policy is in the app, so it can be read offline. */
export default function Privacy() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingHorizontal: space.lg }}><TopBar title="Privacy" /></View>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
        {PRIVACY.map(({ title, text }) => (
          <View key={title} style={{ gap: space.xs }}>
            <Text variant="heading" accessibilityRole="header">{title}</Text>
            <Text>{text}</Text>
          </View>
        ))}
        {!!PRIVACY_URL && <Link url={PRIVACY_URL}>Privacy policy on the web</Link>}
        {!!SUPPORT_URL && <Link url={SUPPORT_URL}>Contact and support</Link>}
        <Text variant="caption" muted>Last updated {PRIVACY_DATE}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
