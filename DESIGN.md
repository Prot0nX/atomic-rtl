# DESIGN.md — Atomic RTL GUI Manager

## 1. Aesthetic Point of View
- **Reference World**: Atomic Chat monochrome obsidian workstation — matte carbon surfaces (`#131416` dark canvas, `#1a1c1f` surface, `#23262b` subtle) paired with crisp 1px hairlines and a single restrained Atomic Cobalt signal (`#4f8ff7` dark / `#1d4ed8` light), matching Atomic Chat's desktop chrome while speaking natural Persian typography.
- **Surface Polarity**: Dual-theme with Architectural Dark Default (`#131416` canvas) and calibrated Warm Alabaster Light (`#f5f6f8` canvas).
- **Density**: High-Density Operational — compact two-column desktop split (`1.04fr / 0.96fr`) with a live interactive Atomic Chat preview and structured execution log.

## 2. Color Tokens (90% Neutral / 10% Accent)
### Dark Theme (Default)
- `--bg-canvas`: `#131416` — Primary window canvas
- `--bg-surface`: `#1a1c1f` — Elevated panels, header bar, preview shell
- `--bg-subtle`: `#23262b` — Hover rows, recessed wells, segmented tracks
- `--fg-primary`: `#f2f4f8` — Primary ink (>= 15:1 contrast on canvas)
- `--fg-secondary`: `#b4bac4` — Supporting labels and hints (>= 8:1)
- `--fg-muted`: `#949ca8` — Metadata, captions, tabular values (>= 5.5:1)
- `--border-hairline`: `rgba(242, 244, 248, 0.10)` — 1px structural dividers
- `--accent`: `#4f8ff7` — Atomic Cobalt primary action and active switches
- `--accent-fg`: `#071326` — High-contrast ink on `--accent` (>= 5.5:1)
- `--status-ok`: `#22c55e` — Active / verified status
- `--status-warn`: `#eab308` — Running / attention notice
- `--status-err`: `#f87171` — Error / validation alert

### Light Theme
- `--bg-canvas`: `#f5f6f8` — Primary window canvas
- `--bg-surface`: `#ffffff` — Elevated panels and cards
- `--bg-subtle`: `#ebedf0` — Recessed wells and hover rows
- `--fg-primary`: `#11141a` — Primary ink (>= 16:1)
- `--fg-secondary`: `#434b57` — Supporting labels (>= 7.5:1)
- `--fg-muted`: `#57606e` — Metadata and captions (>= 5.5:1)
- `--border-hairline`: `rgba(17, 20, 26, 0.12)` — 1px structural dividers
- `--accent`: `#1d4ed8` — Accessible Cobalt on light surfaces
- `--accent-fg`: `#ffffff` — Crisp white ink on `--accent` (>= 6.5:1)
- `--status-ok`: `#15803d` — Active / verified status on light
- `--status-warn`: `#a16207` — Attention notice on light
- `--status-err`: `#b91c1c` — Error / validation alert on light

## 3. Typography & Optical Rules
- **Body / UI Font**: `'Vazirmatn', 'Tahoma', 'Segoe UI', system-ui, sans-serif`; zero `letter-spacing` on Persian/Arabic script (`letter-spacing: 0`) and `line-height: 1.65` for Persian prose.
- **Monospace Font**: `'JetBrains Mono', 'Cascadia Code', Consolas, ui-monospace, monospace` with `font-variant-numeric: tabular-nums`.
- **Rendered sizes**: 5 sizes (`11.5px` meta, `12.5px` body/controls, `13.5px` card titles, `15px` preview prose, `17px` app title) + mono.
- **Weights**: 3 weights (`400`, `500`, `600`).

## 4. Spatial Grid & Geometry
- **Max Container**: `1260px` desktop window (`min(100%, 1260px)`), zero unintended horizontal overflow from `320px` to `1920px+`.
- **Primary Layout Motif**: Viewport-locked (`100dvh`) zero-scroll two-column operational split (`1.04fr / 0.96fr`) with height-adaptive density tiers (`<= 780px` and `<= 670px`) collapsing cleanly to single column below `880px`.
- **Corner Radius Scale**: `6px` small inputs/keycaps, `8px` buttons/segmented items, `10px` inner preview cards, `14px` outer panels (`R_outer = R_inner + padding`).
- **Blur Budget**: `0` backdrop-blur surfaces; solid tonal steps + 1px hairlines.

## 5. Motion & Affordances
- **Curve & Timing**: `cubic-bezier(0.22, 1, 0.36, 1)` — `140ms` explicit property transitions (`background-color`, `border-color`, `color`, `transform`, `opacity`; `transition: all` banned).
- **Interactive States**: Solid tonal hover shift, `translateY(1px)` active press on buttons, `2px solid var(--accent)` with `2px` offset on `:focus-visible`, full `prefers-reduced-motion: reduce` support.

## 6. Anti-Patterns Specific to This Brand
- Never use emojis as UI icons or status indicators; use crisp 16px SVG stroke icons.
- Never apply non-zero `letter-spacing` or italic styles to Persian/Arabic text.
- Never hardcode physical `left`/`right` margins or paddings where logical `inline-start`/`inline-end` belong.
- Never modify `Atomic-Chat.exe` or inject gradients, glows, or decorative blur orbs.
