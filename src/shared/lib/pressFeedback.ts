/** Safari показывает :active, только если на странице кто-то слушает касания. */
export function enablePressFeedback(): void {
  document.addEventListener('touchstart', () => {}, { passive: true })
}
