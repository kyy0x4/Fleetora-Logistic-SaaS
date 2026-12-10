# Workflow Pengembangan

## 1. Alur kerja harian
1. Pilih item dari backlog yang sudah memiliki acceptance criteria.
2. Buat branch dari `main` dengan format `tipe/ID-ringkasan`, contoh `feat/FR-002-liveview-refresh`.
3. Kerjakan perubahan kecil dan sering dikomit.
4. Buka pull request dengan deskripsi, tautan ke requirement, dan bukti pengujian.
5. Review minimal satu orang. Perubahan di modul auth, tenko, ingestion, dan perhitungan wajib review dua orang.
6. Merge setelah CI hijau.

## 2. Branching
- `main` selalu bisa dideploy ke staging.
- Branch fitur dihapus setelah merge.
- Rilis diberi tag semantik, contoh `v0.2.0`.
- Perbaikan darurat memakai branch `hotfix/` dari tag terakhir.

## 3. Konvensi commit
Format: `tipe(scope): ringkasan`. Tipe: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`.

Contoh: `feat(tenko): tambah penilaian hasil abnormal`

## 4. Definition of Ready
Item backlog siap dikerjakan jika:
- Memiliki ID requirement dari `PRD.md`.
- Acceptance criteria tertulis.
- Aturan bisnis yang relevan sudah ada di `domain-rules.md`.
- Desain tersedia di Figma jika ada UI.
- Kontrak API atau data sudah diperbarui jika ada perubahan.

## 5. Definition of Done
- Kode lolos lint dan type check.
- Unit test untuk logika bisnis, dan integration test untuk endpoint baru.
- Dokumen terkait diperbarui: `openapi.yaml`, `schema.md`, `domain-rules.md`, atau ADR.
- Tidak ada secret di kode.
- Tidak ada regresi pada uji isolasi tenant.
- Sudah diuji di staging untuk perubahan yang menyentuh alur utama.

## 6. Keputusan arsitektur
- Keputusan besar ditulis sebagai ADR baru di `03-architecture/adr/`.
- ADR diberi nomor berurutan dan tidak pernah dihapus. Jika berubah, buat ADR baru yang menggantikan.
- Perubahan aturan bisnis ditulis di `domain-rules.md` dengan versi dan tanggal.

## 7. Perubahan dokumen
- Setiap perubahan dokumen masuk lewat pull request yang sama dengan kode terkait.
- Riwayat perubahan di setiap dokumen diperbarui.

## 8. Rapat rutin
- Stand-up harian 15 menit: kemajuan, hambatan, rencana.
- Grooming mingguan: menyiapkan backlog yang siap dikerjakan.
- Review sprint dua minggu sekali dengan pengguna nyata jika memungkinkan.
- Retrospektif setiap akhir sprint.

## 9. Lingkungan dan rilis
- Dev: setiap merge ke `main` diperbarui otomatis.
- Staging: rilis kandidat, dipakai untuk uji pengguna.
- Production: rilis dengan persetujuan pemilik produk.
- Lihat `08-ops/infra.md` untuk detail deployment.

## 10. Aturan data dan kerahasiaan
- Tidak ada data nyata klien di repository, tiket, atau chat tim. Gunakan data dummy.
- Tidak ada materi, kode, atau dokumen internal dari tempat kerja pemilik proyek yang masuk ke repository ini.
- Akses ke repository dan secret dibatasi pada anggota tim.

## 11. Checklist rilis
- [ ] Semua item milestone selesai sesuai `PRD.md` bagian 13
- [ ] Uji regresi di staging selesai
- [ ] Uji isolasi tenant lulus
- [ ] Pentest atau tinjauan keamanan selesai untuk rilis besar
- [ ] Dokumen operasional diperbarui
- [ ] Rencana rollback tersedia
- [ ] Klien pilot diberi tahu tentang perubahan
