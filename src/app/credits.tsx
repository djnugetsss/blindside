import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Link, Text, TopBar } from '@/components/ui';
import { colors, space } from '@/theme';

const CC_BY = 'https://creativecommons.org/licenses/by/4.0/';

/** Attribution required by the CC BY 4.0 data licenses. */
export default function Credits() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
    <View style={{ paddingHorizontal: space.lg }}><TopBar title="Credits" /></View>
    <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.md }}>
      <Text variant="heading">Basketball stats</Text>
      <Link url="https://github.com/sportsdataverse/sportsdataverse-data">Data: SportsDataverse (sportsdataverse.org), CC BY 4.0</Link>
      <Text variant="heading">Football stats</Text>
      <Link url="https://github.com/nflverse/nflverse-data">Data: nflverse, CC BY 4.0</Link>
      <Text variant="heading">License</Text>
      <Link url={CC_BY}>Creative Commons Attribution 4.0</Link>
      <Text muted>
        Changes made: seasons and players were selected, box scores were averaged, old team codes were
        corrected, and scores and prices were added. The data is provided as is, without warranties.
      </Text>
      <Text muted>
        blindside is an independent game. It is not affiliated with or endorsed by any league, team,
        player or data provider.
      </Text>
    </ScrollView>
    </SafeAreaView>
  );
}
