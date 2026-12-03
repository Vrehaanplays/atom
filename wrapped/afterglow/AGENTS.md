# AFTERGLOW — design system spec for AI agents

Afterglow is a dark, grainy, light-leak **style** — a set of materials and a mood — that can be
applied to *any* app: neutral night ground under film grain, one dusty-pastel accent per screen,
ultra-wide heavy type, soft heat-map light pooling behind whatever matters, iridescent foil edges,
glow, and the occasional collectible object.

**It is a style, not a UI.** Afterglow was distilled from a year-in-review story experience, but
you must not turn every app into a story player with chips and tiles. When you skin an existing
app, keep *its* layout, components and personality and change only the materials (§0). The story
player, revisit tiles, chips and holo cards in §4–§5 are optional patterns for apps that genuinely
need them, not a template. It is written to be **used by an agent**:
every rule below is a decision, not a suggestion. If something is not specified, pick the option
that keeps a screen calm and lets one thing glow.

Files (load in this order):
```html
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Barlow+Condensed:ital,wght@0,500;0,600;0,700;1,700&family=Figtree:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="afterglow.css">
<script src="afterglow.js" defer></script>
<script type="module" src="afterglow-3d.js"></script>   <!-- only if you use .ag-object -->
```
`<body class="ag ag-grain-global">` — always. `tokens.json` mirrors every CSS variable.

---

## 0. Style transplant — what "Afterglow" actually is

### The mood (read this before any rule)
It is **late at night**. The screen is a photo of light in a dark room, shot on grainy film. Nothing
is lit evenly: light pools *behind* the one thing that matters and the edges fall away into
darkness. Colours are **dusty and analog**, never digital neon. Objects feel **precious and
tactile**, like foil, chrome or a holographic sticker you'd keep. Type is **loud but short**:
one wide, heavy line in a pastel accent, with quiet small text under it. Everything **drifts and
breathes**; things arrive with a spring. The voice is **wry, warm and second-person**.

### Keep vs change
When applying Afterglow to an app that already exists:

