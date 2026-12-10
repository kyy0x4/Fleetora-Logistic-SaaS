# Skema Data

## 1. ERD

### 1.1 Control plane

```mermaid
erDiagram
    TENANT ||--o{ TENANT_CONNECTION : memiliki
    TENANT ||--o{ TENANT_CONFIG_VERSION : memiliki
    TENANT {
        uuid id PK
        string kode UK
        string nama
        string status
        timestamptz dibuat_pada
    }
    TENANT_CONNECTION {
        uuid id PK
        uuid tenant_id FK
        string host
        string nama_database
        string secret_ref
        string region
    }
    TENANT_CONFIG_VERSION {
        uuid id PK
        uuid tenant_id FK
        string jenis
        int versi
        jsonb isi
        timestamptz berlaku_mulai
    }
```

### 1.2 Tenant database

```mermaid
erDiagram
    CUSTOMER ||--o{ RUTE : memiliki
    CUSTOMER ||--o{ LEADTIME_STANDAR : memiliki
    RUTE ||--o{ RUTE_CHECKPOINT : terdiri_dari
    CHECKPOINT ||--o{ RUTE_CHECKPOINT : dipakai_di
    CHECKPOINT ||--o{ GEOFENCE : memiliki
    RUTE ||--o{ TRIP : dijalankan_sebagai
    ARMADA ||--o{ TRIP : dipakai_dalam
    DRIVER ||--o{ TRIP : mengemudikan
    DRIVER ||--o{ TENKO_SESI : diperiksa
    TRIP ||--o{ TRIP_CHECKPOINT : mencatat
    TRIP ||--o{ TRIP_RINGKASAN : menghasilkan
    TRIP ||--o{ EVENT_ECO : memiliki
    TRIP ||--o{ TITIK_GPS : memiliki
    ARMADA ||--o{ TITIK_GPS : mengirim
    TENKO_SESI ||--o{ TENKO_ITEM_HASIL : berisi
    TENKO_TEMPLATE ||--o{ TENKO_TEMPLATE_ITEM : terdiri_dari
    TENKO_SESI }o--|| TENKO_TEMPLATE : memakai
    TRIP ||--o| TENKO_SESI : memerlukan
    USER ||--o{ AUDIT_LOG : melakukan
    ARMADA ||--o{ KONSUMSI_BBM : memiliki
```

## 2. DDL tenant database

