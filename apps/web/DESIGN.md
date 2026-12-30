---
name: PakManCat
description: Test Patch. A plaster wall, ink type, and the painter's colours taped up to try.
colors:
  ink: '#14202b'
  on-ink: '#ffffff'
  masking-tape: '#e3cf8a'
  tape-tint: '#f0e4b8'
  tape-wash: '#f3eacb'
  tape-text: '#6b5400'
  plaster: '#e5e7e3'
  plaster-recess: '#d9dcd7'
  bare-wall: '#d9ccb6'
  card: '#f7f8f5'
  ink-muted: '#45515b'
  line: '#c3c8c1'
  border-strong: '#6f7872'
  danger: '#a12b1f'
  danger-soft: '#f6dcd7'
typography:
  display-hero:
    fontFamily: 'Bricolage Grotesque, Figtree, system-ui, sans-serif'
    fontSize: '76px'
    fontWeight: 800
    lineHeight: '1.02'
    letterSpacing: '-0.02em'
  display-lg:
    fontFamily: 'Bricolage Grotesque, Figtree, system-ui, sans-serif'
    fontSize: '44px'
    fontWeight: 800
    lineHeight: '46px'
  display-md:
    fontFamily: 'Bricolage Grotesque, Figtree, system-ui, sans-serif'
    fontSize: '30px'
    fontWeight: 800
    lineHeight: '34px'
  title:
    fontFamily: 'Figtree, system-ui, sans-serif'
    fontSize: '20px'
    fontWeight: 600
    lineHeight: '28px'
  body:
    fontFamily: 'Figtree, system-ui, sans-serif'
    fontSize: '16px'
    fontWeight: 400
    lineHeight: '24px'
  body-sm:
    fontFamily: 'Figtree, system-ui, sans-serif'
    fontSize: '14px'
    fontWeight: 400
    lineHeight: '20px'
  label:
    fontFamily: 'Figtree, system-ui, sans-serif'
    fontSize: '14px'
    fontWeight: 600
    lineHeight: '20px'
  caption:
    fontFamily: 'Figtree, system-ui, sans-serif'
    fontSize: '12px'
    fontWeight: 500
    lineHeight: '16px'
rounded:
  sm: '3px'
  md: '6px'
  lg: '8px'
  xl: '10px'
spacing:
  '1': '4px'
  '2': '8px'
  '3': '12px'
  '4': '16px'
  '5': '20px'
  '6': '24px'
  '8': '32px'
  '10': '40px'
  '12': '48px'
  tap: '48px'
components:
  button-primary:
    backgroundColor: '{colors.ink}'
    textColor: '{colors.on-ink}'
    rounded: '999px'
    height: '48px'
    padding: '0 20px'
  button-outline:
    backgroundColor: '{colors.card}'
    textColor: '{colors.ink}'
    rounded: '999px'
    height: '48px'
    padding: '0 20px'
  button-outline-hover:
    backgroundColor: '{colors.tape-tint}'
  button-destructive:
    backgroundColor: '{colors.danger}'
    textColor: '{colors.on-ink}'
    rounded: '999px'
    height: '48px'
  input:
    backgroundColor: '{colors.card}'
    textColor: '{colors.ink}'
    typography: '{typography.body}'
    rounded: '{rounded.md}'
    height: '48px'
    padding: '0 16px'
  card:
    backgroundColor: '{colors.card}'
    textColor: '{colors.ink}'
    rounded: '{rounded.lg}'
    padding: '16px'
  chip:
    textColor: '{colors.ink-muted}'
    typography: '{typography.label}'
    rounded: '{rounded.md}'
    height: '36px'
    padding: '0 12px'
  chip-selected:
    backgroundColor: '{colors.tape-tint}'
    textColor: '{colors.ink}'
  badge-pending:
    backgroundColor: '{colors.tape-wash}'
    textColor: '{colors.tape-text}'
    typography: '{typography.label}'
    rounded: '{rounded.md}'
    padding: '4px 12px'
  paint-patch:
    typography: '{typography.label}'
    rounded: '{rounded.sm}'
    height: '128px'
    padding: '8px'
---

# Design System: PakManCat

## Overview

**Creative North Star: "The Test Patch"**

The screen is a wall you can paint before you ask for a price. The ground is a cool plaster grey, type is deep ink, and the only warm material in the interface is masking tape. Colour with real chroma belongs to the paint itself: flat rectangular patches in the painter's own list, a wall that takes whichever one is tapped, and the client's own photo.

The home surface carries the world at full strength. The request flow and admin are working screens and inherit it quietly: same ground, same ink, same nearly square corners, with tape reduced to a selected and status tint. The theme is light only, because clients judge paint colours on it.

**Key Characteristics:**