| keep (the app's UI) | change (the materials) |
|---|---|
| page structure, routes, layout grid, information density | ground → `--ag-ground` + global grain (`ag ag-grain-global` on body) |
| every component type: windows, cards, sidebars, lists, boards, decks, stickers | surfaces → dark glass (`rgba(30,30,33,.86)` + blur) with an **iridescent foil hairline** (conic `#a0a1f2→#e9d498→#cfe487→#8fc7f0→#ec9a8e`, masked to 1px) and a deep soft shadow |
| the app's personality: handwriting, doodles, mascots, stamps, jokes | handwriting and doodles are **written in light** (accent colour + `text-shadow` glow); stamps/badges become **holographic foil** (conic border, foil-gradient text) |
| copy and voice | headings → Archivo 125% / 800 / −.035em in the screen accent |
| interaction model | primary button → white pill; secondary → frosted pill (`rgba(255,255,255,.1)` + blur); kicker tags → boxed label |
| colour *meaning* (e.g. a colour per unit/topic) | remap each colour to its dusty pastel twin (`#ec9a8e #a0a1f2 #cfe487 #94d8e5 #dc7f8e #e9c46a`) |
| | big numbers → display type in accent with glow; count up on reveal |
| | light: one `data-ag-field` behind the focal element per view, edges masked to nothing (`mask: radial-gradient(closest-side,#000 62%,transparent)`) so it never shows a rectangle |
| | each route/screen picks ONE accent; tint the page with a faint wash of it from above |

Worked example: `../maths/afterglow-skin.css` + `../maths/skin.js` — the original app's
`app.js` is untouched; the skin only remaps tokens, restyles classes and adds light after each render.

Anti-patterns: replacing an app's home with chips + tiles + a banner; wrapping content in story
slides that the app never had; adding trading cards, keychains or "Most Likely To…" superlatives to
an app that has no recap moment; deleting the app's mascots or handwriting to look "on-brand".

---

## 1. The ten laws (break none)

1. **Ground is neutral.** Screens are `#111111` (`--ag-ground`; the grain layer lifts it to the measured #1f1f1f), chrome is `#000`, raised surfaces `#242424`. Never tint the background violet/blue as a "theme"; colour only arrives as *light* (fields, glows, objects).
2. **One accent per screen.** Pick `ag-accent-lilac | lime | coral` on the screen root. *All* text on that screen — headline, lede, list, numbers — is that accent. White text appears only on cards, buttons and stats on top of imagery.
3. **Grain over everything.** The global film-grain layer sits above text too. Never remove it. It is a normal-blend layer at `--ag-grain-opacity: .13` (measured to match the reference: σ≈4/255 on the ground); keep it between `.10` and `.16`.
   **Light is dusty, not neon.** Every ramp is sampled from film-like colours (olive, ochre, dusty rose, orchid, periwinkle, pastel cyan). Never hand-write pure RGB greens/blues/reds (`#00ff00`, `#3dbb4a`, `#4f63ee`) into a ramp or glow.
4. **Light is a heat map.** Glows are never a plain gradient. Use `Afterglow.field` (shader) whose ramp goes dark → red/violet → green → blue → white-hot core. Blur is part of the look.
5. **Type has two voices.** Headlines: Archivo at `font-stretch:125%`, weight 800, tracking −0.035em (`.ag-h*`, `.ag-display`). Body: Figtree 400/500. Numbers on cards: Barlow Condensed 600. Nothing else, no italics except the card series mark.
6. **One white pill per screen.** `.ag-btn` (white, black text) is the only primary action. Secondary = `.ag-btn--frost` or round `.ag-icon-btn`.
7. **Centre the story.** Story slides are centre-aligned, vertically centred, max ~12 words of headline + ≤ 2 lines of lede.
8. **Say it with a number.** When a stat exists, it is the hero: `.ag-bignum` with `data-ag-count` so it counts up.
9. **Reward with an object.** Milestones get a collectible: holo card (`.ag-holo`) or chrome charm (`.ag-object`). Never confetti.
10. **Motion reveals, it doesn't decorate.** Content enters with `data-ag-reveal` (rise + unblur, 70 ms stagger). Fields drift slowly. Nothing bounces except pressed buttons and dropped stickers.

---

## 2. Tokens

| Group | Token | Value | Use |
|---|---|---|---|
| surface | `--ag-void` | `#000` | behind stories, app chrome |
| | `--ag-ground` | `#111111` | every screen (grain lifts it to #1f1f1f) |
| | `--ag-raise` / `--ag-raise-2` | `#242424` / `#2e2e2e` | tiles, rows / chips |
| accent | `--ag-lilac` `--ag-lime` `--ag-coral` | `#a0a1f2` `#cfe487` `#ec9a8e` | text + glows |
| | `-deep` / `-ink` variants | | fills, field bg tint |
| holo | `--ag-holo-*` | amber→cream→mint→sky→blue→violet→iris→sage | trading card only |
| type | `--ag-t-hero/xl/l/m/s` | clamp scales | `.ag-display/.ag-h1/h2/h3/h4` |
| radius | tile 8 · card 14 · panel 22 · pill 999 | | |
| motion | `--ag-ease-out` `cubic-bezier(.16,1,.3,1)` · spring `(.34,1.56,.64,1)` | 180 / 520 / 900 ms | |

Accent ↔ field ramp pairing (use these, don't invent):

| accent | ramp for fields | screens that feel… |
|---|---|---|
| lilac | `violet`, `dusk`, `plum` | intro, totals, social, "one more thing" |
| lime  | `lime`, `ticket`, `aurora` | places, time, journeys, counts |
| coral | `thermal`, `coral` | lists, rankings, songs, records |

---

## 3. Light fields — `data-ag-field`

Any element becomes a living light field. Shapes (the reference screen each one recreates):

| shape | looks like | default params `P=[a,b,c,d]` |
|---|---|---|
| `blobs` | dusty heat blobs drifting along an edge (story tiles) | `[size, centreY, spreadY]` |
| `corners` | blobs tucked into the corners | `[size]` |
| `ripples` | sound-wave crescents above & below centre (hero banner) | `[frequency, centreY]` |
| `bands` | wavy spectral ribbons top + bottom ("you listened to 148") | `[_, yOffset, thickness]` |
| `capsule` | glowing stadium ring ("one way ticket") | `[radius, halfHeight, glowWidth]` |
| `swirl` | glowing contour ribbons from warped noise (top albums) | `[scale, yMask, maskStrength]` |
| `halo` | soft ring/bloom behind an object (heart tin, party) | `[radius, centreY, width]` |
| `rings` | concentric vortex rings | `[frequency, centreY, strength]` |

Attributes: `data-ag-field-ramp` (thermal · violet · lime · coral · aurora · ticket · dusk · plum),
`-params="a,b,c,d"`, `-amp` (intensity, 0.3 subtle → 1.5 hot), `-seed`, `-speed`, `-bg` (hex, the 0-value colour; must match the element's background), `-blur` (px, default auto).
Rendered by one shared WebGL context at 40 % resolution → cheap; pauses offscreen; static under reduced-motion.

```html
<section class="ag-iris-frame" data-ag-field="ripples" data-ag-field-ramp="violet" data-ag-field-bg="#16141c">…</section>
<div class="ag-storytile ag-accent-coral"><div class="ag-field" data-ag-field="blobs" data-ag-field-ramp="thermal"></div>…</div>
```
Background-only rule: if you need a subtle glow behind an object, use `halo` with `amp` 0.3–0.6 and a `dusk`/`plum` ramp. Bright fields belong to edges, never behind body text.

`data-ag-streaks` = hyperspace light streaks (canvas). Use once per story, for a "one more thing"/transition beat.

---

## 4. Components (class → when)

**Chrome**
- `.ag-btn` white pill · `.ag-btn--sm` · `.ag-btn--frost` (passive/over imagery) · `.ag-btn--ghost`
- `.ag-icon-btn` round dark glass (back ‹, sound, close) · `.ag-next` ("Next" tag + ↓ button, bottom-left of slides)
- `.ag-stamp` round badge ("TOP 20") · `.ag-chips` + `.ag-chip[aria-pressed=true]` → active chip is iridescent
- `.ag-nowplaying` pill with `.ag-eq` bars — any "currently happening" context (track, timer, activity)
- `.ag-progress` segmented bar (tap stories) · `.ag-topbar` · `.ag-mark` (your logo in a white circle)

**Identity**
- `.ag-avatar` iridescent ring + glow (`--s` size) · `.ag-namepill` accent pill under it · `.ag-boxlabel` outlined rectangle for group/party names · `.ag-tag` micro pill ("TIED")

**Surfaces**
- `.ag-tiles` > `.ag-tile` (art square + bold label) — shortcuts grid, 2 or 3 columns
- `.ag-iris-frame` — the one hero banner per page (iridescent hairline border)
- `.ag-storytile` — square tile with field + accent title + `.ag-check` ("✓ Story viewed")
- `.ag-glowchip` — media chip with spectral offset shadow (over a photo)
- `.ag-photo-bg` — blurred drifting photo backdrop

**Data**
- `.ag-bignum[data-ag-count]` hero number · `.ag-stats` dl 2-col label/value
- `.ag-rank` ordered list (number · EXTENDED CAPS title · sub) · `.ag-rank--center` titles only
- `.ag-stairs` list whose artwork shrinks by rank (top 5)
- `.ag-collage` 5 overlapping rotated covers · `.ag-deck` swipe-to-browse stack (+ `.ag-deck-hint`)
- `.ag-carousel` + `.ag-dots` snap carousel with peeking neighbours

**Collectibles**
- `.ag-holo` trading card (front: photo, name, rule, 2 stats; `--back` variant: name + 4 stats + footer art). Spine holds: `.ag-holo__series` (mark + "2026 SERIES"), `.ag-holo__rank` ("1ST TOP ___"), `.ag-holo__serial` (score). Tilts to pointer, sheen tracks, sparkle dust auto-generated.
- `.ag-sticker` line-art chrome SVG that overlaps a card edge (owls in the reference; use your own motif)
- `.ag-object` 3D chrome (needs afterglow-3d.js):
  `data-ag-object="keychain|tin|badge"` · `data-ag-charm="heart|hearts|flag|suitcase|drop|star|note|bolt|check"` or `data-ag-path="<svg d, 24×24 box>"` · `data-ag-material="night|iris"`. Add `.ag-object--glow` for the lilac bloom. Drag spins, tap swings.

**Social**
- `.ag-reactions` > `.ag-reactions__tray` (emoji buttons, `data-ag-name` = who's reacting) + `.ag-ring-btn`. Reactions float up with a name pill.

**Stories**
```html
<main class="ag-story">                       <!-- vertical snap; add ag-story--tap for tap-through + progress bar -->
  <section class="ag-slide ag-accent-lime" data-ag-field="capsule" data-ag-field-ramp="ticket">
    <header class="ag-slide__head"><button class="ag-icon-btn" data-ag-prev>‹</button><span class="ag-mark">…</span><button class="ag-icon-btn">🔊</button></header>
    <div class="ag-slide__body">
      <h2 class="ag-h1" data-ag-reveal>We booked you a one way ticket</h2>
      <p class="ag-lede" data-ag-reveal>Middle seat, sorry.</p>
    </div>
    <footer class="ag-slide__foot"><div class="ag-next"><span>Next</span><button class="ag-icon-btn" data-ag-next>↓</button></div><button class="ag-btn">Share this story</button><span></span></footer>
  </section>
</main>
```
Events: `ag:slide` ({index, slide}) on the story element.

---

## 5. Story grammar (how to sequence a recap)

A good Afterglow story is **setup → reveal → object → share**, alternating accents:

1. **Hook** (lilac, `ripples` or `streaks`): one line, one pill. "Your 2026 Recap — Let's go".
2. **Teaser** (lime, `capsule`/`bands`): a joke-y setup line. "We booked you a one way ticket. Middle seat, sorry."
3. **Reveal** (lime, photo-bg or field): the answer + a `.ag-glowchip` for the item that explains it.
4. **Count** (lilac/lime, `bands`): "Speaking of X, you did **148** of them" — `.ag-bignum` counting up.
5. **Ranking** (coral, `swirl`/`thermal`): `.ag-stairs` or `.ag-rank`, max 5 rows.
6. **Object** (lilac, `halo` dusk): `.ag-holo` card or `.ag-object` tin/keychain — the trophy.
7. **Twin/fun fact** (lime): `.ag-stats` 2×2 + an illustrative field (`rings` globe-ish).
8. **Summary/share** (coral): 9:16 `.ag-share` frame with top lists + big stat + mark + URL.

Copy voice: second person, lowercase-friendly, deadpan jokes ("Middle seat, sorry." "Respect your elders."). Headline ≤ 12 words; lede ≤ 18 words; bold only the number or the noun that matters.

Superlatives (party/social screens): `.ag-boxlabel` group → `.ag-avatar` → `.ag-namepill` → "Most Likely to …" (`.ag-h4`) → "Since they …" (lede, accent 85 %) → `.ag-object` charm that illustrates it (suitcase = most travelled, flag = highest energy, hearts = most loyal).

---

## 6. Layout rules

- Mobile first, max content width 720 for apps, 1120 for marketing pages. Story slides are always full-viewport.
- Spacing scale: 6, 10, 14, 18, 24, 28, 40, 64, 72. Sections are separated by 64–72px; inside a card 18–24px.
- Lists left-aligned, everything else centred on story slides; app (non-story) screens are left-aligned with centred heroes.
- Always leave the bottom 150px of a slide for `.ag-slide__foot`.
- Never put a bright field directly behind paragraphs. Put fields at edges, in tiles, or behind objects.
- Don't stack two collectibles on one screen. Don't use more than 3 fields visible at once on a page (perf + calm).

---

## 7. JS API

```js
Afterglow.field(el, {shape, ramp, params:[a,b,c,d], amp, seed, speed, bg, blur})  // returns {destroy}
Afterglow.streaks(el, {count, colors, speed})
Afterglow.story(el, {mode:'tap'|'scroll', duration})   // returns {go(±1), activate(i), index}
Afterglow.holo(el) · Afterglow.deck(el) · Afterglow.carousel(el, dotsEl) · Afterglow.react(trayEl, {name})
Afterglow.countUp(el) · Afterglow.reveal(root) · Afterglow.init(root)   // call init(root) after injecting HTML
Afterglow.RAMPS.myRamp = [[.12,'#hex'],…6 stops]   // custom ramp (6 stops, ascending)
import { object, CHARMS } from './afterglow-3d.js'; object(el, {form, charm, material, path})
window.Afterglow3D.initObjects(root)                  // after injecting .ag-object markup
```
SPA note: after rendering new markup, call `Afterglow.init(container)` and `Afterglow3D?.initObjects(container)`. Fields whose element left the DOM clean themselves up.

---

## 8. Checklist before you ship a screen

- [ ] body has `ag ag-grain-global`; ground is `#111111`
- [ ] exactly one accent class on the screen root; all copy uses it
- [ ] headline is Archivo 125% 800; numbers on cards are Barlow Condensed
- [ ] ≤ 1 white pill; ≤ 1 collectible; ≤ 3 fields in view
- [ ] every field has a matching `-bg` and a ramp from the pairing table
- [ ] reveal attributes on entering content; numbers use `data-ag-count`
- [ ] works at 360px wide; respects reduced motion (built in)
- [ ] no third-party brand marks, logos or names in the chrome — use your own `.ag-mark`

## 9. Don'ts

Plain CSS gradients as "glow" · violet-tinted backgrounds · multiple accents in one paragraph · thin/light display weights · drop shadows on text · confetti · emoji as icons in chrome (emoji are fine in reactions) · rounded-rect avatars · centred long paragraphs · any brand's logo or wordmark.
