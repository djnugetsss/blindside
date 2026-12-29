import { dayNumber, localDateKey, msUntilTomorrow } from '../date';

// `npm test` runs this file again in time zones with awkward clock changes.
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

it(`rolls over exactly once a day for three years in ${zone}`, () => {
  const lengths = new Set<number>();
  for (let i = 0; i < 1096; i++) {
    const noon = new Date(2026, 11, 28 + i, 12);
    const date = localDateKey(noon);
    const midnight = new Date(noon.getTime() + msUntilTomorrow(noon));
    expect(localDateKey(new Date(midnight.getTime() - 1))).toBe(date);
    expect(dayNumber(localDateKey(midnight))).toBe(dayNumber(date) + 1);
    lengths.add(Math.round((msUntilTomorrow(midnight) / 3_600_000) * 2) / 2);
  }
  // Proves the clock really changed in this zone, so the check above means something.
  if (process.env.EXPECT_DST) expect(lengths.size).toBe(3);
});
