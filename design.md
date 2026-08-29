# AI Lens — Design System

Premium dark AI creative tool. Higgsfield Cinema Studio inspired: cinematic, image-first, sharp, minimal. No emojis. No em dashes anywhere in UI copy.

## Colors (CSS variables)

- `--bg`: #050605 (graphite black)
- `--surface`: rgba(255,255,255,0.055) (glass panel)
- `--surface-strong`: rgba(255,255,255,0.09)
- `--composer`: #161716 (solid raised surface for the bottom bar and panels)
- `--border`: rgba(255,255,255,0.12)
- `--text`: #F4F5F3
- `--muted`: #A0A39E
- `--accent`: #D9FF3F (lime, pop color; text on accent = #0F1003)
- `--accent-dim`: rgba(217,255,63,0.14)
- `--danger`: #FF4D4D

## Typography

- Display: Brasika Display (self-hosted, /fonts/brasika-display-trial.woff) — retro serif for hero headlines only (`.display` class, mixed case, line-height 1.08)
- Body: Open Sauce Sans, Light 300 default (self-hosted 300/400/500/600); Geist Mono for technical labels (lens, aperture, meta chips)
- Mono uppercase micro-labels (11px, letter-spacing 0.08em) for panel titles and chip keys

## Surfaces

- Nav: solid #0C0D0C with 1px bottom border, no glass/transparency
- Glass panels: `--surface` bg + 1px `--border` + `backdrop-filter: blur(16px)`
- Composer bar + option panels: solid #161716, radius 20px, deep shadow
- Radius: 20px composer, 12-16px panels, 999px chips
- Subtle lime glow only behind landing hero

## Components

- Primary button: lime bg, near-black text, 600 weight ("Generate ✶ 2")
- Chips: filled dark pills (white 8% bg, transparent border); active/open = lime tint bg + lime border + lime text
- Composer chips: icon + mono uppercase key label + current value, `data-open` lime state
- Option pickers: horizontal scroll-snap carousels with image thumbs or visuals (ratio boxes, icons, mono size labels), chevrons, edge fades, Suggested badge
- Output cards: large image previews, meta row in mono, action row (downloads, compare, save, redo)
- Before/after slider: draggable divider with lime handle
- Tour: fixed lime-border spotlight (dark 72% overlay via giant box-shadow) + 300px tooltip card

## Layout

- Studio: single centered canvas (empty state, source, busy steps, or 2-up results) with a fixed bottom-docked composer bar (upload +, prompt input, style preset card, generate button, option chip row). Panels slide up above the bar.
- Notes + history: two glass cards below the canvas when present
- Cinematic spacing, large image previews dominate

## Motion

- 150-240ms ease transitions; panel-up animation for option panels
- Staggered fade-up on landing hero; card-in stagger in carousels
- Progress: labeled step list with active pulse

## Voice

- Minimal copy, technical confidence: "Subject locked", "f/2.0 soft separation"
- Lucide icons only, never emoji (✶ is a dingbat glyph, allowed)
- Watermark on outputs: "AI. LENS" bottom right, 55% opacity
- Credits: 10 per account, 2 per shoot (1 per image), 5 shoots total
