/** Vibration API есть только на Android; на iPhone функция ничего не делает. */
const PATTERNS = {
  pick: 12,
  move: 6,
  drop: [8, 40, 10],
  /** Строку утянули за порог удаления. */
  arm: 10,
} satisfies Record<string, number | number[]>

export type Haptic = keyof typeof PATTERNS

export function haptic(kind: Haptic): void {
  // Без жеста пользователя браузер вибрацию запрещает и пишет об этом в консоль.
  if (typeof navigator.vibrate !== 'function' || !navigator.userActivation?.hasBeenActive) return
  navigator.vibrate(PATTERNS[kind])
}
