import * as Haptics from 'expo-haptics';

const { ImpactFeedbackStyle: Impact, NotificationFeedbackType: Notice } = Haptics;

/** Haptics are a bonus: a phone without them, or with them off, must not cause an error. */
const quiet = (p: Promise<void>) => void p.catch(() => {});
const impact = (style: Haptics.ImpactFeedbackStyle) => quiet(Haptics.impactAsync(style));

export const haptics = {
  draft: () => impact(Impact.Medium),
  slam: () => impact(Impact.Heavy),
  pass: () => impact(Impact.Light),
  reveal: () => impact(Impact.Rigid),
  done: () => quiet(Haptics.notificationAsync(Notice.Success)),
};