- Cool plaster grey ground, deep ink type, solid ink primary actions.
- Paint appears as flat rectangles, never gradients or glazes.
- Nearly square corners, like cut tape and paint patches.
- One soft shadow; one authored motion, the roller painting the wall.
- 48px touch height for buttons, inputs and primary choices.
- Light theme only; English and Bahasa Melayu share every layout.

## Colors

A quiet, cool-neutral room built so that paint reads true.

### Primary

- **Deep Ink** (ink): text, button outlines and shadows, focus ring, selection borders. Paper White (on-ink) sits on it.

### Secondary

- **Masking Tape** (masking-tape): the tape strips holding patches (at 82% opacity), text selection, the admin new-request count.
- **Pale Tape** (tape-tint): selected chips, segments, admin tabs, hover on outline and ghost controls, success messages, the request summary.
- **Tape Wash and Tape Shadow Brown** (tape-wash, tape-text): pending badges and cautionary notes.

### Tertiary

- **Error Red and Error Wash** (danger, danger-soft): validation text, error panels, declined status, destructive buttons.

### Neutral

- **Plaster Grey** (plaster): page background and browser theme colour.
- **Unpainted Wall** (bare-wall): the home wall before paint, a bare beige cement.
- **Recessed Plaster** (plaster-recess): muted fills, secondary buttons, the photo well.
- **Primed White** (card): cards, inputs, dialogs, admin header, the skirting board.
- **Thinned Ink** (ink-muted): hints and secondary text.
- **Hairline Grey** (line): card borders and dividers.
- **Control Grey** (border-strong): input and outline-button borders, off switch, floor line.

Paint colours are data from the painter's list and are not system tokens. The four built-in home samples are placeholders, labelled as samples.

**The Paint Is The Colour Rule.** Saturated colour on screen comes from paint: patches, swatches, the painted wall and photos. Interface chrome stays ink, plaster grey and tape. One exception: the three "How it works" notes use one quiet butter paper with red push pins, as squares of paper with lifted bottom corners.

**The Readable On Paint Rule.** Text, focus rings and selection outlines placed on a paint colour are computed from that colour (ink or white by contrast, black if neither reaches 4.5:1), never fixed.

**The Light Only Rule.** The interface never follows dark mode.

## Typography

**Display Font:** Bricolage Grotesque (with Figtree, system-ui)
**Body Font:** Figtree (with system-ui)

**Character:** A heavy, slightly irregular grotesque for signage-like statements over a plain, friendly sans for forms.

### Hierarchy

- **Display hero** (800, 76px, 1.02, -0.02em): the home headline from 768px up.
- **Display large** (800, 44px, 46px): large headings. The home headline on phones runs from 44px to 64px with the screen width, and stays at 44px on screens 700px tall or less.
- **Display medium** (800, 30px, 34px): screen and section titles, large step numerals (tabular).
- **Title** (600, 20px, 28px): card, dialog and area titles; the business name takes the display family at 800.
- **Body** (400, 16px, 24px): copy and all text inputs, which also stops iOS zoom.
- **Body small** (400, 14px, 20px): hints, descriptions, messages.
- **Label** (600, 14px, 20px): field labels, chips, badges, patch names.
- **Caption** (500, 12px, 16px): swatch names, timestamps, footnotes.

Headings use balanced wrapping and paragraphs pretty wrapping.

**The Two Voices Rule.** Bricolage Grotesque at 800 is for headlines, screen titles, the business name and step numerals. Figtree carries everything a person reads or operates.

## Layout

A single centred column with a 16px side gutter. The request flow and visualizer are phone width (448px); home and admin widen to 768px. The home wall alone breaks out to the full viewport while its contents stay on the column. Spacing follows 4px steps: 8 to 12px between related controls, 16px card padding, 20 to 24px between fields, 40px between home sections.

Phones come first. At 768px the headline grows, the ribbon cards grow, and full-width calls to action shrink to their content, aligned left. Long chip rows scroll sideways. The visualizer takes the whole screen, with the colour strip and actions pinned to the bottom above the safe area.

## Elevation & Depth

Mostly flat, built from tonal steps: plaster page, recessed fills, primed-white surfaces with hairline borders. A soft shadow lifts things that sit on the wall or page.

### Shadow Vocabulary

- **Soft** (`box-shadow: 0 1px 2px rgba(20, 32, 43, 0.1), 0 6px 14px rgba(20, 32, 43, 0.12)`): paint patches, cards, dialogs, property tiles, request rows, the install panel, the switch thumb.
- **Tape contact** (`box-shadow: 0 1px 2px rgba(20, 32, 43, 0.18)`): tape strips only.

The direction contract asked for shadow under patches only; the build also uses it on cards and raised panels.

**The One Shadow Rule.** There is a single soft two-layer shadow. Depth beyond it comes from tonal steps and borders. The exception is buttons: a solid ink shadow (3px right, 5px down; 2px and 3px on outline and secondary).

## Shapes

