#!/usr/bin/env python3
"""Builds src/data/{nba,nfl}.json from openly licensed sources.

  python3 -I scripts/import_data.py CACHE_DIR

NBA: SportsDataverse espn_nba_player_boxscores (CC BY 4.0; upstream ESPN).
     Averages are computed from regular-season box scores, then every row is
     checked against espn_nba_player_season_stats. Rows that disagree are dropped.
NFL: nflverse stats_player regular-season files (CC BY 4.0). PPR is recomputed
     from the raw stats and must equal nflverse's fantasy_points_ppr.

The daily seed picks from this data: any added, removed or rescored row changes puzzles.
"""
import collections, csv, json, os, random, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SDV = 'https://github.com/sportsdataverse/sportsdataverse-data/releases/download/'
NFLV = 'https://github.com/nflverse/nflverse-data/releases/download/stats_player/'
NBA_SEASONS = range(2002, 2023)   # later seasons mostly lack exact PG/SG/SF/PF/C labels
NFL_SEASONS = range(1999, 2026)   # completed seasons only
NBA_POS = ('PG', 'SG', 'SF', 'PF', 'C')
NBA_PER_POS = 32                  # per season and position, by minutes per game
NFL_PER_POS = {'QB': 30, 'RB': 48, 'WR': 64, 'TE': 32}  # per season, by PPR
MIN_SCORE = {'nba': 10, 'nfl': 45}  # must stay above the app's benchwarmer scores

# nflverse labels old seasons with the franchise's current code: (code, first season there, earlier code)
NFL_MOVES = {'LAC': (2017, 'SD'), 'LV': (2020, 'OAK'), 'LA': (2016, 'STL')}


def nfl_team(code, season):
    first, earlier = NFL_MOVES.get(code, (0, code))
    return code if season >= first else earlier


def rows(cache, url):
    path = os.path.join(cache, url.rsplit('/', 1)[1])
    if not os.path.exists(path):
        subprocess.run(['curl', '-sfL', '--retry', '4', '-o', path + '.part', url], check=True)
        os.rename(path + '.part', path)
    with open(path, encoding='utf-8', newline='') as f:
        yield from csv.DictReader(f)


def num(v):
    return float(v) if v not in ('', 'NA', None) else 0.0


def r1(x):
    return int(x * 10 + 0.5 + 1e-9) / 10


def nba(cache):
    out, dropped = [], collections.Counter()
    cols = {'pts': 'points', 'reb': 'rebounds', 'ast': 'assists', 'stl': 'steals', 'blk': 'blocks'}
    names = {'pts': 'avgPoints', 'reb': 'avgRebounds', 'ast': 'avgAssists', 'stl': 'avgSteals', 'blk': 'avgBlocks'}
    for y in NBA_SEASONS:
        agg, team_games, seen = {}, collections.defaultdict(set), set()
        box = [r for r in rows(cache, f'{SDV}espn_nba_player_boxscores/player_box_{y}.csv') if r['season_type'] == '2']
        for r in box:
            team_games[r['team_id']].add(r['game_id'])
        for r in sorted(box, key=lambda r: r['game_date']):
            key = (r['game_id'], r['athlete_id'])
            # All-Star "teams" only have a game or two
            if num(r['minutes']) <= 0 or len(team_games[r['team_id']]) < 40 or key in seen:
                continue
            seen.add(key)
            p = agg.setdefault(r['athlete_id'], dict(name=r['athlete_display_name'], pos=set(), teams=[], gp=0, min=0.0, **{k: 0.0 for k in cols}))
            p['pos'].add(r['athlete_position_abbreviation'])
            p['gp'] += 1
            p['min'] += num(r['minutes'])
            if r['team_abbreviation'] not in p['teams']:
                p['teams'].append(r['team_abbreviation'])
            for k, c in cols.items():
                p[k] += num(r[c])
        official = collections.defaultdict(lambda: collections.defaultdict(list))
        for r in rows(cache, f'{SDV}espn_nba_player_season_stats/player_season_stats_{y}.csv'):
            if r['category'] == 'averages':
                official[r['athlete_id']][r['stat_name']].append(num(r['value']))
        by_pos = collections.defaultdict(list)
        for aid, p in agg.items():
            if len(p['pos']) != 1 or not p['pos'] <= set(NBA_POS):
                dropped['position not exact'] += p['gp'] >= 50
                continue
            if p['gp'] < 50:
                continue
            s = {k: r1(p[k] / p['gp']) for k in cols}
            off = official.get(aid)
            if not off or not off['avgPoints']:
                dropped['no official averages'] += 1
                continue
            if any(min(abs(s[k] - v) for v in off[names[k]] or [99]) > 0.11 for k in cols):
                dropped['disagrees with official averages'] += 1
                continue
            pos = next(iter(p['pos']))
            score = r1(s['pts'] + 1.2 * s['reb'] + 1.5 * s['ast'] + 3 * s['stl'] + 3 * s['blk'])
            if score < MIN_SCORE['nba']:
                continue
            by_pos[pos].append((p['min'] / p['gp'], dict(
                id=f'nba-{aid}-{y}', playerId=aid, name=p['name'], team='/'.join(p['teams']),
                season=f'{y - 1}-{y % 100:02d}', pos=pos, games=p['gp'], stats=s, score=score)))
        for pos in NBA_POS:
            best = sorted(by_pos[pos], key=lambda t: (-t[0], t[1]['id']))[:NBA_PER_POS]
            out += sorted((c for _, c in best), key=lambda c: c['id'])
    return out, dropped


