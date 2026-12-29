import type { PlayerSeason, Sport } from '@/game/types';

import nba from './nba.json';
import nfl from './nfl.json';

export const POOLS = { nba, nfl } as unknown as Record<Sport, PlayerSeason[]>;
