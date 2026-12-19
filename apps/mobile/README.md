# Fleetora Mobile (Flutter, Android dulu)

Aplikasi monitoring armada KMDI untuk Android — **read-only**: memantau
ringkasan operasional, liveview, riwayat ritase, eco driving, hasil tenko, dan
profil. Tidak ada form input data di aplikasi ini (satu-satunya field teks
adalah login).

Backend-nya Supabase yang sama dengan web (`apps/web`): Auth + PostgREST/RPC
`fleetora_*` + view, dilindungi RLS. Semua akses data lewat satu repository
(`lib/data/repository.dart`) yang mencerminkan hook web
(`apps/web/src/components/dashboard/hooks.ts`); mode demo selalu memakai data
contoh lokal (`lib/data/demo.dart`) tanpa memanggil Supabase.

Desain mengikuti referensi `Example/mobile/*/code.html` (tidak ter-commit):
ground `#F6F5F2`, oranye `#FF6B00`, aksen tinta `#191A18` untuk teks di atas
oranye, kartu putih tanpa border dengan shadow lembut, font **Outfit** yang
di-bundle di `assets/fonts/`.

## Layar

| Layar | Isi |
|---|---|
| Login | Kartu kaca di atas gradien lembut **tanpa gambar**, field pill, error banner, tombol Mode demo |
| Beranda | Judul 2 baris + avatar + bell notifikasi, search pill, chip status, kartu trip unggulan oranye (checkpoint + rute), 4 stat tile (Total Armada, Trip Aktif, Leadtime Ontime, Eco hari ini), daftar ritase lain |
| Liveview | Peta rute penuh (CustomPainter, ilustratif sampai telemetri GPS tersedia), pin truk berdenyut, sheet kaca driver + ETA/ritase |
| Tenko Hasil | Total checkup + %OK, 4 tile temuan, donut distribusi OK/FWR/NG, Pareto penyebab (kesehatan saja), daftar driver perlu perhatian + sheet detail tanda vital |
| Riwayat Ritase | Daftar ritase dengan search + chip status, kartu unggulan oranye, kartu putih dengan checkpoint dots |
| Detail Trip | Timeline 5 checkpoint (plan DCCP, outpool, in PDC, out PDC, unloading) dengan deviasi, status Tenko per nopol, info driver + tombol hubungi |
| Eco Driving | Periode 7/30 hari, donut + legend kategori, 4 tile skor, daftar pelanggaran + sheet detail |
| Profil | Kartu identitas, informasi akun, menu Data Diri / Sesi & Keamanan / Tentang Aplikasi, tombol Keluar |

Navigasi: tab bar kaca mengambang 5 ikon tanpa label (Beranda, Liveview,
Tenko, Trip, Profil) — tab aktif berupa lingkaran oranye dengan ikon tinta
gelap. Detail trip dan Eco Driving dibuka di atas shell (tanpa tab bar).

## Menjalankan lokal

```bash
# dari folder apps/mobile — nilai diambil dari apps/web/.env.local (jangan di-commit)
set -a; source ../web/.env.local; set +a
flutter run \
  --dart-define=SUPABASE_URL=$VITE_SUPABASE_URL \
  --dart-define=SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
```

Tanpa dart-define aplikasi tetap jalan dalam mode demo (data contoh lokal).

## Preview cepat di browser (tanpa build APK)

Platform `web/` disertakan khusus untuk preview UI/animasi di browser (HP
maupun desktop) sebelum build APK:

```bash
set -a; source ../web/.env.local; set +a
flutter run -d web-server --web-port=8090 --web-hostname=0.0.0.0 \
  --dart-define=SUPABASE_URL=$VITE_SUPABASE_URL \
  --dart-define=SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
```

Buka `http://127.0.0.1:8090` di Mac atau `http://<IP-LAN-Mac>:8090` dari HP
di Wi-Fi yang sama. Ini server debug Flutter (bukan APK release), jadi login
kredensial live dan tombol **Mode demo** sama-sama bisa dicoba.

## Build APK

```bash
set -a; source ../web/.env.local; set +a
ARGS="--dart-define=SUPABASE_URL=$VITE_SUPABASE_URL --dart-define=SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY"

flutter build apk --release $ARGS                 # universal (~54 MB)
flutter build apk --release --split-per-abi $ARGS # arm64 (~21 MB), armeabi-v7a, x86_64
```

Hasil di `build/app/outputs/flutter-apk/` (`app-release.apk`,
`app-arm64-v8a-release.apk`, dst.). Release saat ini ditandatangani debug key
dari template — ganti dengan keystore produksi sebelum distribusi Play Store.
Izin `INTERNET` ditambahkan manual di `android/app/src/main/AndroidManifest.xml`
karena template Flutter hanya menaruhnya di manifest debug.

## Struktur

- `lib/core/theme.dart` — token warna, radius, shadow, skala tipografi Outfit, ThemeData
- `lib/core/motion.dart` — sistem gerak: masuk 260ms `cubic-bezier(0.2,0,0,1)`,
  stagger 60ms, perubahan state 140ms, chart 900ms; `Stagger`, `Pressable`, `Gap`
- `lib/core/supabase_client.dart`, `lib/core/auth.dart` — init Supabase, mode demo, stream sesi
- `lib/core/router.dart` — go_router: gerbang login + shell 5 tab + `/eco` + `/trip/:id`
- `lib/data/` — `models.dart`, `demo.dart`, `repository.dart`, `providers.dart`
- `lib/ui/` — kartu, pill/chip, search pill, donut + progress bar, checkpoint dots,
  avatar, bottom sheet kaca, tab bar, page frame
- `lib/features/` — `auth`, `home`, `liveview`, `tenko`, `trip`, `eco`, `profile`, `shell`
- `test/widget_test.dart` — tema, konsistensi data demo, komponen, render semua layar di 390×844

## Catatan

- Semua animasi menghormati `MediaQuery.disableAnimations` (reduced motion).
- Edge-to-edge Android: tab bar kaca menambah `MediaQuery.viewPadding.bottom`
  agar tidak tertutup navigation bar sistem (3 tombol/gestur); perpindahan tab
  memakai fade + slide arah tab (`AnimatedBranchContainer` di `app_shell.dart`),
  press/haptic di `Pressable` + chip, transisi skeleton→data `SwitchFade`, dan
  bar Pareto tumbuh berurutan (`ProgressBar` `delay`).
- Liveview real-time menunggu ingestion GPS trial (belum ada tabel telemetri);
  peta saat ini ilustratif dan diberi catatan di sheet.
- Login dengan kredensial benar belum teruji oleh agen (password user tidak diketahui).
- Evaluasi migrasi ke Forui / `fl_chart` / `flutter_map` tetap terbuka; repository
  layer memisahkan data dari UI.
