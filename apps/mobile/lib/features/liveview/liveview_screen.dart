import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/motion.dart';
import '../../core/theme.dart';
import '../../data/models.dart';
import '../../data/providers.dart';
import '../../ui/app_card.dart';
import '../../ui/avatar.dart';
import '../../ui/pill.dart';

/// Liveview: peta rute penuh + pin kendaraan + sheet kaca driver.
///
/// Belum ada tabel telemetri GPS, jadi rute & posisi masih ilustratif
/// (diberi catatan kecil di sheet) sementara data driver/ritase nyata.
class LiveviewScreen extends ConsumerWidget {
  const LiveviewScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final trips = ref.watch(tripsProvider).asData?.value ?? const <Trip>[];
    final active = trips.where((t) => !t.isDone).firstOrNull ?? trips.firstOrNull;
    final reduced = Motion.reduced(context);

    return Scaffold(
      backgroundColor: const Color(0xFFECECE6),
      body: Stack(
        children: [
          Positioned.fill(
            child: TweenAnimationBuilder<double>(
              tween: Tween(begin: 0, end: 1),
              duration: reduced ? Duration.zero : Motion.enter * 2,
              curve: Motion.curve,
              builder: (context, t, _) => Opacity(
                opacity: t,
                child: CustomPaint(
                  painter: _MapPainter(progress: t, hasTrip: active != null),
                ),
              ),
            ),
          ),

          SafeArea(
            child: Column(
              children: [
                // Kontrol atas
                Padding(
                  padding: const EdgeInsets.fromLTRB(S.page, S.xxl, S.page, 0),
                  child: Row(
                    children: [
                      Pressable(
                        onTap: () {
                          if (context.canPop()) {
                            context.pop();
                          } else {
                            context.go('/');
                          }
                        },
                        scale: 0.94,
                        child: Container(
                          width: 44,
                          height: 44,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: C.surface.withValues(alpha: 0.88),
                            border: Border.all(color: C.surface),
                            boxShadow: Shadows.subtle,
                          ),
                          child: const Icon(LucideIcons.arrowLeft, size: 20, color: C.ink),
                        ),
                      ),
                      const Spacer(),
                      if (active != null)
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: S.md, vertical: S.xs),
                          decoration: BoxDecoration(
                            color: C.surface.withValues(alpha: 0.88),
                            borderRadius: BorderRadius.circular(R.pill),
                            border: Border.all(color: C.surface),
                            boxShadow: Shadows.subtle,
                          ),
                          child: Text(active.to, style: AppText.labelMd.copyWith(color: C.ink)),
                        ),
                    ],
                  ),
                ),

                // Pin truk di tengah rute
                Expanded(
                  child: Center(
                    child: active == null
                        ? const _EmptyState()
                        : Transform.translate(
                            offset: const Offset(0, -36),
                            child: _TruckPin(trip: active, pulse: !reduced),
                          ),
                  ),
                ),

                // Sheet kaca bawah (di atas tab bar)
                Padding(
                  padding: const EdgeInsets.fromLTRB(S.page, 0, S.page, 96),
                  child: active == null
                      ? const SizedBox.shrink()
                      : (reduced
                          ? _LiveSheet(trip: active)
                          : _LiveSheet(trip: active)
                              .animate()
                              .fadeIn(duration: Motion.enter, curve: Motion.curve, begin: 0.2)
                              .slideY(begin: 0.08, end: 0, duration: Motion.enter, curve: Motion.curve)),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState();

  @override
  Widget build(BuildContext context) {
    return GlassCard(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(LucideIcons.satellite, size: 28, color: C.orangeDark),
          const SizedBox(height: S.sm),
          Text('Belum ada trip aktif', style: AppText.titleMd),
          const SizedBox(height: 4),
          Text(
            'Liveview akan menampilkan posisi armada\nyang sedang berangkat.',
            textAlign: TextAlign.center,
            style: AppText.bodyMd.copyWith(color: C.inkMuted),
          ),
        ],
      ),
    );
  }
}

/// Pin truk oranye berdenyut + badge nopol tinta.
class _TruckPin extends StatefulWidget {
  const _TruckPin({required this.trip, required this.pulse});

  final Trip trip;
  final bool pulse;

  @override
  State<_TruckPin> createState() => _TruckPinState();
}

class _TruckPinState extends State<_TruckPin> with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1600),
  );

  @override
  void initState() {
    super.initState();
    if (widget.pulse) _controller.repeat(reverse: true);
  }

  @override
  void didUpdateWidget(covariant _TruckPin oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.pulse && !_controller.isAnimating) {
      _controller.repeat(reverse: true);
    } else if (!widget.pulse && _controller.isAnimating) {
      _controller.stop();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        SizedBox(
          width: 88,
          height: 88,
          child: Stack(
            alignment: Alignment.center,
            children: [
              // Halo berdenyut
              AnimatedBuilder(
                animation: _controller,
                builder: (_, _) {
                  final v = _controller.value;
                  return Container(
                    width: 56 + 28 * v,
                    height: 56 + 28 * v,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: C.orange.withValues(alpha: 0.26 * (1 - v * 0.55)),
                    ),
                  );
                },
              ),
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: C.orange,
                  border: Border.all(color: C.surface, width: 2),
                  boxShadow: Shadows.orange,
                ),
                child: const Icon(LucideIcons.truck, size: 22, color: C.ink),
              ),
            ],
          ),
        ),
        Transform.translate(
          offset: const Offset(0, -6),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: S.sm, vertical: 3),
            decoration: BoxDecoration(
              color: C.ink,
              borderRadius: BorderRadius.circular(R.pill),
            ),
            child: Text(
              widget.trip.nopol,
              style: AppText.num(AppText.labelSm).copyWith(color: C.surface),
            ),
          ),
        ),
      ],
    );
  }
}