def nfl(cache):
    out, dropped = [], collections.Counter()
    for y in NFL_SEASONS:
        by_pos = collections.defaultdict(list)
        for r in rows(cache, f'{NFLV}stats_player_reg_{y}.csv'):
            pos = r['position']
            if pos not in NFL_PER_POS or num(r['games']) < 10:
                continue
            g = lambda c: num(r[c])
            ppr = (g('passing_yards') / 25 + 4 * g('passing_tds') - 2 * g('passing_interceptions')
                   + (g('rushing_yards') + g('receiving_yards')) / 10
                   + 6 * (g('rushing_tds') + g('receiving_tds') + g('special_teams_tds')) + g('receptions')
                   + 2 * (g('passing_2pt_conversions') + g('rushing_2pt_conversions') + g('receiving_2pt_conversions'))
                   - 2 * (g('sack_fumbles_lost') + g('rushing_fumbles_lost') + g('receiving_fumbles_lost')))
            if abs(ppr - g('fantasy_points_ppr')) > 0.06:
                dropped['PPR mismatch'] += 1
                continue
            if ppr < MIN_SCORE['nfl']:
                continue
            s = dict(passYds=g('passing_yards'), passTd=g('passing_tds'), int=g('passing_interceptions'),
                     rushYds=g('rushing_yards'), rushTd=g('rushing_tds'), rec=g('receptions'),
                     recYds=g('receiving_yards'), recTd=g('receiving_tds'))
            # 'games' counts only games with a recorded stat, so the app doesn't show it for NFL
            by_pos[pos].append(dict(
                id=f"nfl-{r['player_id']}-{y}", playerId=r['player_id'], name=r['player_display_name'],
                team=nfl_team(r['recent_team'], y), season=str(y), pos=pos, games=int(g('games')),
                stats={k: int(v) for k, v in s.items()}, score=r1(g('fantasy_points_ppr'))))
        for pos, n in NFL_PER_POS.items():
            best = sorted(by_pos[pos], key=lambda c: (-c['score'], c['id']))[:n]
            out += sorted(best, key=lambda c: c['id'])
    return out, dropped


def main():
    cache = sys.argv[1]
    os.makedirs(cache, exist_ok=True)
    for name, build in (('nba', nba), ('nfl', nfl)):
        data, dropped = build(cache)
        assert len(data) >= 100 and len({c['id'] for c in data}) == len(data)
        path = os.path.join(ROOT, 'src', 'data', name + '.json')
        with open(path, 'w', encoding='utf-8') as f:
            f.write('[\n' + ',\n'.join(json.dumps(c, ensure_ascii=False, separators=(',', ':')) for c in data) + '\n]\n')
        print(name, len(data), 'rows', os.path.getsize(path) // 1024, 'KB; dropped', dict(dropped))
        print('  per position', dict(collections.Counter(c['pos'] for c in data)))
        for pos in dict.fromkeys(c['pos'] for c in data):
            v = sorted(c['score'] for c in data if c['pos'] == pos)
            print('  ', pos, 'score min/median/max', v[0], v[len(v) // 2], v[-1])
        print('  spot-check sample:')
        for c in random.Random(7).sample(data, 10):
            print('   ', c['name'], c['season'], c['team'], c['pos'], c['games'], c['stats'], c['score'])


main()
