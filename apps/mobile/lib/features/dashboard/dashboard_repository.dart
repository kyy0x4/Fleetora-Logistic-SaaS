import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/router.dart';
import '../../core/supabase_client.dart';

/// Ringkasan dashboard dari RPC `fleetora_dashboard_summary`.
class DashboardSummary {
  const DashboardSummary({
    required this.refDate,
    required this.totalArmada,
    required this.armadaBeroperasi,
    required this.tripAktif,
    required this.tripSelesai,
    required this.tripMenunggu,
    required this.tripLate,
  });

  final String refDate;
  final int totalArmada;
  final int armadaBeroperasi;
  final int tripAktif;
  final int tripSelesai;
  final int tripMenunggu;
  final int tripLate;

  factory DashboardSummary.fromJson(Map<String, dynamic> j) => DashboardSummary(
        refDate: (j['ref_date'] ?? '').toString(),
        totalArmada: (j['total_armada'] as num?)?.toInt() ?? 0,
        armadaBeroperasi: (j['armada_beroperasi'] as num?)?.toInt() ?? 0,
        tripAktif: (j['trip_aktif'] as num?)?.toInt() ?? 0,
        tripSelesai: (j['trip_selesai'] as num?)?.toInt() ?? 0,
        tripMenunggu: (j['trip_menunggu'] as num?)?.toInt() ?? 0,
        tripLate: (j['trip_late'] as num?)?.toInt() ?? 0,
      );

  static const demo = DashboardSummary(
    refDate: '2026-12-16',
    totalArmada: 38,
    armadaBeroperasi: 12,
    tripAktif: 12,
    tripSelesai: 26,
    tripMenunggu: 7,
    tripLate: 7,
  );
}

/// Satu ritase dari RPC `fleetora_dashboard_trips` (bentuk sama seperti journal web).
class DashboardTrip {
  const DashboardTrip({
    required this.id,
    required this.tanggal,
    required this.nopol,
    required this.driver,
    required this.ritase,
    required this.area,
    required this.pdcMuat,
    required this.pdcBongkar,
    required this.planDccp,
    required this.actualOutpool,
    required this.actualInPdc,
    required this.actualOutPdc,
    required this.planUnloading,
    required this.actualUnloading,
    required this.status,
    required this.avatar,
  });

  final String id;
  final String tanggal;
  final String nopol;
  final String driver;
  final String ritase;
  final String area;
  final String pdcMuat;
  final String pdcBongkar;
  final String? planDccp;
  final String? actualOutpool;
  final String? actualInPdc;
  final String? actualOutPdc;
  final String? planUnloading;
  final String? actualUnloading;
  final String status;
  final String? avatar;

  factory DashboardTrip.fromJson(Map<String, dynamic> j) => DashboardTrip(
        id: (j['id'] ?? '').toString(),
        tanggal: (j['tanggal'] ?? '').toString(),
        nopol: (j['nopol'] ?? '').toString(),
        driver: (j['driver'] ?? '').toString(),
        ritase: (j['ritase'] ?? '').toString(),
        area: (j['area'] ?? '').toString(),
        pdcMuat: (j['pdc_muat'] ?? '').toString(),
        pdcBongkar: (j['pdc_bongkar'] ?? '').toString(),
        planDccp: j['plan_dccp']?.toString(),
        actualOutpool: j['actual_outpool']?.toString(),
        actualInPdc: j['actual_in_pdc']?.toString(),
        actualOutPdc: j['actual_out_pdc']?.toString(),
        planUnloading: j['plan_unloading']?.toString(),
        actualUnloading: j['actual_unloading']?.toString(),
        status: (j['status'] ?? '').toString(),
        avatar: j['driver_avatar']?.toString(),
      );

  static const demoTrips = <DashboardTrip>[
    DashboardTrip(
      id: 'TRP-DEMO-1', tanggal: '2026-12-15', nopol: 'B 9123 UT', driver: 'Budi Santoso',
      ritase: 'RIT 1', area: 'JBK', pdcMuat: 'EKY', pdcBongkar: 'IKT',
      planDccp: '06:00:00', actualOutpool: '05:42:00', actualInPdc: '07:51:00', actualOutPdc: null,
      planUnloading: '09:30:00', actualUnloading: null, status: 'BERANGKAT', avatar: null,
    ),
    DashboardTrip(
      id: 'TRP-DEMO-2', tanggal: '2026-12-15', nopol: 'B 7822 KJ', driver: 'Agus Prasetyo',
      ritase: 'RIT 2', area: 'JBK', pdcMuat: 'KCY', pdcBongkar: 'PTB',
      planDccp: '09:30:00', actualOutpool: '10:14:00', actualInPdc: '11:20:00', actualOutPdc: '12:05:00',
      planUnloading: '14:00:00', actualUnloading: '13:40:00', status: 'SELESAI', avatar: null,
    ),
    DashboardTrip(
      id: 'TRP-DEMO-3', tanggal: '2026-12-15', nopol: 'B 4451 TX', driver: 'Rudi Hartono',
      ritase: 'RIT 1', area: 'TMMIN', pdcMuat: 'SCY', pdcBongkar: 'IKT',
      planDccp: '07:30:00', actualOutpool: null, actualInPdc: null, actualOutPdc: null,
      planUnloading: '11:00:00', actualUnloading: null, status: 'MENUNGGU', avatar: null,
    ),
  ];
}

/// Repository dashboard: satu-satunya jalur data layar Beranda & Trip.
/// Mode demo / tanpa konfigurasi Supabase selalu memakai data contoh.
class DashboardRepository {
  bool get _demo => isDemoMode;

  Future<DashboardSummary> fetchSummary() async {
    final client = supabaseClient;
    if (_demo || client == null) return DashboardSummary.demo;
    final data = await client.rpc('fleetora_dashboard_summary');
    final rows = (data as List).cast<Map<String, dynamic>>();
    if (rows.isEmpty) return DashboardSummary.demo;
    return DashboardSummary.fromJson(rows.first);
  }

  Future<List<DashboardTrip>> fetchTrips({int limit = 30}) async {
    final client = supabaseClient;
    if (_demo || client == null) return DashboardTrip.demoTrips;
    final data = await client.rpc('fleetora_dashboard_trips', params: {'p_limit': limit});
    return (data as List).cast<Map<String, dynamic>>().map(DashboardTrip.fromJson).toList();
  }
}

final dashboardRepositoryProvider = Provider<DashboardRepository>((ref) => DashboardRepository());

final dashboardSummaryProvider = FutureProvider<DashboardSummary>((ref) async {
  ref.watch(authStateProvider);
  ref.watch(demoModeProvider);
  return ref.watch(dashboardRepositoryProvider).fetchSummary();
});

final dashboardTripsProvider = FutureProvider<List<DashboardTrip>>((ref) async {
  ref.watch(authStateProvider);
  ref.watch(demoModeProvider);
  return ref.watch(dashboardRepositoryProvider).fetchTrips(limit: 30);
});

/// Mode demo sebagai state Riverpod yang disinkronkan dengan notifier global.
class DemoModeNotifier extends Notifier<bool> {
  @override
  bool build() {
    void listener() => state = demoModeNotifier.value;
    demoModeNotifier.addListener(listener);
    ref.onDispose(() => demoModeNotifier.removeListener(listener));
    return demoModeNotifier.value;
  }
}

final demoModeProvider = NotifierProvider<DemoModeNotifier, bool>(DemoModeNotifier.new);