class _LiveSheet extends StatelessWidget {
  const _LiveSheet({required this.trip});

  final Trip trip;

  void _call(BuildContext context) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Nomor telepon ${trip.driver} belum tersedia di data monitoring.'),
        duration: const Duration(seconds: 2),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final eta = trip.planUnloading != null ? fmtTime(trip.planUnloading) : '—';
    final dotColor = switch (statusTone(trip.status)) {
      Tone.success => C.success,
      Tone.warning => C.warning,
      Tone.info => C.info,
      Tone.danger => C.danger,
      _ => C.success,
    };

    return GlassCard(
      opacity: 0.88,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Baris driver
          Row(
            children: [
              Avatar(name: trip.driver, url: trip.avatar, size: 48, borderColor: C.surface),
              const SizedBox(width: S.md),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(trip.driver, style: AppText.titleMd, maxLines: 1, overflow: TextOverflow.ellipsis),
                    Text(
                      'Area ${trip.area} · ${trip.from} → ${trip.to}',
                      style: AppText.bodyMd.copyWith(color: C.inkMuted),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: S.sm),
              Pressable(
                onTap: () => _call(context),
                scale: 0.92,
                child: Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: C.orange,
                    boxShadow: Shadows.orange,
                  ),
                  child: const Icon(LucideIcons.phone, size: 18, color: C.ink),
                ),
              ),
            ],
          ),
          const SizedBox(height: S.lg),

          // Kartu kendaraan
          Container(
            padding: const EdgeInsets.all(S.lg),
            decoration: BoxDecoration(
              color: C.surface.withValues(alpha: 0.92),
              borderRadius: BorderRadius.circular(R.md),
            ),
            child: Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: C.ground,
                    borderRadius: BorderRadius.circular(R.md),
                  ),
                  child: const Icon(LucideIcons.truck, size: 22, color: C.ink),
                ),
                const SizedBox(width: S.md),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(trip.nopol, style: AppText.num(AppText.headlineMd)),
                      const SizedBox(height: 2),
                      Row(
                        children: [
                          Container(
                            width: 10,
                            height: 10,
                            decoration: BoxDecoration(shape: BoxShape.circle, color: dotColor),
                          ),
                          const SizedBox(width: S.xs),
                          Expanded(
                            child: Text(
                              'Driver menuju ${trip.to} · ${statusLabel(trip.status)}',
                              style: AppText.bodyMd.copyWith(color: C.inkMuted),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: S.lg),

          // Estimasi & ritase
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Estimasi Tiba', style: AppText.labelSm.copyWith(color: C.inkMuted)),
                    Text(eta, style: AppText.num(AppText.titleLg)),
                  ],
                ),
              ),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text('Ritase', style: AppText.labelSm.copyWith(color: C.inkMuted)),
                    Text(trip.ritase, style: AppText.num(AppText.titleLg)),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: S.md),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(LucideIcons.satellite, size: 12, color: C.inkSubtle),
              const SizedBox(width: 5),
              Flexible(
                child: Text(
                  'Rute disimulasikan · posisi GPS real-time menyusul trial telemetri',
                  style: AppText.labelSm.copyWith(color: C.inkSubtle, fontSize: 10),
                  textAlign: TextAlign.center,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// Peta ilustratif ringan mengikuti referensi (blok kota, jalan, rute oranye).
class _MapPainter extends CustomPainter {
  _MapPainter({required this.progress, required this.hasTrip});

  final double progress;
  final bool hasTrip;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(size.width / 390, size.height / 844);

    // Latar peta
    canvas.drawRect(const Rect.fromLTWH(0, 0, 390, 844), Paint()..color = const Color(0xFFECECE6));

    // Blok kota
    final block = Paint()..color = const Color(0xFFE3E3DC);
    const blocks = [
      Rect.fromLTWH(20, 30, 95, 110),
      Rect.fromLTWH(140, 40, 110, 90),
      Rect.fromLTWH(275, 25, 95, 120),
      Rect.fromLTWH(30, 175, 120, 130),
      Rect.fromLTWH(175, 165, 90, 100),
      Rect.fromLTWH(290, 180, 80, 140),
      Rect.fromLTWH(20, 340, 100, 140),
      Rect.fromLTWH(145, 300, 120, 120),
      Rect.fromLTWH(285, 350, 90, 130),
      Rect.fromLTWH(20, 530, 110, 130),
      Rect.fromLTWH(160, 530, 110, 110),
      Rect.fromLTWH(300, 530, 80, 150),
      Rect.fromLTWH(30, 700, 120, 120),
      Rect.fromLTWH(180, 690, 100, 130),
      Rect.fromLTWH(305, 720, 80, 100),
    ];
    for (final r in blocks) {
      canvas.drawRRect(RRect.fromRectAndRadius(r, const Radius.circular(8)), block);
    }

    // Jaringan jalan
    final wide = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.stroke
      ..strokeWidth = 6
      ..strokeCap = StrokeCap.round;
    void path(List<Offset> pts, Paint paint) {
      final p = Path()..moveTo(pts.first.dx, pts.first.dy);
      for (final o in pts.skip(1)) {
        p.lineTo(o.dx, o.dy);
      }
      canvas.drawPath(p, paint);
    }

    path(const [Offset(0, 155), Offset(390, 140)], wide);
    path(const [Offset(0, 320), Offset(390, 295)], wide);
    path(const [Offset(0, 475), Offset(390, 460)], wide);
    path(const [Offset(0, 500), Offset(390, 485)], wide);
    path(const [Offset(0, 640), Offset(390, 625)], wide);
    path(const [Offset(125, 0), Offset(135, 844)], wide);
    path(const [Offset(265, 0), Offset(250, 844)], wide);
    path(const [Offset(65, 0), Offset(50, 844)], wide);

    final thin = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3
      ..strokeCap = StrokeCap.round;
    path(const [Offset(0, 90), Offset(390, 75)], thin);
    path(const [Offset(0, 230), Offset(390, 225)], thin);
    path(const [Offset(0, 400), Offset(390, 385)], thin);
    path(const [Offset(200, 0), Offset(195, 844)], thin);
    path(const [Offset(330, 0), Offset(325, 844)], thin);

    if (!hasTrip) {
      canvas.restore();
      return;
    }

    // Rute oranye KCY → IKT
    final route = Path()
      ..moveTo(170, 435)
      ..cubicTo(150, 390, 120, 350, 155, 305)
      ..cubicTo(195, 255, 130, 220, 165, 185)
      ..cubicTo(200, 150, 235, 190, 255, 155)
      ..cubicTo(270, 130, 260, 115, 278, 102);

    // Gambar rute bertahap sesuai progres (efek coret dari asal ke tujuan)
    final routePaint = Paint()
      ..color = C.orange
      ..style = PaintingStyle.stroke
      ..strokeWidth = 5
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    canvas.drawPath(_partialPath(route, progress.clamp(0.0, 1.0)), routePaint);

    // Halo tujuan + titik
    canvas.drawCircle(const Offset(278, 102), 20, Paint()..color = C.orange.withValues(alpha: 0.22));
    canvas.drawCircle(const Offset(278, 102), 10, Paint()..color = C.orange);
    canvas.drawCircle(
      const Offset(278, 102),
      10,
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3,
    );

    // Titik asal
    canvas.drawCircle(const Offset(170, 435), 15, Paint()..color = C.ink);
    canvas.drawCircle(
      const Offset(170, 435),
      15,
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3,
    );

    canvas.restore();
  }

  Path _partialPath(Path source, double t) {
    if (t >= 1) return source;
    final result = Path();
    for (final metric in source.computeMetrics()) {
      result.addPath(metric.extractPath(0, metric.length * t), Offset.zero);
    }
    return result;
  }

  @override
  bool shouldRepaint(covariant _MapPainter old) => old.progress != progress || old.hasTrip != hasTrip;
}
