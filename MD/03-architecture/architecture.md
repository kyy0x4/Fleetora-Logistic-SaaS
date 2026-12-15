# Arsitektur Sistem

## 1. Gambaran umum

Sistem terdiri dari web app (dashboard dan form tenko), app Android driver, API backend, worker untuk pemrosesan data, dan penyimpanan. Setiap tenant memiliki database sendiri. Satu control plane database menyimpan pemetaan tenant dan konfigurasi koneksi.

```mermaid
flowchart LR
    subgraph Client
        WEB[Web App<br/>React + TypeScript]
        AND[App Android<br/>Driver]
    end

    subgraph Edge
        LB[Load Balancer / HTTPS]
        MQTT[MQTT Broker]
    end

    subgraph Backend
        API[API Service<br/>NestJS]
        WS[Realtime Gateway<br/>Socket.IO]
        ING[Ingestion Service]
        WRK[Worker<br/>BullMQ]
    end

    subgraph Data
        CP[(Control Plane DB)]
        T1[(Tenant DB A<br/>Postgres + PostGIS + Timescale)]
        T2[(Tenant DB B)]
        REDIS[(Redis<br/>cache posisi terakhir, antrean)]
        S3[(Object Storage<br/>foto, PDF, export)]
    end

    WEB --> LB --> API
    WEB <--> WS
    AND -->|posisi batch via HTTPS| LB --> ING
    AND -.->|opsional tahap lanjut| MQTT --> ING
    API --> CP
    API --> T1
    API --> T2
    ING --> REDIS
    ING --> T1
    ING --> T2
    WRK --> T1
    WRK --> T2
    WRK --> S3
    WS --> REDIS
```

## 2. Komponen

| Komponen | Teknologi | Tanggung jawab |
|---|---|---|
| Web app | React, TypeScript, Vite, shadcn/ui, ECharts, Leaflet | Dashboard, liveview, form tenko |
| App Android | Kotlin, foreground service | Tracking GPS, buffer offline, tombol mulai dan selesai trip |
| API service | NestJS, TypeScript | Auth, CRUD, query dashboard, validasi bisnis |
| Realtime gateway | Socket.IO | Kirim posisi terbaru ke dashboard |
| Ingestion service | NestJS (modul terpisah) | Terima batch GPS, validasi, filter kualitas, simpan |
| Worker | BullMQ di atas Redis | Hitung ringkasan trip, deteksi geofence, eco driving, CO2, ekspor |
| Control plane DB | PostgreSQL | Tenant, koneksi, feature flag, versi aturan |
| Tenant DB | PostgreSQL, PostGIS, TimescaleDB | Data operasional satu tenant |
| Redis | Redis | Cache posisi terakhir, antrean job, rate limit |
| Object storage | S3-compatible | Foto checksheet, PDF, file ekspor |
| Auth | Keycloak atau Supabase Auth | Login, SSO, token |
| Observability | Prometheus, Grafana, Loki, Sentry | Metrik, log, error |

Catatan: MQTT dipakai hanya jika perangkat dedicated masuk di tahap lanjut. Tahap merintis cukup HTTPS batch dari app Android.

## 3. Alur data utama

### 3.1 Dari GPS sampai liveview
1. App Android mengumpulkan titik GPS setiap 10 detik saat bergerak.
2. Titik dikirim dalam batch ke Ingestion service dengan idempotency key.
3. Ingestion memvalidasi format, memeriksa akurasi, dan membuang titik tidak valid.
4. Titik valid disimpan di tenant DB dan posisi terakhir diperbarui di Redis.
5. Realtime gateway mengirim posisi baru ke dashboard yang sedang membuka liveview tenant tersebut.

### 3.2 Dari trip selesai ke dashboard performa
1. Driver menutup trip di app, atau sistem menandai selesai di checkpoint akhir.
2. Worker menghitung ontime atau delay per checkpoint, leadtime, eco driving, dan CO2 sesuai `domain-rules.md`.
3. Hasil ditulis ke tabel ringkasan.
4. Dashboard membaca tabel ringkasan, bukan menghitung ulang dari titik mentah.

### 3.3 Tenko
1. Petugas mengisi checksheet di web.
2. API menilai hasil berdasarkan template tenant.
3. Jika Abnormal, status trip menjadi Ditahan dan supervisor menerima notifikasi.
4. Hasil tersimpan sebagai record baru. Koreksi membuat revisi baru.

## 4. Multi-tenant

> Koreksi 16 Des 2026: audit database live (`saas-database-audit.md`) merekomendasikan **pooled multi-tenancy** (`tenant_id` + RLS) untuk fase awal SaaS, bukan database per tenant seperti desain awal di bawah; silo hanya untuk klien enterprise nanti. Database saat ini juga belum memiliki `tenant_id` sama sekali — lihat jalur migrasi bertahap di dokumen audit tersebut.

- Setiap request membawa identitas pengguna. Middleware menentukan tenant dari token atau pemilihan tenant.
- Koneksi database diambil dari control plane dan di-cache per tenant.
- Tidak ada query yang menggabungkan data dua tenant. Query lintas tenant hanya dilakukan di control plane untuk keperluan administrasi vendor.
- Setiap tabel tenant tidak memiliki kolom `tenant_id` karena sudah terisolasi di level database. Ini disederhanakan di ADR-002.

## 5. Skalabilitas dan batas

- Ingestion dan worker bisa dijalankan horizontal.
- Partisi tabel titik GPS per minggu atau per hari memakai Timescale hypertable.
- Redis hanya menyimpan posisi terakhir, bukan riwayat.
- Target awal sesuai PRD: 50 tenant, 2.000 armada aktif, 20.000 titik per menit.

## 6. Keamanan dan privasi

Lihat `06-security/security-baseline.md` dan `06-security/privacy.md`. Ringkasan: TLS di semua koneksi, enkripsi data sensitif saat disimpan, audit log untuk perubahan penting, secret disimpan di secret manager.

## 7. Deployment

Lihat `08-ops/infra.md`. Tahap awal cukup Docker di VPS atau cloud dengan satu region. Kubernetes ditunda sampai ada kebutuhan skala.

## 8. Keputusan terkait

Lihat folder `adr/`:
- ADR-001: Pilihan stack backend dan frontend
- ADR-002: Strategi database per tenant
- ADR-003: Ingestion GPS lewat HTTPS batch pada tahap merintis
- ADR-004: Deteksi eco driving di server, bukan di perangkat
- ADR-005: Label estimasi untuk data smartphone
