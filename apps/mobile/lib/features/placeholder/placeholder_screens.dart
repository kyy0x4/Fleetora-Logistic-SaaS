import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/supabase_client.dart';
import '../../core/theme.dart';
import '../dashboard/dashboard_repository.dart';

Widget _anim(bool reduced, int step, Widget child) {
  if (reduced) return child;
  return child
      .animate()
      .fadeIn(duration: 300.ms, curve: Curves.easeInOutCubic, delay: (step * 80).ms, begin: 0.25)
      .slideY(begin: 0.05, end: 0, duration: 300.ms, curve: Curves.easeInOutCubic, delay: (step * 80).ms);
}

class LiveviewScreen extends ConsumerWidget {
  const LiveviewScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final reduced = MediaQuery.maybeOf(context)?.disableAnimations ?? false;
    return Scaffold(
      backgroundColor: FleetoraColors.ground,
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(FleetoraSpacing.pageMargin, FleetoraSpacing.xl, FleetoraSpacing.pageMargin, 120),
          children: [
            _anim(reduced, 0, const Text('Liveview', style: TextStyle(fontSize: 30, height: 36 / 30, letterSpacing: -0.3, fontWeight: FontWeight.w600, color: FleetoraColors.ink))),
            const SizedBox(height: FleetoraSpacing.lg),
            _anim(
              reduced,
              1,
              Container(
                height: 300,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [Color(0xFFE8E9E2), Color(0xFFD8DCD2)],
                  ),
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(color: FleetoraColors.outline),
                ),
                child: Stack(
                  children: [
                    // Garis rute dekoratif
                    Positioned.fill(
                      child: CustomPaint(painter: _RoutePainter()),
                    ),
                    Center(
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: FleetoraSpacing.lg, vertical: FleetoraSpacing.md),
                        decoration: BoxDecoration(
                          color: FleetoraColors.surface.withValues(alpha: 0.88),
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: FleetoraColors.surface),
                        ),
                        child: const Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(LucideIcons.satellite, size: 26, color: FleetoraColors.brandOrange),
                            SizedBox(height: 8),
                            Text('GPS trial segera hadir', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: FleetoraColors.ink)),
                            SizedBox(height: 4),
                            Text(
                              'Posisi real-time dari perangkat armada\nsedang disiapkan (trial 2–5 unit).',
                              textAlign: TextAlign.center,
                              style: TextStyle(fontSize: 11, height: 1.5, color: FleetoraColors.inkMuted),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _RoutePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()
      ..moveTo(size.width * 0.18, size.height * 0.78)
      ..cubicTo(size.width * 0.38, size.height * 0.55, size.width * 0.42, size.height * 0.68, size.width * 0.58, size.height * 0.45)
      ..cubicTo(size.width * 0.72, size.height * 0.28, size.width * 0.7, size.height * 0.3, size.width * 0.82, size.height * 0.2);
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3
      ..strokeCap = StrokeCap.round
      ..color = FleetoraColors.brandOrange.withValues(alpha: 0.55);
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class TenkoHasilScreen extends ConsumerWidget {
  const TenkoHasilScreen({super.key});

  Future<Map<String, dynamic>?> _fetchKpi() async {
    final client = supabaseClient;
    if (isDemoMode || client == null) return null;
    final data = await client.rpc('fleetora_tenko_kpi');
    final rows = (data as List).cast<Map<String, dynamic>>();
    return rows.isEmpty ? null : rows.first;
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final reduced = MediaQuery.maybeOf(context)?.disableAnimations ?? false;
    final demo = ref.watch(demoModeProvider);

    return Scaffold(
      backgroundColor: FleetoraColors.ground,
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(FleetoraSpacing.pageMargin, FleetoraSpacing.xl, FleetoraSpacing.pageMargin, 120),
          children: [
            _anim(reduced, 0, const Text('Tenko Hasil', style: TextStyle(fontSize: 30, height: 36 / 30, letterSpacing: -0.3, fontWeight: FontWeight.w600, color: FleetoraColors.ink))),
            const SizedBox(height: 6),
            _anim(
              reduced,
              1,
              const Text(
                'Hasil pemeriksaan kesehatan driver & assistant (read-only).',
                style: TextStyle(fontSize: 12, color: FleetoraColors.inkMuted),
              ),
            ),
            const SizedBox(height: FleetoraSpacing.lg),
            _anim(
              reduced,
              2,
              FutureBuilder<Map<String, dynamic>?>(
                future: _fetchKpi(),
                builder: (context, snapshot) {
                  final data = snapshot.data;
                  final total = data?['total'] as num?;
                  final tensi = data?['abnormal_tensi'] as num?;
                  final tidakLayak = data?['tidak_layak'] as num?;
                  return Container(
                    padding: const EdgeInsets.all(FleetoraSpacing.xl),
                    decoration: BoxDecoration(
                      color: FleetoraColors.surface,
                      borderRadius: BorderRadius.circular(24),
                      border: Border.all(color: FleetoraColors.outline),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        _FactRow(label: 'Total checkup (30 hari)', value: snapshot.connectionState == ConnectionState.waiting ? '…' : (total?.toInt().toString() ?? (demo ? '286 (demo)' : '—'))),
                        _FactRow(label: 'Abnormal tensi', value: tensi?.toInt().toString() ?? (demo ? '74 (demo)' : '—')),
                        _FactRow(label: 'Tidak layak (NG)', value: tidakLayak?.toInt().toString() ?? (demo ? '4 (demo)' : '—'), last: true),
                        const SizedBox(height: FleetoraSpacing.md),
                        const Text(
                          'Pareto, donut hasil, dan daftar driver abnormal ada di Dashboard Tenko versi web.',
                          style: TextStyle(fontSize: 11, height: 1.5, color: FleetoraColors.inkSubtle),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _FactRow extends StatelessWidget {
  const _FactRow({required this.label, required this.value, this.last = false});

  final String label;
  final String value;
  final bool last;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 12),
      decoration: BoxDecoration(
        border: last ? null : const Border(bottom: BorderSide(color: FleetoraColors.outline)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: const TextStyle(fontSize: 12, color: FleetoraColors.inkMuted)),
          Text(value, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: FleetoraColors.ink)),
        ],
      ),
    );
  }
}

class ProfilScreen extends ConsumerWidget {
  const ProfilScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final reduced = MediaQuery.maybeOf(context)?.disableAnimations ?? false;
    final user = supabaseClient?.auth.currentUser;
    final demo = ref.watch(demoModeProvider);
    final email = user?.email ?? (demo ? 'demo@kmdi-logistics.co.id' : '—');

    return Scaffold(
      backgroundColor: FleetoraColors.ground,
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(FleetoraSpacing.pageMargin, FleetoraSpacing.xl, FleetoraSpacing.pageMargin, 120),
          children: [
            _anim(reduced, 0, const Text('Profil', style: TextStyle(fontSize: 30, height: 36 / 30, letterSpacing: -0.3, fontWeight: FontWeight.w600, color: FleetoraColors.ink))),
            const SizedBox(height: FleetoraSpacing.lg),
            _anim(
              reduced,
              1,
              Container(
                padding: const EdgeInsets.all(FleetoraSpacing.xl),
                decoration: BoxDecoration(
                  color: FleetoraColors.surface,
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(color: FleetoraColors.outline),
                ),
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 30,
                      backgroundColor: FleetoraColors.brandOrangeTint,
                      foregroundColor: FleetoraColors.brandOrangeDark,
                      child: Text(
                        email.split('@').first.split(RegExp(r'[._-]')).where((s) => s.isNotEmpty).take(2).map((s) => s[0].toUpperCase()).join().isEmpty
                            ? 'RS'
                            : email.split('@').first.split(RegExp(r'[._-]')).where((s) => s.isNotEmpty).take(2).map((s) => s[0].toUpperCase()).join(),
                        style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                      ),
                    ),
                    const SizedBox(width: FleetoraSpacing.lg),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(email, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: FleetoraColors.ink), maxLines: 1, overflow: TextOverflow.ellipsis),
                          const SizedBox(height: 2),
                          Text(demo ? 'Mode demo · data contoh' : 'Akun perusahaan · Supabase Auth', style: const TextStyle(fontSize: 11, color: FleetoraColors.inkMuted)),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: FleetoraSpacing.lg),
            _anim(
              reduced,
              2,
              OutlinedButton(
                onPressed: () async {
                  setDemoMode(false);
                  await supabaseClient?.auth.signOut();
                },
                style: OutlinedButton.styleFrom(
                  foregroundColor: FleetoraColors.danger,
                  side: const BorderSide(color: FleetoraColors.danger),
                  minimumSize: const Size.fromHeight(50),
                ),
                child: const Text('Keluar'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
