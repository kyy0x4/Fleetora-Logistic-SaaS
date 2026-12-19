import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../core/motion.dart';
import '../core/theme.dart';

Tone statusTone(String status) => switch (status) {
  'SELESAI' => Tone.success,
  'DI_TUJUAN' => Tone.info,
  'LOADING' => Tone.warning,
  'MENUNGGU' => Tone.neutral,
  'BERANGKAT' => Tone.orange,
  _ => Tone.neutral,
};

String statusLabel(String status) => status.replaceAll('_', ' ');

/// Pill status kecil (12/14, padding 12×4).
class StatusPill extends StatelessWidget {
  const StatusPill({
    super.key,
    required this.label,
    this.tone = Tone.neutral,
    this.onOrange = false,
  });

  factory StatusPill.status(String status, {bool onOrange = false}) =>
      StatusPill(
        label: statusLabel(status),
        tone: statusTone(status),
        onOrange: onOrange,
      );

  final String label;
  final Tone tone;

  /// Di atas kartu oranye: pill putih dengan teks gelap.
  final bool onOrange;

  @override
  Widget build(BuildContext context) {
    final pair = tonePair(tone);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: S.md, vertical: S.xs),
      decoration: BoxDecoration(
        color: onOrange ? C.surface : pair.bg,
        borderRadius: BorderRadius.circular(R.pill),
      ),
      child: Text(
        label,
        style: AppText.labelSm.copyWith(color: onOrange ? C.ink : pair.fg),
      ),
    );
  }
}

/// Pill netral putih (mis. "38 aktif", "94,2% OK").
class MetaPill extends StatelessWidget {
  const MetaPill({super.key, required this.text, this.icon, this.color});

  final String text;
  final IconData? icon;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: S.md, vertical: S.xs),
      decoration: BoxDecoration(
        color: color ?? C.surface,
        borderRadius: BorderRadius.circular(R.pill),
        boxShadow: Shadows.subtle,
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 14, color: C.inkMuted),
            const SizedBox(width: 6),
          ],
          Text(text, style: AppText.labelMd.copyWith(color: C.inkMuted)),
        ],
      ),
    );
  }
}

/// Baris chip filter: aktif = tinta gelap + teks putih.
class FilterChips extends StatelessWidget {
  const FilterChips({
    super.key,
    required this.options,
    required this.value,
    required this.onChanged,
    this.compact = false,
  });

  final List<String> options;
  final String value;
  final ValueChanged<String> onChanged;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final reduced = Motion.reduced(context);
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          for (final option in options)
            Padding(
              padding: const EdgeInsets.only(right: S.sm),
              child: Pressable(
                scale: 0.93,
                onTap: () {
                  if (value != option) HapticFeedback.selectionClick();
                  onChanged(option);
                },
                child: AnimatedContainer(
                  duration: reduced
                      ? Duration.zero
                      : const Duration(milliseconds: 200),
                  curve: Curves.easeOut,
                  padding: EdgeInsets.symmetric(
                    horizontal: compact ? S.md : S.lg,
                    vertical: S.sm,
                  ),
                  decoration: BoxDecoration(
                    color: value == option ? C.ink : C.surface,
                    borderRadius: BorderRadius.circular(R.pill),
                    boxShadow: value == option ? null : Shadows.subtle,
                  ),
                  child: AnimatedDefaultTextStyle(
                    duration: reduced
                        ? Duration.zero
                        : const Duration(milliseconds: 200),
                    curve: Curves.easeOut,
                    style: (compact ? AppText.labelSm : AppText.labelMd)
                        .copyWith(
                          color: value == option ? C.surface : C.inkMuted,
                        ),
                    child: Text(option),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
