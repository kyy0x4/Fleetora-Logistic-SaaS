# Prompt Figma — Mobile App Fleetora (KMDI Monitoring Center)

Tujuan: prompt siap tempel untuk Figma AI / Figma Make agar desain mobile-nya
konsisten dengan web app Fleetora. Tempel **Prompt Utama** dulu, lalu lanjutkan
per layar bila generator membatasi satu prompt per layar.

**Revisi 17 Des (arah user):** mobile app ini **murni monitoring** — tidak ada
form input data apa pun (tidak ada form Tenko/checksheet, tidak ada buat/edit
trip). Semua layar bersifat lihat/cari/filter/drill-down. Satu-satunya pengisian
teks adalah field login untuk autentikasi. Gaya visual mengikuti referensi user
di `example/mobile/` (ref1–ref5: tracking app terang aksen oranye, font Outfit)
dengan penyesuaian tema proyek. File referensi itu tidak ter-commit.

## Prompt Utama (salin dari sini)

```text
Design a premium READ-ONLY monitoring mobile app in Figma for
"Fleetora — KMDI Monitoring Center", an Indonesian car-carrier fleet operations
SaaS (a MCeasy replacement) used daily by dispatchers and supervisors to MONITOR
fleet activity. No data-entry forms anywhere: no create/edit trip, no checksheet
input, no journal input. Users only log in, then view, search, filter and drill
down into operational data. The only text fields in the whole app are the login
email/password on the login screen.

VISUAL REFERENCES (match this feel, keep Fleetora branding on top)
- Light, airy tracking-app aesthetic like modern delivery-tracking apps:
  near-white warm background #F6F5F2, floating white cards with soft shadows,
  one vivid orange accent #FF6B00 used for the featured card, active tab,
  progress lines and primary buttons. Coral tints rgba(255,107,0,0.10) for chips.
- Liquid glass used sparingly and elegantly: frosted white translucent panels
  (white 55-75% opacity + backdrop blur feel, 1px white borders, soft depth
  shadows) for the floating tab bar, search bar, bottom sheet on maps, and the
  login card over photo. Everything else is clean flat white surfaces.
- Typography: Outfit family everywhere (Light/Regular/Medium/SemiBold).
  Big tight two-line screen titles (~34pt SemiBold, ink #191A18, -1% tracking),
  card titles 16-18pt SemiBold, body 13-14pt Regular #5E605A, micro labels
  10-11pt. Indonesian language UI, sentence case, Indonesian number format.
- Layout: iPhone frames 390x844, 20-24px padding, 8pt spacing, cards radius
  20-24px, pill buttons/chips/search (999px), floating pill tab bar (white glass,
  soft shadow, orange filled circle for the active tab icon). Generous
  whitespace, big touch targets, one clear focal element per screen.
  Status colors: success #3E9B4F, warning #E8A13D, danger #E5484D, info #3B82C4.

APP STRUCTURE (floating glass bottom tab bar, 5 tabs)
Beranda, Liveview, Trip, Tenko, Profil. Active tab = orange filled circle icon.
Center tab is Tenko (globe/health icon). No "+" create button anywhere.

SCREENS TO DESIGN (same system on every frame, realistic Indonesian data)
1. Login — full-screen car-carrier photo background (white truck on forest
   road) with a centered frosted-glass card: KMDI logo, "Masuk" title, subtitle,
   Email + Kata sandi fields (the ONLY inputs in the app), vivid orange
   "Masuk" button, small links "Mode demo" / "Kembali ke beranda".
2. Beranda — big two-line title "Tracking Armada", avatar + notification bell
   top-right, pill search bar ("Cari plat, driver, tujuan…"), status filter
   chips (Semua, Berangkat, Loading, Selesai), ONE featured orange card for the
   active trip: unit icon, plate "B 9569 KEH", route KCY → IKT with horizontal
   progress dots timeline, origin/destination dates, "Berangkat" pill badge.
   Below: 2x2 light stat tiles (Total Armada 502 highlighted orange, Trip Aktif,
   Leadtime Ontime 70,7%, Eco violations hari ini).
3. Liveview — full-screen light-grey map with streets, an orange route polyline
   from origin pin to destination pin, truck pin mid-route, back button glass
   circle top-left. Bottom glass sheet card: driver avatar + name, plate big,
   status dot + "Driver 3,5 km dari tujuan", ETA "15 mnt", orange call button.
4. Trip (Riwayat Ritase) — title "Riwayat Ritase", search pill + filter chips,
   ritase cards: plate big, driver small, from–to cities with dates, horizontal
   checkpoint progress (dots + line, done filled orange), status pill
   (BERANGKAT orange, SELESAI green, LOADING amber). One featured card orange.
5. Trip Detail — vertical timeline card: checkpoint rows with soft orange icon
   nodes connected by a line (Plan DCCP, Outpool, In PDC, Out PDC, Unloading),
   each with location label, date/time right-aligned, deviation minutes;
   upcoming checkpoint greyed. Below: Driver Information card (avatar, name,
   plate, area) with a big orange call button. Read-only, no edit actions.
6. Eco Driving — title + period chips (7 hari / 30 hari), donut summary card
   (total pelanggaran di tengah), 4 score tiles (Overspeed merah, Akselerasi
   biru, Pengereman kuning, Tikungan ungu), violation list rows (category icon,
   type, driver · plate, time, severity badge KRITIS/PERINGATAN/RINGAN).
7. Tenko (hasil, READ-ONLY) — score cards row (Total Checkup, Abnormal Tensi,
   Suhu Abnormal, Alkohol, NG), Pareto penyebab as compact horizontal bars,
   donut Hasil (OK green / Fit With Restriction amber / NG red) with percentage
   in the center, then abnormal driver list (avatar, name, plate · area,
   findings count). No form fields, no input button — monitoring only.
8. Profil — identity card (avatar, name, OWNER badge, email), fact rows
   (Bergabung, Login terakhir, Peran), menu rows (Data Diri, Sesi, Tentang),
   outline red "Keluar" button. View-only account info.

DOMAIN DETAILS (use realistic Indonesian sample data everywhere)
- Company: KMDI Logistics, car carriers transporting new cars between pools,
  PDCs and dealers. Areas: TMMIN, JBK, NGORO, KARAWANG, BEKASI. PDC codes:
  KCY, IKT, PTB, SCY, EKY. Plates like "B 9569 KEH". Ritase = one load cycle.
- Trip statuses: BERANGKAT, LOADING, DI_TUJUAN, SELESAI, MENUNGGU.
  Tenko results: OK, Fit With Restriction, NG. Eco severity: KRITIS,
  PERINGATAN, RINGAN. Checkpoint names stay in Indonesian operational terms:
  Plan DCCP, Outpool, In PDC, Out PDC, Unloading.

OUTPUT
Create properly named frames (01 Login, 02 Beranda, 03 Liveview, 04 Trip List,
05 Trip Detail, 06 Eco Driving, 07 Tenko Hasil, 08 Profil) with auto-layout,
consistent components (same glass card, pill button, chip, badge, search bar
styles everywhere), safe-area respected, realistic Indonesian copy/data — not
lorem ipsum. Premium, calm, fast-feeling, like a top-tier delivery tracking app,
but unmistakably Fleetora/KMDI with its orange identity. Absolutely no
data-entry forms except the login fields.
```

