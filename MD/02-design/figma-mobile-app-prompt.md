# Prompt Figma — Mobile App Fleetora (KMDI Monitoring Center)

Tujuan: prompt siap tempel untuk Figma AI / Figma Make agar desain mobile-nya
konsisten dengan web app Fleetora yang sudah ada. Tempel **Prompt Utama** dulu,
lalu lanjutkan per layar bila generator membatasi satu prompt per layar.

## Prompt Utama (salin dari sini)

```text
Design a premium mobile app UI in Figma for "Fleetora — KMDI Monitoring Center",
an Indonesian car-carrier fleet operations SaaS (a MCeasy replacement) used daily
by dispatchers, supervisors, and truck drivers.

ART DIRECTION
- Modern minimalist, Apple Liquid Glass aesthetic: soft translucent glass panels
  (frosted blur look, white 10-18% opacity fills, 1px light borders, subtle inner
  top highlight, soft layered shadows) floating over a deep charcoal background.
- Dark theme first. Background #111211, surfaces #191A18 / #222320, glass white
  overlays rgba(255,255,255,0.08-0.16). One accent only: coral #F38D68.
  Status colors: success #86BA5F, warning #E5B363, danger #E5484D, info #9CB5C8.
- Typography: Jost for headings and big numbers, Archivo for body/UI text.
  Clear hierarchy: 28-34pt bold screen titles, 15-17pt card titles, 12-13pt body,
  10-11pt labels. Indonesian language UI, sentence case, numbers in Indonesian
  format (1.234,5).
- Layout: iPhone frames 390x844, 20-24px screen padding, 8pt spacing rhythm,
  large corner radii (20-28px cards, pill buttons/chips), floating glass bottom
  tab bar, generous whitespace, no clutter, no purple/blue gradients, no generic
  SaaS illustration blobs.
- Components must repeat consistently: glass cards, pill buttons (primary coral
  #F38D68 with dark text #1B120E, secondary glass outline), segmented controls,
 999 chips, search bars, status badges with dot + label, skeleton-friendly lists.

APP STRUCTURE (bottom tab bar, glass, floating above content)
Tabs: Beranda, Liveview, Trip, Tenko (center, prominent), Profil.

SCREENS TO DESIGN (consistent set, same visual system on every frame)
1. Login — full-screen photo background of a white car-carrier truck on a forest
   road (reuse as <background image>), centered liquid-glass card: KMDI logo,
   title "Masuk", subtitle, Email and Kata sandi fields, coral "Masuk" button,
   small text links "Mode demo" and "Kembali". Soft entrance feel.
2. Beranda (Dashboard) — header "Tracking Armada" + user avatar; 3 glass stat
   cards (Total Armada 502, Trip Aktif 31, Leadtime Ontime 70,7%); a leadtime
   trend glass card with bar chart (green on-time vs red delay) and legend;
   "Armada Aktif" list rows (plate, driver name, status badge BERANGKAT/SELESAI,
   small map pin). Bottom glass tab bar.
3. Liveview — full-screen map (light OSM-style streets) with coral vehicle pins,
   top glass search bar + filter chips (Semua, Aktif, Berhenti), bottom glass
   sheet card for selected vehicle: plate big, driver, speed, status badge,
   actions "Detail Trip" and "Hubungi".
4. Trip / Journal — trip list grouped by date (ritase cards: plate, driver,
   route "KCY → IKT", ritase number, status badge), tap opens Trip Detail:
   vertical checkpoint timeline Plan DCCP → Outpool → In PDC → Out PDC →
   Unloading with times, deviations in minutes, done/upcoming states.
5. Eco Driving — 4 compact score cards (Total Violations donat chart), severity
   filter chips (Kritis/Peringatan/Ringan), violation list rows with category
   icon, driver, plate, time, severity badge.
6. Tenko (driver checksheet form) — big touch-friendly form: Nama/Armada header,
   inputs for Sistolik/Diastolik, Denyut Nadi, Suhu Tubuh, Alkohol, SpO2,
   segmented selectors for Mata and Fatigue (OK / Tidak OK), Catatan field,
   huge coral submit button "Simpan Tenko". Show one field-error state example.
7. Profil — header identity card (avatar photo, name, role badge OWNER, email),
   account fact rows (Bergabung, Login terakhir, ID pengguna), menu rows
   (Data Diri, Ganti Kata Sandi, Sesi), red-outline "Keluar" button at bottom.

DOMAIN DETAILS (use realistic Indonesian sample data)
- Company: KMDI Logistics, car carriers transporting new cars between pools,
  PDCs and dealers. Areas: TMMIN, JBK, NGORO, KARAWANG, BEKASI. PDC codes:
  KCY, IKT, PTB, SCY. Plates like "B 9569 KEH". Ritase = one round-trip load cycle.
- Statuses: SELESAI (green), BERANGKAT (blue), LOADING (amber), MENUNGGU (amber),
  DI_TUJUAN. Eco severities: KRITIS red, PERINGATAN amber, RINGAN blue-grey.
- Tenko result labels: OK (green), Fit With Restriction (amber), NG (red).

OUTPUT
Create properly named frames (01 Login, 02 Beranda, 03 Liveview, 04 Trip List,
05 Trip Detail, 06 Eco Driving, 07 Tenko Form, 08 Profil) with auto-layout,
reusable component consistency (same glass card, button, chip, badge, input
styles everywhere), safe-area respected, and realistic Indonesian copy/data —
not lorem ipsum. Keep every screen uncluttered and premium like Apple's own
app presentations, but with Fleetora's charcoal + coral identity.
```

