# 0025. A koi pond as the default background, glass cards

**Status:** accepted · November 2026

## Context

Before the launch the app needs a face of its own. Lists and Home work well, but they
look like any tidy shopping list: a warm background and a dot grid. The author looked at
eight style concepts (section tiles, "Bento"; koi made of ASCII characters; other
layouts) and picked one: the current minimal look with pixel Japanese koi swimming
underneath.

Requirements:

- The layout and every feature of v1.5.1 stay: swipe, drag, plus and minus, the stock
  dot, "not only by colour", six accents, the minimal view.
- The background doesn't get in the way of reading: pale text keeps a 4.5:1 contrast in
  both themes.
- The background doesn't get in the way of touches and doesn't drain the battery.
- Whoever doesn't like the koi, or finds them distracting, can go back to the old look.

## Decision

- **Koi by default.** Five pixel koi of different breeds (kohaku, tancho, sanke, showa,
  ogon) swim slowly under the content, the way the dots used to sit there: the canvas is
  fixed to the screen and the content scrolls over it. Brightness is 65 % of the demo:
  the pond is visible but doesn't compete with the items. This is the app's new face, so
  everyone sees it from the first launch, not only those who find the setting.
- **The background is a choice, not a fixture.** In the settings, next to "Theme",
  there is "Background": koi, dots as in v1.5.1, or plain. The choice is kept on the
  device, like the theme, and is set by the script in `index.html` before the first
  paint, so the screen never flashes dots before the koi. Motion bothers some people,
  some save the battery of an old phone, some are simply used to the dots — everyone has
  an option.
- **Cards are translucent with any background.** `--paper` makes up 50 % of a card
  (`--glass`), with the background blurred underneath
  (`backdrop-filter: blur(14px) saturate(1.25)`). Cards look the same everywhere:
  otherwise there would be two styles to keep in order, and switching the background
  would change more than the background. With dots or plain the glass is barely
  noticeable, but it does no harm.
- **A halo, not more density.** Text directly on the background (header, summary,
  "New section", group labels, empty states, loading and welcome) sits on a halo of the
  background colour; text in a card sits on a halo of the empty card's colour. The halo
  is eight unblurred shadows shifted by 1px — a solid rim under the letters — and a soft
  glow beyond. Measured on the real pond raster, the soft glow from the demo was not
  enough: under the darkest koi pale text fell to 3.5:1 on a card and to 2:1 on the
  background. With the rim, letters stand on the background or card colour: `--muted`
  is at least 4.53:1 in the light theme and 6.8:1 in the dark one, accents at least
  5.2:1. Card density stays at 50 %, as the author chose.
- **Our own engine, no libraries.** `shared/lib/pond/koiPond.ts` holds the flock, the
  raster and the painting, with no React and no DOM; `runKoiPond.ts` runs the frames; the
  palette is the `--koi-*` tokens in `tokens.css`. The canvas is computed in 3 px cells and
  stretched by CSS without smoothing. Each koi's pattern is noise with its own seed; the
  seed is random per device and stored, so the koi are the same on every launch.
- **Saving the battery.** 30 frames a second; if a frame takes longer than 3 ms on
  average, 20. No frames on a hidden tab; with "Reduce motion", one still frame. With
  another background there is no canvas at all.
- **A low battery sends the koi away.** In the installed app (Home Screen, own window)
  there is no pond at all when the battery is at 20 % or less and not charging, or when
  power saving is on: the background is plain, as with "Plain", and no frames are
  computed. The background choice is not changed, and the koi come back once the
  battery does. A still frame was rejected: a frozen pond looks like a hung app. Only Chrome reports the battery (`navigator.getBattery`),
  Safari doesn't. But iPhone Low Power Mode and Chrome's Energy Saver cut browser frames
  to 30 a second: every half minute 30 frames are measured without painting (also while
  there is no pond), and a
  median of 26 ms or more means "saving power". The median, not the mean, so that a
  couple of long frames during loading don't stop the koi. In a browser tab the battery
  isn't checked: the author's call.
- **Koi after loading** (v1.8.2). While a loading screen is up (fridge, shelves, list)
  there is no pond and the background is plain: koi swimming around the loading picture
  looked like two screens at once. Each loading screen holds the pond
  (`shared/lib/pond/pondHold.ts`); when the last one goes, the pond fades in over 0.6 s
  and stays, even if something loads again later. The pond code isn't deferred: it's
  small, and nothing would flash anyway, since the `index.html` script already keeps
  the dots away before the koi.
- **Swipe and drag stay glass too.** The swipe buttons fill exactly the space the row
  moved out of and never slide under it, so the row needs no solid background. The
  strip's side spacing sits on the outer buttons, so the strip shrinks to zero with the
  row and no button edge sticks out during the bounce. The drag
  ghost is the same glass with a halo over the blurred rows.

## Consequences

- The 3 px koi pixel is an exception to "sizes in rem": it's the canvas raster, not
  layout.
- The blur under the cards is recomputed while a koi swims underneath. On a computer an
  engine frame takes under 1 ms; on a real iPhone 12 both the frame (3 ms) and the
  battery use over 10 minutes on Home still need checking. If it's costly, "Dots" is
  right there, and the frame budget drops the pond to 20 frames by itself.
- The "in stock" dot is now invisible in the light theme: its `--paper` ring would show
  through on a glass row. In the dark theme the green dot stays.
- Section tiles ("Bento") and the tip about them are not built; nor are the other
  concepts.
