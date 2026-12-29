export type Sport = 'nba' | 'nfl';
export type NbaPosition = 'PG' | 'SG' | 'SF' | 'PF' | 'C';
export type NflPosition = 'QB' | 'RB' | 'WR' | 'TE';
export type Position = NbaPosition | NflPosition;

/** One real player-season, as written by scripts/import_data.py. */
export type PlayerSeason = {
  id: string;
  playerId: string;
  name: string;
  team: string;
  season: string;
  pos: Position;
  games: number;
  stats: Record<string, number>;
  /** Basketball: weighted per-game score. Football: season PPR total. */
  score: number;
};

export type Card = PlayerSeason & { price: number };

export type Decision = 'draft' | 'pass';

/** Everything needed to resume or show a day's attempt. Cards are stored so app updates can't change it. */
export type Game = {
  sport: Sport;
  date: string;
  cards: Card[];
  decisions: Decision[];
};
