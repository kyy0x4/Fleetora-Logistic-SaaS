import 'package:supabase_flutter/supabase_flutter.dart';

import '../core/supabase_client.dart';
import 'demo.dart';
import 'models.dart';

/// Satu-satunya jalur data aplikasi — cermin `hooks.ts` di web.
///
/// Mode demo (atau tanpa konfigurasi Supabase) selalu mengembalikan data contoh
/// lokal tanpa memanggil jaringan.
class FleetoraRepository {
  bool get _demo => isDemoMode;
  SupabaseClient? get _c => supabaseClient;
  bool get _offline => _demo || _c == null;

  Future<HomeData> home() async {
    if (_offline) return Demo.home;
    final c = _c!;
    final res = await Future.wait<dynamic>([
      c.rpc('fleetora_dashboard_summary'),
      c.rpc('fleetora_leadtime_trend', params: {'p_range': '30hari'}),
      c.rpc('fleetora_eco_trend', params: {'p_days': 1}),
      c.rpc('fleetora_tenko_kpi'),
    ]);

    final summary = (res[0] as List).cast<Map<String, dynamic>>();
    final lead = (res[1] as List).cast<Map<String, dynamic>>();
    final eco = (res[2] as List).cast<Map<String, dynamic>>();
    final tenko = (res[3] as List).cast<Map<String, dynamic>>();

    var ontime = 0;
    var trips = 0;
    for (final row in lead) {
      ontime += asInt(row['ontime_count']);
      trips += asInt(row['trips']);
    }

    final s = summary.isEmpty ? const <String, dynamic>{} : summary.first;
    return HomeData(
      totalArmada: asInt(s['total_armada']),
      armadaBeroperasi: asInt(s['armada_beroperasi']),
      tripAktif: asInt(s['trip_aktif']),
      tripSelesai: asInt(s['trip_selesai']),
      tripMenunggu: asInt(s['trip_menunggu']),
      tripLate: asInt(s['trip_late']),
      leadtimePct: trips == 0 ? 0 : (ontime / trips) * 100,
      ecoToday: eco.isEmpty ? 0 : asInt(eco.last['total']),
      tenkoNg: tenko.isEmpty ? 0 : asInt(tenko.first['tidak_layak']),
    );
  }

  Future<List<Trip>> trips({int limit = 60}) async {
    if (_offline) return Demo.trips;
    final data = await _c!.rpc('fleetora_dashboard_trips', params: {'p_limit': limit});
    return (data as List)
        .cast<Map<String, dynamic>>()
        .map((j) => Trip(
              id: asStr(j['id']),
              tanggal: asStr(j['tanggal']),
              nopol: asStr(j['nopol']),
              driver: asStr(j['driver']),
              ritase: asStr(j['ritase']),
              area: asStr(j['area']),
              pdcMuat: asStr(j['pdc_muat']),
              pdcBongkar: asStr(j['pdc_bongkar']),
              status: asStr(j['status']),
              avatar: asStrOrNull(j['driver_avatar']),
              planDccp: asStrOrNull(j['plan_dccp']),
              actualOutpool: asStrOrNull(j['actual_outpool']),
              actualInPdc: asStrOrNull(j['actual_in_pdc']),
              actualOutPdc: asStrOrNull(j['actual_out_pdc']),
              planUnloading: asStrOrNull(j['plan_unloading']),
              actualUnloading: asStrOrNull(j['actual_unloading']),
              devOutpool: (j['dev_outpool'] as num?)?.toInt(),
              devUnloading: (j['dev_unloading'] as num?)?.toInt(),
              loadingMinutes: (j['loading_minutes'] as num?)?.toInt(),
            ))
        .toList();
  }

  Future<EcoData> eco({int days = 7}) async {
    if (_offline) return Demo.eco;
    final c = _c!;
    final res = await Future.wait<dynamic>([
      c.rpc('fleetora_eco_trend', params: {'p_days': days * 2}),
      c
          .from('fleetora_eco_parsed')
          .select('plate,driver,jenis,detail,waktu,area,severity,category,d')
          .order('d', ascending: false)
          .order('waktu', ascending: false)
          .limit(20),
    ]);

    final rows = (res[0] as List).cast<Map<String, dynamic>>();
    final violations = (res[1] as List).cast<Map<String, dynamic>>();

    int sum(Iterable<Map<String, dynamic>> it, String key) =>
        it.fold(0, (acc, r) => acc + asInt(r[key]));

    final current = rows.length > days ? rows.sublist(rows.length - days) : rows;
    final prev = rows.length > days ? rows.sublist(0, rows.length - days) : <Map<String, dynamic>>[];

    return EcoData(
      total: sum(current, 'total'),
      overspeed: sum(current, 'overspeed'),
      akselerasi: sum(current, 'akselerasi'),
      pengereman: sum(current, 'pengereman'),
      tikungan: sum(current, 'tikungan'),
      prevTotal: sum(prev, 'total'),
      days: days,
      violations: violations
          .map((j) => EcoViolation(
                plate: asStr(j['plate']),
                driver: asStr(j['driver']),
                jenis: asStr(j['jenis']),
                detail: asStr(j['detail']),
                waktu: asStr(j['waktu']),
                area: asStr(j['area']),
                severity: asStr(j['severity']),
                category: asStr(j['category']),
                date: asStrOrNull(j['d']),
              ))
          .toList(),
    );
  }

