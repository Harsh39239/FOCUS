# FOCUS

A physical off switch for the apps that eat your day. Tap your phone on the FOCUS disc and the apps
you chose stop opening. Leave it in the next room; they stay shut until you walk back and tap again.

**Live:** https://harsh39239.github.io/FOCUS/

| File | What it is |
|---|---|
| `index.html` | The whole site. |
| `product.js` | The disc, rendered as a real 3D object with three.js (no model file, no photo). |
| `icon.svg` | Browser tab icon. |
| `serve.js` | Tiny local preview server (`node serve.js`, then open http://localhost:4318). |

## What works

- **Reserve a disc** and **Join the list** both save to Supabase (project `block`, Mumbai region),
  tagged `source = "focus-web"` so FOCUS rows are easy to tell apart from BLOCK's.
  - The key in the page may only *add* rows. It cannot read, change or delete anything.
  - The database works out each order's total itself, so a visitor can't fake a price.
  - A hidden trap field quietly drops bots.
- **Photoreal product shots.** The hero and the gallery use generated product photography of the disc
  (`img/disc-*.png`); the finish swatches swap the hero photo. A "Rotate in 3D" button swaps the photo
  for an interactive three.js render (`product.js`) on demand, which falls back silently if WebGL is off.
- **Lifestyle shot** (`img/lifestyle-nightstand.png`) in the "Leave it by the bed" block.
- **App "screenshots"** in the app section are phone screens built in CSS, not images.

### Images

The product images were generated at preview resolution (about 200px) and are shown at sizes where a
matte product photo stays convincing. For print or a larger hero, replace the files in `img/` with
higher-resolution shots of a real FOCUS disc, keeping the same filenames.
- **Responsive.** Checked with no sideways scrolling at 320, 375, 768 and 1440 px.
- **Accessible.** The reserve dialog is labelled, traps focus, closes with Escape and returns focus
  to whatever opened it. Animations respect reduced-motion settings.

## Design

| | |
|---|---|
| Paper | `#f7f3eb` |
| Ink | `#1a1c16` |
| Amber (accent) | `#b4531f` |
| Green | `#2e5b41` |
| Headings | Fraunces |
| Body | Inter |

## Notes

- The statistics in "Why it works" come from the YLAC SCREEN survey (Dec 2025), DataReportal's
  Digital 2026: India, and the Economic Survey 2025–26. Check each against its source before launch.
- There are no customer testimonials or press logos on the page, because there aren't any real ones
  yet. Add them once they exist rather than inventing them.
- The pre-order emails currently go out branded as BLOCK. They need rebranding for FOCUS rows.
- Supabase free projects pause after about a week idle, which stops the forms saving. Restore the
  project from the Supabase dashboard if that happens.
