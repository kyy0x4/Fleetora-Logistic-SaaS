# Fleetora Mobile (Flutter, Android dulu)

Aplikasi monitoring armada KMDI untuk Android — **read-only**: memantau
ringkasan operasional, liveview/trip, eco driving, hasil tenko, dan profil.
Tidak ada form input data di aplikasi ini (satu-satunya field teks adalah login).

Backend-nya Supabase yang sama dengan web (`apps/web`): Auth + PostgREST/RPC
`fleetora_*` + Storage, dilindungi RLS. Repository Flutter
(`lib/features/dashboard/dashboard_repository.dart`) mencerminkan hook web
(`apps/web/src/components/dashboard/hooks.ts`): mode demo selalu memakai data
contoh lokal dan tidak memanggil Supabase.

## Menjalankan lokal

Sangat disarankan memakai konfigurasi dari env web agar konsisten:

```bash
# dari folder apps/mobile — nilai diambil dari apps/web/.env.local (jangan di-commit)
set -a; source ../web/.env.local; set +a
flutter run \
  --dart-define=SUPABASE_URL=$VITE_SUPABASE_URL \
  --dart-define=SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
```

Tanpa dart-define aplikasi tetap jalan dalam mode demo (data contoh).

Build APK debug:

```bash
flutter build apk --debug \
  --dart-define=SUPABASE_URL=... \
  --dart-define=SUPABASE_ANON_KEY=...
```

## Struktur

- `lib/core/theme.dart` — token desain (ground `#F6F5F2`, oranye `#FF6B00`,
  tinta `#191A18`, radius & spacing dari ekspor Figma di `MD/02-design/`)
- `lib/core/supabase_client.dart` — init Supabase + mode demo
- `lib/core/router.dart` — go_router: gerbang login + shell 5 tab
- `lib/features/auth/` — login modern minimalis tanpa gambar (gradien lembut +
  kartu kaca), animasi easeInOutCubic berurutan per elemen
- `lib/features/home/` — Beranda: ringkasan RPC, kartu trip unggulan oranye,
  daftar armada aktif
- `lib/features/trip/` — daftar ritase + detail timeline checkpoint
- `lib/features/placeholder/` — Liveview (menunggu trial GPS), Tenko Hasil
  (ringkasan RPC), Profil (sesi + keluar)
- `lib/features/shell/` — tab bar kaca mengambang (Beranda, Liveview, Trip,
  Tenko, Profil)

## Catatan

- Dependensi UI: Material 3 bertema token di atas + `lucide_icons_flutter`
  (ikon sama dengan web). Evaluasi migrasi ke **Forui** (port shadcn/ui)
  adalah langkah berikutnya setelah fondasi ini stabil — repository layer
  disiapkan agar pergantian UI kit tidak menyentuh layar.
- Liveview posisi real menunggu ingestion GPS trial (belum ada tabel telemetri).
- Animasi standar app: fade+slide 240ms easeInOutCubic, stagger 70–80ms,
  semua nonaktif untuk `prefers-reduced-motion` (disableAnimations).
