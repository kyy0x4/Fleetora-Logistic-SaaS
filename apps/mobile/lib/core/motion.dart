import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';

import 'theme.dart';

/// Sistem gerak aplikasi (rekomendasi animasi mobile):
///
/// - **Masuk permukaan** 260ms `cubic-bezier(0.2, 0, 0, 1)` (ease-out kuat,
///   terasa cepat di awal lalu mendarat halus) + fade & geser 12px.
/// - **Stagger** 60ms antar elemen supaya mata mengikuti urutan baca.
/// - **Perubahan state** 140ms `easeOut` — cukup cepat agar tidak terasa lambat
///   saat menekan chip/tab.
/// - **Chart** 900ms `easeOutCubic` untuk donut/bar, tumbuh dari nol.
/// - Semua dihormati `MediaQuery.disableAnimations` (aksesibilitas).
abstract final class Motion {
  static const enter = Duration(milliseconds: 260);
  static const state = Duration(milliseconds: 140);
  static const chart = Duration(milliseconds: 900);
  static const curve = Cubic(0.2, 0, 0, 1);
  static const chartCurve = Curves.easeOutCubic;

  static bool reduced(BuildContext context) =>
      MediaQuery.maybeOf(context)?.disableAnimations ?? false;

  static Duration stagger(int index) => Duration(milliseconds: index * 60);
}

/// Bungkus elemen halaman agar muncul berurutan (fade + naik 12px).
class Stagger extends StatelessWidget {
  const Stagger({
    super.key,
    required this.index,
    required this.child,
    this.begin = 0.03,
  });

  final int index;
  final Widget child;
  final double begin;

  @override
  Widget build(BuildContext context) {
    if (Motion.reduced(context)) return child;
    final delay = Motion.stagger(index);
    return child
        .animate()
        .fadeIn(duration: Motion.enter, curve: Motion.curve, delay: delay)
        .slideY(
          begin: begin,
          end: 0,
          duration: Motion.enter,
          curve: Motion.curve,
          delay: delay,
        );
  }
}

/// Efek tekan `active:scale-[0.99]` seperti referensi.
class Pressable extends StatefulWidget {
  const Pressable({
    super.key,
    required this.child,
    this.onTap,
    this.onLongPress,
    this.scale = 0.97,
    this.borderRadius = R.pill,
    this.haptic = false,
  });

  final Widget child;
  final VoidCallback? onTap;
  final VoidCallback? onLongPress;
  final double scale;
  final double borderRadius;

  /// Getaran halus saat ditekan (pilihan chip/tab/menu).
  final bool haptic;

  @override
  State<Pressable> createState() => _PressableState();
}

class _PressableState extends State<Pressable> {
  bool _down = false;

  @override
  Widget build(BuildContext context) {
    if (widget.onTap == null && widget.onLongPress == null) return widget.child;
    final reduced = Motion.reduced(context);
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: widget.onTap == null
          ? null
          : () {
              if (widget.haptic) HapticFeedback.selectionClick();
              widget.onTap!();
            },
      onLongPress: widget.onLongPress,
      onTapDown: (_) => setState(() => _down = true),
      onTapUp: (_) => setState(() => _down = false),
      onTapCancel: () => setState(() => _down = false),
      child: AnimatedScale(
        scale: _down && !reduced ? widget.scale : 1,
        duration: reduced
            ? Duration.zero
            : Duration(milliseconds: _down ? 90 : 190),
        curve: Curves.easeOut,
        child: widget.child,
      ),
    );
  }
}

/// Jarak vertikal antar blok halaman (default 20 seperti `gap-gutter-xl`).
class Gap extends StatelessWidget {
  const Gap({super.key, this.height = S.xl});
  final double height;

  @override
  Widget build(BuildContext context) => SizedBox(height: height);
}
