import { StyleSheet, View } from 'react-native';

import { scoringRule, statLine } from '@/game/stats';
import type { Card, Sport } from '@/game/types';
import { colors, radius, space, stroke } from '@/theme';

import { MysteryBar, Text, useScreenSize } from './ui';

export function PlayerCard({ card, sport }: { card: Card; sport: Sport }) {
  const compact = useScreenSize() === 'compact';
  const [lead, ...rest] = statLine(card);
  const rows = [rest.slice(0, 2), rest.slice(2, 4)].filter((r) => r.length);

  return (
    <View style={styles.card}>
      <View style={[styles.band, compact && styles.bandCompact]}>
        <View style={styles.top}>
          <Text variant="title">{card.pos}</Text>
          <View style={styles.price}><Text variant="title" style={styles.priceText}>${card.price}</Text></View>
        </View>
        <MysteryBar fill />
      </View>
      <View style={[styles.body, compact && styles.bodyCompact]}>
        <View accessible style={styles.lead}>
          <Text variant="hero" numberOfLines={1} adjustsFontSizeToFit>{lead.value}</Text>
          <Text variant="label" muted>
            {lead.label}{sport === 'nba' ? ` per game, ${card.games} games` : ', full season'}
          </Text>
        </View>
        <View style={[styles.grid, compact && styles.gridCompact]}>
          {rows.map((row, i) => (
            <View key={i} style={styles.row}>
              {row.map((s) => (
                <View key={s.label} accessible style={styles.cell}>
                  <Text variant="title">{s.value}</Text>
                  <Text variant="caption" muted>{s.label}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
        <Text variant="caption" muted style={styles.rule}>Score = {scoringRule(card.pos)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: stroke.thin, borderColor: colors.border, overflow: 'hidden' },
  band: { backgroundColor: colors.primary, paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.sm },
  bandCompact: { paddingVertical: space.sm, gap: 6 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  price: { backgroundColor: colors.text, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 2 },
  priceText: { color: colors.surface },
  body: { flex: 1, paddingHorizontal: space.lg, paddingVertical: space.md },
  bodyCompact: { paddingVertical: space.sm },
  lead: { flex: 1, justifyContent: 'center' },
  grid: { borderTopWidth: stroke.thin, borderBottomWidth: stroke.thin, borderColor: colors.border, paddingVertical: space.md, gap: space.md },
  gridCompact: { paddingVertical: space.sm, gap: space.xs },
  row: { flexDirection: 'row' },
  cell: { flex: 1 },
  rule: { paddingTop: space.sm },
});
