import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../core/motion.dart';
import '../core/theme.dart';

class DonutSegment {
  const DonutSegment(this.value, this.color);
  final double value;
  final Color color;
}

/// Donut chart dengan animasi tumbuh 900ms (+ delay opsional) dan teks tengah.
class DonutChart extends StatelessWidget {
  const DonutChart({
    super.key,
    required this.segments,
    this.size = 112,
    this.stroke = 12,
    this.center,
    this.delay = Duration.zero,
  });

  final List<DonutSegment> segments;
  final double size;
  final double stroke;
  final Widget? center;
  final Duration delay;

  @override
  Widget build(BuildContext context) {
    final reduced = Motion.reduced(context);
    const growMs = 900;
    final delayMs = delay.inMilliseconds;
    final totalMs = growMs + delayMs;

    return SizedBox(
      width: size,
      height: size,
      child: TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: 1),
        duration: reduced ? Duration.zero : Duration(milliseconds: totalMs),
        builder: (context, raw, _) {
          final local = reduced
              ? 1.0
              : ((raw * totalMs - delayMs) / growMs).clamp(0.0, 1.0);
          final eased = Motion.chartCurve.transform(local);
          return CustomPaint(
            painter: _DonutPainter(
              segments: segments,
              stroke: stroke,
              progress: eased,
            ),
            child: Center(child: center),
          );
        },
      ),
    );
  }
}

class _DonutPainter extends CustomPainter {
  _DonutPainter({
    required this.segments,
    required this.stroke,
    required this.progress,
  });

  final List<DonutSegment> segments;
  final double stroke;
  final double progress;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Rect.fromCircle(
      center: Offset(size.width / 2, size.height / 2),
      radius: (size.shortestSide - stroke) / 2,
    );

    final track = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..color = C.surfaceContainer;
    canvas.drawArc(rect, 0, math.pi * 2, false, track);

    final total = segments.fold<double>(0, (a, s) => a + s.value);
    if (total <= 0) return;

    var start = -math.pi / 2;
    for (final segment in segments) {
      if (segment.value <= 0) continue;
      final sweep = (segment.value / total) * math.pi * 2 * progress;
      final paint = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = stroke
        ..strokeCap = StrokeCap.butt
        ..color = segment.color;
      canvas.drawArc(rect, start, sweep, false, paint);
      start += sweep;
    }
  }

  @override
  bool shouldRepaint(covariant _DonutPainter old) =>
      old.progress != progress ||
      old.segments != segments ||
      old.stroke != stroke;
}

/// Bar progres tipis (10px) dengan animasi tumbuh + delay — dipakai Pareto/Eco.
class ProgressBar extends StatelessWidget {
  const ProgressBar({
    super.key,
    required this.value,
    required this.color,
    this.height = 10,
    this.track = C.surfaceContainer,
    this.delay = Duration.zero,
  });

  final double value;
  final Color color;
  final double height;
  final Color track;
  final Duration delay;

  @override
  Widget build(BuildContext context) {
    final reduced = Motion.reduced(context);
    final clamped = value.clamp(0.0, 1.0);
    const growMs = 900;
    final delayMs = delay.inMilliseconds;
    final totalMs = growMs + delayMs;

    return ClipRRect(
      borderRadius: BorderRadius.circular(R.pill),
      child: Container(
        height: height,
        color: track,
        child: TweenAnimationBuilder<double>(
          tween: Tween(begin: 0, end: 1),
          duration: reduced ? Duration.zero : Duration(milliseconds: totalMs),
          builder: (context, raw, _) {
            final local = reduced
                ? 1.0
                : ((raw * totalMs - delayMs) / growMs).clamp(0.0, 1.0);
            final eased = Motion.chartCurve.transform(local);
            return FractionallySizedBox(
              alignment: Alignment.centerLeft,
              widthFactor: clamped * eased,
              child: Container(
                decoration: BoxDecoration(
                  color: color,
                  borderRadius: BorderRadius.circular(R.pill),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}
