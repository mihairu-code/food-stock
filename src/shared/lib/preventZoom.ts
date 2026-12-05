/** Дополняет viewport в index.html и touch-action в стилях там, где они не справляются. */
export function preventZoom(): void {
  const cancel = (event: Event) => event.preventDefault()

  // iOS не слушает user-scalable=no; щипок приходит отдельными событиями Safari.
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(type, cancel, { passive: false })
  }

  // Трекпад: щипок — это колесо с зажатым Ctrl.
  document.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey) event.preventDefault()
    },
    { passive: false },
  )
}
