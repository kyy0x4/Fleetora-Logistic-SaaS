/// Model data mobile + format angka/waktu Indonesia.
library;

const _bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

String fmtDate(String? iso) {
  if (iso == null || iso.isEmpty) return '—';
  final d = DateTime.tryParse(iso);
  if (d == null) return iso;
  return '${d.day} ${_bulan[d.month - 1]} ${d.year.toString().substring(2)}';
}

String fmtTime(String? t) {
  if (t == null || t.isEmpty) return '—';
  final parts = t.split(':');
  if (parts.length < 2) return t;
  return '${parts[0].padLeft(2, '0')}:${parts[1]}';
}

String fmtDev(int? dev) {
  if (dev == null) return '';
  if (dev == 0) return 'Tepat waktu';
  return '${dev > 0 ? '+' : ''}$dev mnt';
}

String fmtInt(num? v) {
  final n = v?.round() ?? 0;
  final s = n.abs().toString();
  final buf = StringBuffer();
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) buf.write('.');
    buf.write(s[i]);
  }
  return '${n < 0 ? '-' : ''}$buf';
}

String fmtPct(double v, {int decimals = 1}) =>
    '${v.toStringAsFixed(decimals).replaceAll('.', ',')}%';

/// Ringkasan beranda.
class HomeData {
  const HomeData({
    required this.totalArmada,
    required this.armadaBeroperasi,
    required this.tripAktif,
    required this.tripSelesai,
    required this.tripMenunggu,
    required this.tripLate,
    required this.leadtimePct,
    required this.ecoToday,
    required this.tenkoNg,
  });

  final int totalArmada;
  final int armadaBeroperasi;
  final int tripAktif;
  final int tripSelesai;
  final int tripMenunggu;
  final int tripLate;
  final double leadtimePct;
  final int ecoToday;
  final int tenkoNg;

  int get badgeCount => tripLate + tenkoNg;
}

/// Satu ritase.
class Trip {
  const Trip({
    required this.id,
    required this.tanggal,
    required this.nopol,
    required this.driver,
    required this.ritase,
    required this.area,
    required this.pdcMuat,
    required this.pdcBongkar,
    required this.status,
    this.avatar,
    this.planDccp,
    this.actualOutpool,
    this.actualInPdc,
    this.actualOutPdc,
    this.planUnloading,
    this.actualUnloading,
    this.devOutpool,
    this.devUnloading,
    this.loadingMinutes,
  });

  final String id;
  final String tanggal;
  final String nopol;
  final String driver;
  final String ritase;
  final String area;
  final String pdcMuat;
  final String pdcBongkar;
  final String status;
  final String? avatar;
  final String? planDccp;
  final String? actualOutpool;
  final String? actualInPdc;
  final String? actualOutPdc;
  final String? planUnloading;
  final String? actualUnloading;
  final int? devOutpool;
  final int? devUnloading;
  final int? loadingMinutes;

  /// 0 plan, 1 outpool, 2 in PDC, 3 out PDC, 4 unloading.
  int get stage {
    if (actualUnloading != null) return 4;
    if (actualOutPdc != null) return 3;
    if (actualInPdc != null) return 2;
    if (actualOutpool != null) return 1;
    return 0;
  }

  bool get isDone => status == 'SELESAI';
  String get from => pdcMuat.isEmpty ? 'Pool' : pdcMuat;
  String get to => pdcBongkar.isEmpty ? '—' : pdcBongkar;
  String get route => '$from → $to';
}

class EcoViolation {
  const EcoViolation({
    required this.plate,
    required this.driver,
    required this.jenis,
    required this.detail,
    required this.waktu,
    required this.area,
    required this.severity,
    required this.category,
    this.date,
  });

  final String plate;
  final String driver;
  final String jenis;
  final String detail;
  final String waktu;
  final String area;
  final String severity;
  final String category;
  final String? date;

  String get title {
    if (category == 'overspeed' && detail.isNotEmpty) {
      return 'Overspeed ${detail.contains('km') ? detail : '$detail km/j'}';
    }
    return jenis;
  }
}

class EcoData {
  const EcoData({
    required this.total,
    required this.overspeed,
    required this.akselerasi,
    required this.pengereman,
    required this.tikungan,
    required this.prevTotal,
    required this.days,
    required this.violations,
  });

  final int total;
  final int overspeed;
  final int akselerasi;
  final int pengereman;
  final int tikungan;
  final int prevTotal;
  final int days;
  final List<EcoViolation> violations;

  double get deltaPct => prevTotal == 0 ? 0 : ((total - prevTotal) / prevTotal) * 100;
}

class ParetoItem {
  const ParetoItem({required this.label, required this.total});
  final String label;
  final int total;
}

class TenkoDriver {
  const TenkoDriver({
    required this.name,
    required this.nopol,
    required this.area,
    required this.hasil,
    required this.findings,
    this.avatar,
    this.sistolik,
    this.diastolik,
    this.suhu,
    this.alkohol,
    this.tidur,
    this.fatigue,
    this.mata,
    this.failReason,
  });

  final String name;
  final String nopol;
  final String area;
  final String hasil;
  final int findings;
  final String? avatar;
  final int? sistolik;
  final int? diastolik;
  final double? suhu;
  final double? alkohol;
  final double? tidur;
  final String? fatigue;
  final String? mata;
  final String? failReason;
}

class TenkoData {
  const TenkoData({
    required this.total,
    required this.tensi,
    required this.suhu,
    required this.alkohol,
    required this.denyut,
    required this.ok,
    required this.fwr,
    required this.ng,
    required this.pareto,
    required this.drivers,
  });

  final int total;
  final int tensi;
  final int suhu;
  final int alkohol;
  final int denyut;
  final int ok;
  final int fwr;
  final int ng;
  final List<ParetoItem> pareto;
  final List<TenkoDriver> drivers;

  double get okPct => total == 0 ? 0 : (ok / total) * 100;
}

/// Hasil tenko terakhir untuk satu nopol (dipakai detail trip).
class TenkoCheck {
  const TenkoCheck({
    required this.hasil,
    required this.tanggal,
    this.sistolik,
    this.diastolik,
    this.suhu,
    this.alkohol,
    this.failReason,
  });

  final String hasil;
  final String? tanggal;
  final int? sistolik;
  final int? diastolik;
  final double? suhu;
  final double? alkohol;
  final String? failReason;
}

int asInt(dynamic v) => (v as num?)?.toInt() ?? 0;
double asDouble(dynamic v) => (v as num?)?.toDouble() ?? 0;
String asStr(dynamic v) => v?.toString() ?? '';
String? asStrOrNull(dynamic v) {
  final s = v?.toString();
  return (s == null || s.isEmpty) ? null : s;
}
