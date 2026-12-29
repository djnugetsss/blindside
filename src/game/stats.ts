import type { PlayerSeason } from './types';

export type StatLine = { label: string; value: string }[];

const LABELS: Record<string, string> = {
  pts: 'PTS', reb: 'REB', ast: 'AST', stl: 'STL', blk: 'BLK',
  passYds: 'PASS YDS', passTd: 'PASS TD', int: 'INT',
  rushYds: 'RUSH YDS', rushTd: 'RUSH TD', rec: 'REC', recYds: 'REC YDS', recTd: 'REC TD',
};

const KEYS: Record<PlayerSeason['pos'], string[]> = {
  PG: ['pts', 'reb', 'ast', 'stl', 'blk'],
  SG: ['pts', 'reb', 'ast', 'stl', 'blk'],
  SF: ['pts', 'reb', 'ast', 'stl', 'blk'],
  PF: ['pts', 'reb', 'ast', 'stl', 'blk'],
  C: ['pts', 'reb', 'ast', 'stl', 'blk'],
  QB: ['passYds', 'passTd', 'int', 'rushYds', 'rushTd'],
  RB: ['rushYds', 'rushTd', 'rec', 'recYds', 'recTd'],
  WR: ['recYds', 'recTd', 'rec', 'rushYds', 'rushTd'],
  TE: ['recYds', 'recTd', 'rec'],
};

export function statLine(player: PlayerSeason): StatLine {
  const isNba = 'pts' in player.stats;
  return KEYS[player.pos].map((key) => ({
    label: LABELS[key],
    value: isNba
      ? player.stats[key].toFixed(1)
      : String(player.stats[key]).replace(/\B(?=(\d{3})+(?!\d))/g, ','),
  }));
}

/** The scoring rule in the card's own labels, so players can judge value from the stat line. */
export function scoringRule(pos: PlayerSeason['pos']): string {
  // Non-breaking spaces keep each term on one line.
  return RULES[pos].map((term) => term.replace(/ /g, '\u00a0')).join(' + ');
}

const BASKETBALL = ['PTS', '1.2 REB', '1.5 AST', '3 STL', '3 BLK'];
const RULES: Record<PlayerSeason['pos'], string[]> = {
  PG: BASKETBALL, SG: BASKETBALL, SF: BASKETBALL, PF: BASKETBALL, C: BASKETBALL,
  QB: ['PASS YDS ÷ 25', '4 PASS TD − 2 INT', 'RUSH YDS ÷ 10', '6 RUSH TD'],
  RB: ['All YDS ÷ 10', '6 per TD', '1 per REC'],
  WR: ['All YDS ÷ 10', '6 per TD', '1 per REC'],
  TE: ['REC YDS ÷ 10', '6 REC TD', 'REC'],
};