```sql
-- Ekstensi
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- Master data
CREATE TABLE customer (
    id UUID PRIMARY KEY,
    nama TEXT NOT NULL,
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE checkpoint (
    id UUID PRIMARY KEY,
    nama TEXT NOT NULL,
    jenis TEXT NOT NULL CHECK (jenis IN ('muat','bongkar','transit')),
    lokasi GEOGRAPHY(POINT, 4326) NOT NULL,
    radius_meter INTEGER NOT NULL DEFAULT 150 CHECK (radius_meter >= 100),
    aktif BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX idx_checkpoint_lokasi ON checkpoint USING GIST (lokasi);

CREATE TABLE rute (
    id UUID PRIMARY KEY,
    customer_id UUID NOT NULL REFERENCES customer(id),
    nama TEXT NOT NULL,
    aktif BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE rute_checkpoint (
    rute_id UUID NOT NULL REFERENCES rute(id),
    checkpoint_id UUID NOT NULL REFERENCES checkpoint(id),
    urutan INTEGER NOT NULL,
    PRIMARY KEY (rute_id, urutan)
);

CREATE TABLE leadtime_standar (
    id UUID PRIMARY KEY,
    customer_id UUID NOT NULL REFERENCES customer(id),
    rute_id UUID REFERENCES rute(id),
    durasi_menit INTEGER NOT NULL CHECK (durasi_menit > 0),
    toleransi_menit INTEGER NOT NULL DEFAULT 15,
    berlaku_mulai TIMESTAMPTZ NOT NULL,
    berlaku_sampai TIMESTAMPTZ
);

CREATE TABLE armada (
    id UUID PRIMARY KEY,
    plat_nomor TEXT NOT NULL UNIQUE,
    jenis TEXT NOT NULL,
    konsumsi_km_per_liter NUMERIC(6,2),
    faktor_emisi_kg_per_liter NUMERIC(6,3) NOT NULL DEFAULT 2.680,
    aktif BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE driver (
    id UUID PRIMARY KEY,
    nama TEXT NOT NULL,
    nomor_hp TEXT,
    user_id UUID,
    aktif BOOLEAN NOT NULL DEFAULT TRUE
);

-- Trip
CREATE TABLE trip (
    id UUID PRIMARY KEY,
    rute_id UUID NOT NULL REFERENCES rute(id),
    armada_id UUID NOT NULL REFERENCES armada(id),
    driver_id UUID NOT NULL REFERENCES driver(id),
    status TEXT NOT NULL CHECK (status IN
        ('DIJADWALKAN','TENKO_OK','DITAHAN','BERANGKAT','DI_TUJUAN','SELESAI','TIDAK_SELESAI')),
    jadwal_mulai TIMESTAMPTZ NOT NULL,
    mulai_aktual TIMESTAMPTZ,
    selesai_aktual TIMESTAMPTZ,
    aturan_versi INTEGER NOT NULL,
    dibuat_oleh UUID NOT NULL,
    dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE trip_checkpoint (
    id UUID PRIMARY KEY,
    trip_id UUID NOT NULL REFERENCES trip(id),
    checkpoint_id UUID NOT NULL REFERENCES checkpoint(id),
    urutan INTEGER NOT NULL,
    target_waktu TIMESTAMPTZ,
    tiba_aktual TIMESTAMPTZ,
    berangkat_aktual TIMESTAMPTZ,
    sumber_deteksi TEXT NOT NULL CHECK (sumber_deteksi IN ('GEOFENCE','MANUAL')),
    status_ontime TEXT CHECK (status_ontime IN ('ONTIME','DELAY','EARLY','PERLU_INPUT')),
    selisih_menit INTEGER,
    alasan_delay_id UUID,
    UNIQUE (trip_id, urutan)
);

CREATE TABLE trip_ringkasan (
    trip_id UUID PRIMARY KEY REFERENCES trip(id),
    jarak_km NUMERIC(10,2),
    durasi_menit INTEGER,
    leadtime_aktual_menit INTEGER,
    leadtime_standar_menit INTEGER,
    status_leadtime TEXT,
    skor_eco INTEGER CHECK (skor_eco BETWEEN 0 AND 100),
    bbm_liter NUMERIC(10,3),
    co2_kg NUMERIC(10,3),
    sumber_data TEXT NOT NULL CHECK (sumber_data IN ('smartphone','dedicated')),
    versi_aturan INTEGER NOT NULL,
    dihitung_pada TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Titik GPS (hypertable)
CREATE TABLE titik_gps (
    waktu_kejadian TIMESTAMPTZ NOT NULL,
    armada_id UUID NOT NULL REFERENCES armada(id),
    trip_id UUID REFERENCES trip(id),
    lokasi GEOGRAPHY(POINT, 4326) NOT NULL,
    kecepatan_kmh NUMERIC(6,2),
    heading_deg NUMERIC(5,2),
    akurasi_meter NUMERIC(7,2),
    sumber TEXT NOT NULL CHECK (sumber IN ('smartphone','dedicated')),
    idempotency_key TEXT NOT NULL,
    waktu_terima TIMESTAMPTZ NOT NULL DEFAULT now(),
    valid BOOLEAN NOT NULL DEFAULT TRUE,
    alasan_tidak_valid TEXT,
    PRIMARY KEY (armada_id, waktu_kejadian, idempotency_key)
);
SELECT create_hypertable('titik_gps', 'waktu_kejadian', chunk_time_interval => INTERVAL '1 day');
CREATE INDEX idx_gps_trip ON titik_gps (trip_id, waktu_kejadian);

-- Eco driving
CREATE TABLE event_eco (
    id UUID PRIMARY KEY,
    trip_id UUID NOT NULL REFERENCES trip(id),
    armada_id UUID NOT NULL REFERENCES armada(id),
    driver_id UUID NOT NULL REFERENCES driver(id),
    jenis TEXT NOT NULL CHECK (jenis IN ('AKSELERASI','PENGEREMAN','TIKUNGAN','KECEPATAN','IDLE')),
    waktu_mulai TIMESTAMPTZ NOT NULL,
    waktu_selesai TIMESTAMPTZ NOT NULL,
    lokasi GEOGRAPHY(POINT, 4326),
    nilai NUMERIC(10,3) NOT NULL,
    threshold_dipakai NUMERIC(10,3) NOT NULL,
    bobot_dipakai INTEGER NOT NULL,
    sumber TEXT NOT NULL CHECK (sumber IN ('smartphone','dedicated')),
    versi_aturan INTEGER NOT NULL
);

-- Tenko
CREATE TABLE tenko_template (
    id UUID PRIMARY KEY,
    nama TEXT NOT NULL,
    versi INTEGER NOT NULL,
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (nama, versi)
);

CREATE TABLE tenko_template_item (
    id UUID PRIMARY KEY,
    template_id UUID NOT NULL REFERENCES tenko_template(id),
    kode TEXT NOT NULL,
    label TEXT NOT NULL,
    tipe_input TEXT NOT NULL CHECK (tipe_input IN ('ANGKA','PILIHAN','YA_TIDAK','TEKS','KAMERA')),
    aturan JSONB NOT NULL,
    urutan INTEGER NOT NULL,
    UNIQUE (template_id, kode)
);

CREATE TABLE tenko_sesi (
    id UUID PRIMARY KEY,
    trip_id UUID REFERENCES trip(id),
    driver_id UUID NOT NULL REFERENCES driver(id),
    template_id UUID NOT NULL REFERENCES tenko_template(id),
    tanggal DATE NOT NULL,
    diisi_oleh UUID NOT NULL,
    dikonfirmasi_driver BOOLEAN NOT NULL DEFAULT FALSE,
    hasil TEXT NOT NULL CHECK (hasil IN ('NORMAL','PERHATIAN','ABNORMAL')),
    berlaku_sampai TIMESTAMPTZ NOT NULL,
    dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT now(),
    sesi_induk_id UUID REFERENCES tenko_sesi(id)
);

CREATE TABLE tenko_item_hasil (
    id UUID PRIMARY KEY,
    sesi_id UUID NOT NULL REFERENCES tenko_sesi(id),
    item_id UUID NOT NULL REFERENCES tenko_template_item(id),
    nilai JSONB NOT NULL,
    hasil TEXT NOT NULL CHECK (hasil IN ('NORMAL','PERHATIAN','ABNORMAL')),
    UNIQUE (sesi_id, item_id)
);

CREATE TABLE tenko_keputusan (
    id UUID PRIMARY KEY,
    trip_id UUID NOT NULL REFERENCES trip(id),
    sesi_id UUID NOT NULL REFERENCES tenko_sesi(id),
    keputusan TEXT NOT NULL CHECK (keputusan IN ('LANJUT','BATAL','TUNDA')),
    alasan TEXT NOT NULL,
    diputuskan_oleh UUID NOT NULL,
    diputuskan_pada TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Pengguna dan audit
CREATE TABLE app_user (
    id UUID PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    nama TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('ADMIN_KLIEN','DISPATCHER','MANAJER_OPERASIONAL','PETUGAS_TENKO','AUDITOR','DRIVER')),
    aktif BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE audit_log (
    id BIGSERIAL PRIMARY KEY,
    waktu TIMESTAMPTZ NOT NULL DEFAULT now(),
    pelaku_id UUID NOT NULL,
    aksi TEXT NOT NULL,
    entitas TEXT NOT NULL,
    entitas_id UUID,
    sebelum JSONB,
    sesudah JSONB,
    alasan TEXT,
    ip TEXT
);
-- Audit log tidak boleh diubah atau dihapus
REVOKE UPDATE, DELETE ON audit_log FROM PUBLIC;

-- Konsumsi BBM per periode
CREATE TABLE konsumsi_bbm (
    id UUID PRIMARY KEY,
    armada_id UUID NOT NULL REFERENCES armada(id),
    periode_mulai DATE NOT NULL,
    periode_sampai DATE NOT NULL,
    km_per_liter NUMERIC(6,2) NOT NULL,
    sumber TEXT NOT NULL CHECK (sumber IN ('MANUAL','AKTUAL'))
);
```

## 3. Index dan performa

- `titik_gps` memakai hypertable per hari. Index pada `(trip_id, waktu_kejadian)` dan lokasi.
- Dashboard membaca `trip_ringkasan`, bukan `titik_gps`.
- Posisi terakhir disimpan di Redis, bukan di tabel riwayat.
- Tabel `event_eco` dan `trip_checkpoint` diindeks per `trip_id` dan per rentang waktu.

## 4. Konvensi

- Primary key memakai UUID.
- Waktu disimpan dalam `TIMESTAMPTZ` (UTC).
- Enum disimpan sebagai `TEXT` dengan `CHECK`, agar mudah diubah tanpa migrasi tipe.
- Setiap perubahan skema lewat migrasi versi, tidak diubah manual.

## 5. Catatan

Nilai `berlaku_sampai` pada tenko dan leadtime memungkinkan perubahan aturan tanpa mengubah data lama. Kolom `versi_aturan` memastikan hasil perhitungan bisa dijelaskan ulang.
