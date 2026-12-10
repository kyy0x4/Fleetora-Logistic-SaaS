---
version: 1
slug: "apps-web-src-main-tsx"
primary_target: "apps/web/src/main.tsx"
related_targets: ["apps/web/src/index.css","apps/web/src/components/screens.tsx"]
---

## Surface

Fleetora desktop operations dashboard · Operate. Dispatchers monitor fleet, trips, exceptions, leadtime, eco driving, and Tenko.

## Task and constraints

Preserve Indonesian labels, WIB times, existing navigation destinations and interactions, demo records, and OpenStreetMap with clear attribution and simulated-position labeling. The supplied Tracking Orders List screenshot is the visual source of truth for this redesign; do not use or edit `02-design/DESIGN.md`. Provide persistent night and light themes.

## Direction contract

THESIS: Recast the supplied tracking dashboard as Fleetora's operational home: the dispatcher sees fleet health, trip progress, exceptions, and the next useful action without losing the familiar compact scan.
OWN-WORLD: Match the reference's near-black rounded dashboard, tonal charcoal panels, compact pill navigation, coral action color, fine separators, status chips, heatmap tiles, and dense data table. Light mode translates the same system to warm-white surfaces and charcoal text while retaining coral and semantic status colors. Keep Jost/Archivo and make the OpenStreetMap map recognizable and attributed.
STORY: Scan armada, leadtime, active trips, eco-driving and Tenko signals; inspect a selected trip's checkpoints; open Liveview or its module. Clearly label simulated and estimated demo data.
FIRST VIEWPORT: A centered rounded app frame uses a top brand/navigation/control bar. The dashboard places its title and three KPI summaries above a compact date/alert/action strip. Leadtime's seven-day tile matrix, a selected-trip checkpoint history, and a narrow OSM map form the main three-column workspace. A recent-activity table spans below, with trip, eco-driving, and Tenko views.
FORM: User-pinned visual reference and dashboard composition, chosen directly from the supplied image; seed: none (pinned). The user's words are “buat seperti gambar yang gw kirim saja, buat semirip mungkin”.
FINISH: Verify the rendered desktop and mobile layouts, night and light modes, navigation, and OSM selection/zoom; do not create or modify DESIGN.md.

## Unresolved decisions

The backend is not connected; preserve current demo values and avoid implying live operational data.
