let canvas: HTMLCanvasElement | undefined

/**
 * Самый длинный из текстов (они идут от длинного к короткому), который целиком помещается
 * в `width` пикселей шрифтом `font` (как в CSS-свойстве font). Не помещается ни один —
 * последний, самый короткий.
 */
export function longestFittingText(texts: readonly string[], width: number, font: string): string {
  canvas ??= document.createElement('canvas')
  const context = canvas.getContext('2d')
  const shortest = texts[texts.length - 1] ?? ''
  if (!context) return shortest
  context.font = font
  return texts.find((text) => context.measureText(text).width <= width) ?? shortest
}
