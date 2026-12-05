# Brand: the logo of Paraphe

The logo, where its files are, how it may be used, and where it comes from.

## The logo

A blue square with rounded corners holding a white lowercase **p**: a straight stem with rounded ends and a round bowl
drawn as a ring; next to it, the name **paraphe** in lowercase. A *paraphe* is the stroke added to a signature, and the
initials put at the foot of each page to show it was read and approved: the gesture of a visa on a drawing.

| Variant | Where | Use |
| --- | --- | --- |
| Full (square and name) | `<Logo />`, `frontend/src/components/app/Logo.tsx` | Sign-in and password pages, header |
| Mark (square alone) | `<Logo variant="mark" />` | Where there is no room for the name |
| Favicon | `frontend/public/favicon.ico` (16, 32, 48 px), `frontend/src/assets/brand/favicon.svg` | Browser tab |
| Apple touch icon | `frontend/src/assets/brand/apple-touch-icon.png` (180 px, white background) | Home screen of a phone |

## Rules

| Rule | Value |
| --- | --- |
| Blue | `#3A56F8`, `--brand` in `frontend/src/styles/theme-overrides.css`; the same in both themes |
| White on the blue | `--brand-foreground`; 5.5:1 on the blue |
| Name | The text colour (`currentColor`): dark in the light theme, light in the dark one |
| Against the page | The blue square reaches 3:1 against the page in both themes (checked by `theme.test.ts`) |
| Smallest size | 16 px for the mark (favicon), 24 px high for the full logo |
| Accessible name | "Paraphe"; hidden (`decorative`) when a text or a link label next to it already names it |
| Do not | Recolour, stretch, add a shadow or a gradient, redraw the name in another font |

## Origin

| | |
| --- | --- |
| Tool | Recraft (recraft.ai), **paid plan**: the images belong to the project owner, with commercial rights (Recraft, "Commercial rights and ownership", read on 2026-12-05) |
| Made on | 2026-12-05, by the owner of the project |
| Full logo | Prompt beginning "Horizontal combination logo. On the left, a solid royal blue rounded square containing a white lowercase p…" (concept "the stroke of the paraphe") |
| Mark alone (first version, replaced) | An edit of the full logo, prompt beginning "Remove the wordmark "paraphe" and keep only the rounded square…" |
| Proof of origin | Both SVG files carry a C2PA manifest ("Created by Recraft AI") |
| Mark today | Redrawn by the project on 2026-12-05 (issue #49): Recraft's p read as a head bent over at small sizes. A 512 grid, a stem 60 wide with rounded ends (x 154 to 214, y 98 to 438), a ring of outer radius 116 and inner radius 56 centred at (292, 226). Only the name in the full logo still comes from Recraft |

The files as Recraft delivered them are kept unchanged in `frontend/brand/source/`:

| File | SHA-256 |
| --- | --- |
| `recraft-logo.svg` | `4c423e9046136e1bc2efd90c699e7973a45152a607135f0fde91fcce958f9493` |
| `recraft-logo.png` | `549377a8f71c3ba2eae39c187442225a07ba39186308bc1270aef2ecd20a366e` |
| `recraft-mark.svg` | `b359d38ec3d8bf1a9f69380edb430595f9a2e06b2874113d618d2a9259f06ac3` |
| `recraft-mark.png` | `4e18e4472e20406fb8d4312914e04fbda324063f85a1ab6340f486436bc35131` |

## What was changed, and why

Apart from the mark, redrawn as said above, the drawing is unchanged; only how it is built:

| Change | Why |
| --- | --- |
| White background rectangle removed, view box cropped to the logo | The logo sits on the page, in both themes |
| The two blues (`#3A56F8` in the mark, `#3753FD` in the full logo) made one, `#3A56F8` | One brand colour |
| The white of the letters' counters (p, a, e) turned into holes (`fill-rule="evenodd"`) | Recraft painted them white on top; on a dark page they showed as white spots |
| Colours as theme variables, the name as `currentColor` | No colour written in a component (lint rule), and the name follows the theme |
| Favicons and the touch icon rendered from the mark | One source for every size |
| Recraft's mark replaced by the project's own p, at the same place in the full logo | Recraft's p read as a head bent over rather than a letter; the new one is a stem and a ring, readable down to 16 px |

## The drawing of the sign-in pages

The blue panel beside the sign-in and password forms (decision 25b) shows a construction drawing receiving its visa:
a floor plan, an approval stamp, a paraphe in the title block. It is **our own drawing**, written in SVG in
`frontend/src/features/auth/BlueprintSheet.tsx`, not an image: it is drawn in the colour of the text it sits on (the
white of the logo on the brand blue), each line can be animated, and it weighs a few kilobytes. It was preferred to
generated images and to animated components from Aceternity UI, VantaUI (licences that forbid publishing their source
in a public repository) and Cult UI or Motion (an animation library, where the project animates in CSS only).

| Rule | Value |
| --- | --- |
| Colours | The brand blue behind, the white of the logo for every line; the sheet a white at 7 % |
| Stamp | "Visé" beside the sign-in, "Dernière étape" beside the password choice; Inter, bold, capitals, double border, slanted 8° |
| Motion | Once, under five seconds; nothing moves with reduced motion |

## Still to do

A trademark search (INPI, OMPIC, EUIPO) for the name and the mark, before any publication.