  Future<TenkoData> tenko() async {
    if (_offline) return Demo.tenko;
    final c = _c!;
    final res = await Future.wait<dynamic>([
      c.rpc('fleetora_tenko_kpi'),
      c.rpc('fleetora_tenko_status'),
      c.rpc('fleetora_tenko_pareto'),
      c
          .from('fleetora_tenko_parsed')
          .select('driver_name,nopol,area,hasil,fail_reason,tanggal,avatar,sistolik,diastolik,suhu,alkohol,tidur,fatigue,mata')
          .neq('hasil', 'OK')
          .order('tanggal', ascending: false)
          .limit(60),
    ]);

    final kpi = (res[0] as List).cast<Map<String, dynamic>>();
    final status = (res[1] as List).cast<Map<String, dynamic>>();
    final pareto = (res[2] as List).cast<Map<String, dynamic>>();
    final rawDrivers = (res[3] as List).cast<Map<String, dynamic>>();

    final k = kpi.isEmpty ? const <String, dynamic>{} : kpi.first;
    var ok = 0;
    var fwr = 0;
    var ng = 0;
    for (final row in status) {
      switch (asStr(row['hasil'])) {
        case 'OK':
          ok += asInt(row['total']);
        case 'FIT_WITH_RESTRICTION':
          fwr += asInt(row['total']);
        case 'NG':
          ng += asInt(row['total']);
      }
    }

    // Kelompokkan temuan per driver (nopol + nama) agar daftar "perlu
    // perhatian" menampilkan jumlah temuan, bukan baris pemeriksaan.
    final grouped = <String, TenkoDriver>{};
    for (final j in rawDrivers) {
      final name = asStr(j['driver_name']);
      final nopol = asStr(j['nopol']);
      final key = '$name|$nopol';
      final existing = grouped[key];
      grouped[key] = TenkoDriver(
        name: name,
        nopol: nopol,
        area: asStr(j['area']),
        hasil: asStr(j['hasil']),
        findings: (existing?.findings ?? 0) + 1,
        avatar: asStrOrNull(j['avatar']),
        sistolik: (j['sistolik'] as num?)?.toInt(),
        diastolik: (j['diastolik'] as num?)?.toInt(),
        suhu: (j['suhu'] as num?)?.toDouble(),
        alkohol: (j['alkohol'] as num?)?.toDouble(),
        tidur: (j['tidur'] as num?)?.toDouble(),
        fatigue: asStrOrNull(j['fatigue']),
        mata: asStrOrNull(j['mata']),
        failReason: asStrOrNull(j['fail_reason']),
      );
    }
    final drivers = grouped.values.toList()
      ..sort((a, b) => b.findings.compareTo(a.findings));

    final items = pareto
        .map((j) => ParetoItem(label: _paretoLabel(asStr(j['kategori'])), total: asInt(j['total'])))
        .where((e) => e.total > 0)
        .toList()
      ..sort((a, b) => b.total.compareTo(a.total));

    return TenkoData(
      total: asInt(k['total']),
      tensi: asInt(k['abnormal_tensi']),
      suhu: asInt(k['abnormal_suhu']),
      alkohol: asInt(k['alkohol_n']),
      denyut: asInt(k['abnormal_denyut']),
      ok: ok,
      fwr: fwr,
      ng: ng,
      pareto: items.take(5).toList(),
      drivers: drivers.take(6).toList(),
    );
  }

  Future<TenkoCheck?> tenkoForNopol(String nopol) async {
    if (_offline) return Demo.tenkoCheck;
    if (nopol.trim().isEmpty) return null;
    final data = await _c!.rpc('fleetora_tenko_checks', params: {'p_search': nopol, 'p_limit': 1});
    final rows = (data as List).cast<Map<String, dynamic>>();
    if (rows.isEmpty) return null;
    final j = rows.first;
    return TenkoCheck(
      hasil: asStr(j['hasil']),
      tanggal: asStrOrNull(j['tanggal']),
      sistolik: (j['sistolik'] as num?)?.toInt(),
      diastolik: (j['diastolik'] as num?)?.toInt(),
      suhu: (j['suhu'] as num?)?.toDouble(),
      alkohol: (j['alkohol'] as num?)?.toDouble(),
      failReason: asStrOrNull(j['fail_reason']),
    );
  }

  String _paretoLabel(String raw) => switch (raw) {
        'Tensi abnormal' => 'Tekanan Darah Tinggi',
        'Suhu abnormal' => 'Suhu Tubuh > 37,5°C',
        'Alkohol terdeteksi' => 'Alkohol Terdeteksi',
        'Denyut abnormal' => 'Denyut Abnormal',
        'SpO2 rendah' => 'SpO2 Rendah',
        'Fatigue' => 'Kelelahan / Fatigue',
        'Mata' => 'Gangguan Mata',
        'Tidur kurang' => 'Kurang Tidur',
        _ => raw,
      };
}
