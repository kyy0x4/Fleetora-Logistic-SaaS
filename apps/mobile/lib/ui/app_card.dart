import 'dart:ui';

import 'package:flutter/material.dart';

import '../core/motion.dart';
import '../core/theme.dart';

/// Kartu putih standar referensi: radius 24, padding 20, shadow lembut,
/// tanpa border.
class AppCard extends StatelessWidget {
  const AppCard({
    super.key,
    required this.child,
    this.color = C.surface,
    this.padding = const EdgeInsets.all(S.xl),
    this.radius = R.xl,
    this.shadow,
    this.onTap,
    this.onLongPress,
    this.border,
  });

  final Widget child;
  final Color color;
  final EdgeInsetsGeometry padding;
  final double radius;
  final List<BoxShadow>? shadow;
  final VoidCallback? onTap;
  final VoidCallback? onLongPress;
  final BoxBorder? border;

  @override
  Widget build(BuildContext context) {
    return Pressable(
      onTap: onTap,
      onLongPress: onLongPress,
      borderRadius: radius,
      child: Container(
        width: double.infinity,
        padding: padding,
        decoration: BoxDecoration(
          color: color,
          borderRadius: BorderRadius.circular(radius),
          boxShadow: shadow ?? Shadows.card,
          border: border,
        ),
        child: child,
      ),
    );
  }
}

/// Kartu kaca (liquid glass) untuk sheet/liveview.
class GlassCard extends StatelessWidget {
  const GlassCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(S.xl),
    this.radius = R.xl,
    this.opacity = 0.86,
    this.onTap,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final double radius;
  final double opacity;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Pressable(
      onTap: onTap,
      borderRadius: radius,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(radius),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
          child: Container(
            width: double.infinity,
            padding: padding,
            decoration: BoxDecoration(
              color: C.surface.withValues(alpha: opacity),
              borderRadius: BorderRadius.circular(radius),
              border: Border.all(color: C.surface),
              boxShadow: Shadows.glass,
            ),
            child: child,
          ),
        ),
      ),
    );
  }
}

/// Kotak ikon bertint (36–44 px) seperti referensi.
class IconBadge extends StatelessWidget {
  const IconBadge({
    super.key,
    required this.icon,
    this.size = 40,
    this.tone = Tone.orange,
    this.radius = R.md,
  });

  final IconData icon;
  final double size;
  final Tone tone;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final pair = tonePair(tone);
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: pair.bg,
        borderRadius: BorderRadius.circular(radius),
      ),
      child: Icon(icon, size: size * 0.45, color: pair.fg),
    );
  }
}
