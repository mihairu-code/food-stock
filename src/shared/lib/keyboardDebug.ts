/**
 * ВРЕМЕННО, для проверки на телефоне (задача 14): панель с числами экрана и клавиатуры
 * поверх приложения. Видна везде, кроме рабочего адреса и localhost — на превью ветки
 * в Vercel и на dev-сервере, открытом с телефона по адресу в сети. Убрать перед слиянием.
 */
const PRODUCTION_HOSTS = ['stockki.vercel.app', 'localhost', '127.0.0.1']

export function showKeyboardDebug(): void {
  if (PRODUCTION_HOSTS.includes(location.hostname)) return
  const panel = document.createElement('pre')
  panel.style.cssText =
    'position:fixed;top:env(safe-area-inset-top,0);left:0;z-index:2147483647;margin:0;padding:4px 6px;' +
    'font:11px/1.3 ui-monospace,monospace;background:rgb(0 0 0/0.7);color:#7CFC9A;pointer-events:none;white-space:pre'
  const probe = document.createElement('div')
  probe.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none'
  document.body.append(probe, panel)

  const keyboard = (navigator as Navigator & { virtualKeyboard?: { overlaysContent: boolean; boundingRect: DOMRect } })
    .virtualKeyboard
  const root = document.documentElement
  let last = ''
  requestAnimationFrame(function draw() {
    // Панель — над открытой модальной шторкой: dialog в верхнем слое закрыл бы её.
    const host = document.querySelector('dialog[open]') ?? document.body
    if (panel.parentElement !== host) host.append(panel)
    const viewport = window.visualViewport
    const frame = probe.getBoundingClientRect()
    const sheet = document.querySelector('dialog.sheet[open]')?.getBoundingClientRect()
    const active = document.activeElement
    const text = [
      `layout ${Math.round(frame.height)} top ${Math.round(frame.top)}`,
      `vv h ${Math.round(viewport?.height ?? 0)} off ${Math.round(viewport?.offsetTop ?? 0)} scrollY ${Math.round(scrollY)}`,
      `inset ${root.style.getPropertyValue('--keyboard-inset') || '-'} kb ${root.hasAttribute('data-keyboard')}`,
      keyboard
        ? `vk overlay ${keyboard.overlaysContent} h ${Math.round(keyboard.boundingRect.height)}`
        : 'vk —',
      `sheet ${sheet ? `${Math.round(sheet.top)}..${Math.round(sheet.bottom)}` : '—'}`,
      `focus ${active ? active.tagName.toLowerCase() + (active.id ? '#' + active.id : '') : '—'}`,
    ].join('\n')
    // Когда iPhone сдвигает экран, панель уезжает вместе со страницей — держим её в видимой части.
    panel.style.transform = `translateY(${Math.max(0, Math.round(viewport?.offsetTop ?? 0))}px)`
    if (text !== last) panel.textContent = last = text
    requestAnimationFrame(draw)
  })
}