## Prompt lanjutan per layar (bila generator perlu satu layar per prompt)

### 02 Beranda

```text
Continue the same Fleetora mobile app design system (charcoal #111211, coral
#F38D68, Jost + Archivo, liquid glass cards). Design only the "Beranda" home
screen, iPhone 390x844, Indonesian UI: greeting header with avatar, three glass
stat cards (Total Armada, Trip Aktif, Leadtime Ontime), a bar chart card for
leadtime trend (green ontime vs red delay with legend), then "Armada Aktif"
list with plate, driver, status badges. Floating glass bottom tab bar with
Beranda active. Realistic data, generous spacing, soft shadows.
```

### 03 Liveview

```text
Continue the same design system. Design only the "Liveview" map screen:
full-bleed light map with streets, coral truck pins, top floating glass search
bar, filter chips (Semua, Aktif, Berhenti), and a bottom glass sheet showing
selected vehicle: plate "B 9569 KEH", driver name, speed 48 km/jam, status
BERANGKAT badge, buttons "Detail Trip" (coral) and "Hubungi" (glass outline).
Floating glass tab bar with Liveview active. iPhone 390x844.
```

### 04 Trip List + Detail

```text
Continue the same design system. Design two screens: (1) Trip list grouped by
date with glass ritase cards (plate, driver, route KCY to IKT, Ritase 1,
status badge, search bar on top); (2) Trip Detail with a vertical checkpoint
timeline: Plan DCCP 06:00, Outpool 05:42 (-18 mnt), In PDC 07:45, Out PDC 08:40,
Unloading target 10:00/actual 09:34, done items green check, upcoming grey.
Indonesian copy, realistic data, iPhone 390x844 frames.
```

### 06 Tenko Form

```text
Continue the same design system. Design the driver "Tenko" health-check form
screen, thumb-friendly: header with driver name and vehicle plate, large inputs
for Sistolik, Diastolik, Denyut Nadi, Suhu Tubuh, Alkohol, SpO2, segmented
OK/Tidak OK selectors for Mata and Fatigue, a Catatan text field, and one big
coral submit button "Simpan Tenko". Glass cards on charcoal, Jost headings,
Archivo body, Indonesian labels, one inline error example (sistolik kosong).
iPhone 390x844.
```

## Alasan & batasan (jangan ikut ditempel ke Figma)

- Prompt sengaja membawa konteks proyek (nama, domain car-carrier/ritase/PDC,
  palet, tipografi) karena generator Figma tidak tahu proyek ini.
- Urutan layar mengikuti alur operasional: login → pantau (beranda/liveview) →
  kerjakan trip → input tenko dari lapangan → profil.
- Token warna di prompt diambil dari tema web saat ini (charcoal `#111211`,
  coral `#F38D68`, status dan tipografi Jost/Archivo di `apps/web/src/index.css`).
- Hasil generate Figma tetap perlu dirapikan manual: konsistensi komponen,
  safe-area, dan kontras teks di atas kaca harus dicek ulang sebelum dipakai
  sebagai acuan implementasi mobile.
