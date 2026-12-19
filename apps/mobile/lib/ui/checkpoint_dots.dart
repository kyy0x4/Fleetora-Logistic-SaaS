import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../core/theme.dart';

/// Deretan 5 titik progres checkpoint ala referensi.
///
/// - Di kartu oranye (`onOrange`): lingkaran putih; selesai berisi titik
///   oranye gelap, tahap aktif berisi ikon truk; sisa gunakan tinta transparan.
/// - Di kartu putih: titik oranye terisi untuk tahap selesai, outline untuk
///   sisanya.
class CheckpointDots extends StatelessWidget {
  const CheckpointDots({
    super.key,
    required this.stage,
    this.onOrange = false,
    this.nodes = 5,
  });

  final int stage;
  final bool onOrange;
  final int nodes;

  @override
  Widget build(BuildContext context) {
    final current = stage < nodes ? stage : -1;
    final dim = onOrange ? C.ink.withValues(alpha: 0.2) : C.outline;
    final connectorDone = onOrange ? C.surface : C.orange;

    final children = <Widget>[];
    for (var i = 0; i < nodes; i++) {
      if (i > 0) {
        children.add(
          Expanded(
            child: Container(
              height: 2,
              margin: const EdgeInsets.symmetric(horizontal: 4),
              color: i <= stage ? connectorDone : dim,
            ),
          ),
        );
      }
      children.add(_node(i, current));
    }

    return Row(children: children);
  }

  Widget _node(int i, int current) {
    if (onOrange) {
      if (i == current) {
        return Container(
          width: 28,
          height: 28,
          decoration: const BoxDecoration(
            shape: BoxShape.circle,
            color: C.surface,
            boxShadow: [BoxShadow(color: Color(0x1A191A18), blurRadius: 8, offset: Offset(0, 2))],
          ),
          child: const Icon(LucideIcons.truck, size: 14, color: C.orangeDark),
        );
      }
      if (i < stage) {
        return Container(
          width: 22,
          height: 22,
          alignment: Alignment.center,
          decoration: const BoxDecoration(shape: BoxShape.circle, color: C.surface),
          child: Container(
            width: 8,
            height: 8,
            decoration: const BoxDecoration(shape: BoxShape.circle, color: C.orangeDark),
          ),
        );
      }
      return Container(
        width: 20,
        height: 20,
        decoration: BoxDecoration(shape: BoxShape.circle, color: C.ink.withValues(alpha: 0.2)),
        alignment: Alignment.center,
        child: Container(
          width: 8,
          height: 8,
          decoration: BoxDecoration(shape: BoxShape.circle, color: C.surface.withValues(alpha: 0.7)),
        ),
      );
    }

    if (i < stage) {
      return Container(
        width: 16,
        height: 16,
        decoration: const BoxDecoration(shape: BoxShape.circle, color: C.orange),
      );
    }
    if (i == current && stage > 0) {
      return Container(
        width: 16,
        height: 16,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          border: Border.all(color: C.orange, width: 1.6),
        ),
      );
    }
    return Container(
      width: 14,
      height: 14,
      decoration: const BoxDecoration(shape: BoxShape.circle, color: C.outline),
    );
  }
}

/// Baris asal → tujuan dengan label + waktu/tanggal.
class RouteRow extends StatelessWidget {
  const RouteRow({
    super.key,
    required this.fromLabel,
    required this.fromValue,
    required this.toLabel,
    required this.toValue,
    this.muted = false,
    this.onOrange = false,
    this.showArrow = false,
  });

  final String fromLabel;
  final String fromValue;
  final String toLabel;
  final String toValue;
  final bool muted;
  final bool onOrange;
  final bool showArrow;

  @override
  Widget build(BuildContext context) {
    final labelColor = onOrange ? C.ink : (muted ? C.inkMuted : C.ink);
    final valueColor = onOrange ? C.ink : (muted ? C.inkMuted : C.ink);
    final labelStyle = AppText.labelSm.copyWith(color: labelColor.withValues(alpha: onOrange ? 1 : 0.9));
    final valueStyle = AppText.num(AppText.bodyMd).copyWith(color: valueColor);

    return Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(fromLabel, style: labelStyle, maxLines: 1, overflow: TextOverflow.ellipsis),
              Text(fromValue, style: valueStyle, maxLines: 1, overflow: TextOverflow.ellipsis),
            ],
          ),
        ),
        if (showArrow)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: S.sm),
            child: Icon(LucideIcons.arrowRight, size: 18, color: labelColor),
          ),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(toLabel, style: labelStyle, maxLines: 1, overflow: TextOverflow.ellipsis),
              Text(toValue, style: valueStyle, maxLines: 1, overflow: TextOverflow.ellipsis),
            ],
          ),
        ),
      ],
    );
  }
}
