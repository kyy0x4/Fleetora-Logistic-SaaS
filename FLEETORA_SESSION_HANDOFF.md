# Fleetora Session History & Handoff

Updated: 2026-12-10

This is a continuation note for a new session. Read it before continuing Fleetora UI work, then inspect the current source rather than assuming this note is newer than the code.

## Project

- Workspace: `Logistik SaaS Project`
- Web app: `apps/web`
- API app: `apps/api` (NestJS starter endpoints: `GET /v1/dashboard`, `POST /v1/checkpoint-status`)
- Preview: `http://localhost:5173/`
- Build check: `npm run build --prefix apps/web`

## User direction and decisions

1. Early visual directions (including an Apple Liquid Glass / SVG displacement refraction experiment and Lavender / Ocean-Arctic-Neutral palette trials) were explored and then replaced because they felt too busy ("terlalu rame").
2. The user uploaded and approved the calm matte dark charcoal `TransGlobal — Tracking Orders List` reference (`media_1796920976693_f6dcaad8.webp`) and asked to match its clean composition while preserving Fleetora-specific operations: Leadtime, Liveview, Eco Driving, Tenko, and related logistics activity.
3. Keep both night (`#111211` / `#191a18` + warm coral `#f38d68`) and light (`#f6f5f2` / `#ffffff` + warm coral `#ea7652`) themes. Theme preference is persisted in `localStorage`.
4. Use OpenStreetMap via Leaflet (`react-leaflet`) for maps, and Lucide via `lucide-react` for icons.
5. Unify typography across the entire app (`Jost` for headings/KPI numbers, `Archivo` at consistent `10px–11px` sizing for controls, dropdowns, tables, and form fields) and replace native `<select>` / `window.alert()` with themed in-app components (`SelectMenu`, Bell Alert Log popover, and `ToastNoticeBanner`).
6. User explicitly requested updating both `FLEETORA_SESSION_HANDOFF.md` and `MD/02-design/DESIGN.md` to reflect the approved design system.

## Current UI and implementation

- **Topbar (`apps/web/src/main.tsx`)**: Full-bleed sticky header with `Fleetora` brand, centered pill navigation with exclusive `<details name="fleetora-navigation-groups">` dropdowns and coral active indicator dots, circular Search/Bell/Theme buttons, themed Bell **Log Peringatan** popover (`fleetora-alert-popover`), and `Rina Sari` profile pill.
- **Dashboard (`apps/web/src/main.tsx`)**:
  - Overview heading (`Tracking Armada`) + 3 KPI blocks (`Total Armada`, `Trip Aktif`, `Leadtime Ontime`) with inline trend deltas.
  - Pill command bar (`Operasional Armada · Data demo`, `7 trip perlu perhatian`, filter toggle, CSV export with toast feedback, and coral `Buka Liveview` CTA).
  - 3-column workspace:
    1. `Leadtime`: interactive `Hari | Minggu | Bulan | Kuartal` switcher, 3 summary stats, and 7×14 rounded-tile heatmap.
    2. `Riwayat perjalanan`: trip ID + status badge, checkpoint timeline, and `Rute` / `Estimasi tiba (ETA)` rows.
    3. Right stack: OpenStreetMap `Liveview` card with `Maximize2` expand trigger + separate `Driver · Armada` summary card (`fleetora-courier-card`) with quick links to `Journal Trip` and `Liveview`.
  - `Aktivitas terbaru`: aligned header row with `Trip | Eco Driving | Tenko` pill tabs, search input, themed `SelectMenu` status filter, row counter, and rounded table surface.
- **Module Screens (`apps/web/src/components/screens.tsx`)**:
  - `TableView`, `Liveview`, `Journal`, `TenkoForm`, `TenkoDashboard`, `Analytics`, and `SettingsView` all share unified `Jost` + `Archivo` typography and CSS theme variables (stale `#16314A`/`#2E4F6B`/`#A9BDC9` color classes removed).
  - All dropdowns (`FilterBar` Status & Customer, `Liveview` Status, `Analytics` Period & Customer, and `Input Tenko` Driver selector) use `SelectMenu` (`apps/web/src/components/ui/select-menu.tsx`) with uniform `11px` font sizing and themed popovers.
  - All `window.alert(...)` placeholders were replaced with `ToastNoticeBanner` (`apps/web/src/components/ui/alert-log.tsx`), and `FilterBar` search/dropdowns and CSV export in `TableView` and `Liveview` are interactive.

## Important files

- `apps/web/src/main.tsx` — shell, topbar, Bell alert log, dashboard layout, trip selection, toast state.
- `apps/web/src/index.css` — matte charcoal night & warm light themes, responsive layout, `SelectMenu`, `AlertLog`, `ToastNoticeBanner`, and reduced-motion rules.
- `apps/web/src/components/screens.tsx` — module screens (`Liveview`, `Journal Trip`, `Input Tenko`, `Dashboard Tenko`, `Leadtime`, `Eco Driving`, `Emisi CO₂`, `Settings`, `TableView`).
- `apps/web/src/components/ui/select-menu.tsx` — themed custom dropdown component (`SelectMenu`).
- `apps/web/src/components/ui/alert-log.tsx` — alert log items & `ToastNoticeBanner` component.
- `apps/web/src/components/ui/button.tsx` and `apps/web/src/components/ui/badge.tsx` — shared themed controls.
- `MD/02-design/DESIGN.md` — updated design specification matching the current approved system.

## Verification

- `npm run build --prefix apps/web` passed after the latest edits (`tsc -b && vite build`).
-Note: Chrome DevTools MCP could not attach (`DevToolsActivePort` missing because remote debugging was not active in Chrome), so live browser inspection of the latest edits should be checked directly at `http://localhost:5173/`.

## Resume guidance

Before changing UI, inspect the current source files (`apps/web/src/main.tsx`, `apps/web/src/components/screens.tsx`, `apps/web/src/index.css`) and `MD/02-design/DESIGN.md`, preserve the matte charcoal/warm light design, `SelectMenu`, `AlertLog`/`ToastNoticeBanner`, OpenStreetMap, and `Jost`/`Archivo` typography, and run `npm run build --prefix apps/web` after edits.