Rectangles with barely softened corners: 3px on paint patches, 6px on controls, chips and badges, 8px on cards and panels, 10px on dialogs. The switch is the one fully round control. Patches carry a 2px white edge, like a painted card. The home ribbon cards are the one curved shape: a 6px white edge and 16px corners.

## Components

### Buttons

Outlined pills on a solid shadow, thumb-sized.

- **Shape:** full pill, 48px high (40px compact, 56px large), 20px side padding, semibold 16px, 1.5px ink outline.
- **Shadow:** solid ink, 3px right and 5px down (2px and 3px on outline and secondary); pressing sinks the button into it.
- **Primary:** ink fill, white text, a pale line inside its edge so the ink shadow still reads.
- **Outline:** primed white with ink text; hover pale tape.
- **Destructive:** error red with white text. Ghost and link buttons have no outline or shadow.
- **Focus / Disabled:** global 3px ink outline; disabled at 50% opacity.

### Chips and segments

- **Style:** 6px corners, hairline border, label type, 36px (filters) or 48px (segmented choices).
- **Selected:** pale tape fill, ink text, transparent border.

### Badges

Label type on a soft tint, 6px corners: muted, pale tape, tape wash, error wash or outline.

### Cards / Containers

Primed white, 8px corners, hairline border, soft shadow, 16px padding. Empty states use a dashed hairline border.

### Inputs / Fields

48px, primed white, control-grey border, 6px corners, 16px text. Label above, hint or error below. Errors turn the border and message red.

### Selectable tiles and swatches

Hairline border at rest; ink border plus a 2px ink ring when chosen, with a check where there is room. Swatches show the flat colour with name and code on a primed-white foot.

### Navigation

Public header: the PakmanCat logo (without its tagline, 44px tall; on a strip of milky clear sticky tape on the home wall: glossy streak, toothed ends, tilted 2 degrees) at left, EN | BM slide switch at right. Admin: primed-white header with a row of 40px tabs, pale tape when active, and a tape-coloured count for new requests. The request flow shows progress as four thin ink and hairline bars with a caption. On the home page the header floats on the wall: clear at the top with no line under it, its text in the wall's readable colour, and frosted plaster glass (75% with blur) once the page is scrolled. The other public pages keep a plain header. The EN | BM switch is a moulded off-white slide switch, 42px tall: a raised rim, a hollow track and a soft rounded knob in the chosen half, which slides across on a change (no movement under reduced motion). Its touch area stays 48px tall.

### Taped wall (signature)

The home page's first screen. A full-width wall fills the height under the header, already painted (a green where the list has one; sage while the list loads), with a fine cement grain that stays over every paint colour. Under the headline, up to 8 paint cards ride a curved ribbon that runs the full width of the screen: a swipeable row with scroll snapping, where each card rises, turns in 3D and shrinks by its distance from the middle. A card is 144 by 160px (208 by 192px from 768px; 112 by 112px on phones 700px tall or less), with a 6px white edge, 16px corners, a strip of tape and its name. The card that comes to rest in the middle, or is tapped, paints the wall. With reduced motion the row is flat and jumps without smooth scrolling. Below the ribbon the hint is written on a strip of masking tape: ink display type on tan, torn ends, tilted 2 degrees, with a swipe arrow. A small potted plant stands on the skirting at the right. Under the wall, a skirting line and a floor in the page's own plaster grey hold the primary button. Choosing a card rolls its colour onto the wall: a paint roller lays it in diagonal passes with ragged edges (canvas, 1900ms, easing in and out of each pass), and a colour tapped mid-stroke is painted over the unfinished one; text and focus rings change to stay readable; the chosen card gets a 3px outline offset by 3px; a pressed card scales to 0.97. Reduced motion paints instantly.

## Do's and Don'ts

### Do:

- **Do** show colour choices as flat rectangles of the real paint value with its name.
- **Do** keep buttons, inputs and primary choices at least 48px tall.
- **Do** compute text colour over any paint value.
- **Do** mark selection with the pale tape fill on chips and segments, and with an ink border plus 2px ink ring on tiles and swatches.
- **Do** keep the 3px focus outline with 2px offset on every focusable element.
- **Do** skip the roller stroke under reduced motion.
- **Do** say that on-screen colour is a preview only.

### Don't:

- **Don't** add a dark theme.
- **Don't** tint chrome with a decorative accent that competes with the swatches.
- **Don't** put gradients or glazes over a paint colour. The one texture is the home wall's own grain, in light and shade only; patches and swatches stay flat.
- **Don't** use pill-shaped chips or badges; the full round belongs to buttons and the switch.
- **Don't** use hard offset shadows on anything but buttons.
- The home wall's potted plant is the one decoration in colour that is not paint.
- **Don't** use stock interior photos or invented job photos as the painter's work.
- **Don't** add a second authored animation that competes with the paint roll. The "How it works" notes going up once, below the first screen, is allowed.