## Prompt lanjutan per layar (bila generator perlu satu layar per prompt)

### 02 Beranda

```text
Continue the same Fleetora mobile design system (light #F6F5F2 background,
vivid orange #FF6B00 accent, Outfit font, white floating cards, glass pill
tab bar). Design only the "Beranda" monitoring home screen, iPhone 390x844,
Indonesian UI: two-line title "Tracking Armada", avatar + bell top right,
pill search bar, status filter chips (Semua, Berangkat, Loading, Selesai),
one featured orange active-trip card with horizontal progress timeline and
plate "B 9569 KEH" KCY to IKT, then a 2x2 stat tile grid (Total Armada 502
highlighted, Trip Aktif, Leadtime Ontime, Eco hari ini). Read-only monitoring,
no inputs except search. Floating glass tab bar, Beranda active.
```

### 03 Liveview

```text
Continue the same design system. Design only the "Liveview" screen: full-bleed
light grey street map, orange route polyline between origin and destination
pins with a truck pin mid-route, glass back button top-left, bottom frosted
glass sheet with driver avatar/name, plate big, green status dot, ETA
"15 mnt" and distance, orange call button. Monitoring only, no editing.
iPhone 390x844, Indonesian labels (Jakarta, Malang style city names replaced
by pool names KCY and IKT).
```

### 04 Trip List + Detail

```text
Continue the same design system. Design two read-only screens: (1) "Riwayat
Ritase" list — search pill, filter chips, ritase cards with plate, driver,
from-to cities and dates, horizontal checkpoint progress dots, status pills
(BERANGKAT orange filled featured card, SELESAI green, LOADING amber);
(2) "Detail Trip" — vertical checkpoint timeline with orange icon nodes
(Plan DCCP, Outpool, In PDC, Out PDC, Unloading), times and deviations on the
right, upcoming step greyed, then a Driver Information card with avatar and
big orange call button. No edit/create actions anywhere. iPhone 390x844.
```

### 07 Tenko Hasil (tanpa form)

```text
Continue the same design system. Design the READ-ONLY "Tenko Hasil" monitoring
screen (no form, no inputs): five score tiles (Total Checkup, Abnormal Tensi,
Suhu Abnormal, Alkohol Terdeteksi, NG), a compact horizontal Pareto of health
abnormality causes with cumulative line, a donut Hasil Pemeriksaan with
percentage in the center (OK green, Fit With Restriction amber, NG red),
and an abnormal drivers ranked list (avatar, name, plate · area, findings
count). Indonesian labels, realistic sample data, iPhone 390x844.
```

## Alasan & batasan (jangan ikut ditempel ke Figma)

- Revisi 17 Des: input data **dikeluarkan seluruhnya** dari mobile app — Tenko
  diganti layar hasil monitoring, Trip Detail murni timeline lihat-saja, tidak
  ada tombol buat/edit di mana pun. Search/filter tetap ada (itu navigasi data,
  bukan input data). Login tetap ada karena autentikasi, bukan data-entry operasional.
- Gaya visual mengikuti referensi user di `example/mobile/` (ref1–ref5: tracking
  app terang, oranye vivid, font Outfit, tab bar pill mengambang) yang
  diselaraskan ke identitas proyek (oranye coral, tipografi latar web Jost/Archivo
  diganti Outfit khusus mobile sesuai referensi font yang dilampirkan).
- Prompt sengaja membawa konteks proyek (nama, domain car-carrier/ritase/PDC,
  palet, status) karena generator Figma tidak tahu proyek ini.
- Hasil generate Figma tetap perlu dirapikan manual: konsistensi komponen,
  safe-area, dan kontras teks di atas kaca harus dicek ulang sebelum dipakai
  sebagai acuan implementasi mobile.
