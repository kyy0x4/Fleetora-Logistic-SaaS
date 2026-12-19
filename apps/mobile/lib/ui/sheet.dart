import 'package:flutter/material.dart';

import '../core/theme.dart';

/// Bottom sheet kaca (kartu putih membulat 24 dengan handle) untuk
/// detail drill-down / aksi filter.
Future<T?> showGlassSheet<T>(
  BuildContext context, {
  required WidgetBuilder builder,
  String? title,
}) {
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    backgroundColor: Colors.transparent,
    barrierColor: C.ink.withValues(alpha: 0.32),
    sheetAnimationStyle: const AnimationStyle(
      duration: Duration(milliseconds: 320),
      reverseDuration: Duration(milliseconds: 200),
    ),
    builder: (ctx) {
      final mq = MediaQuery.of(ctx);
      return Padding(
        padding: EdgeInsets.only(bottom: mq.viewInsets.bottom),
        child: Align(
          alignment: Alignment.bottomCenter,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 430),
            child: Container(
              margin: const EdgeInsets.all(12),
              padding: const EdgeInsets.fromLTRB(S.xl, 10, S.xl, S.xl),
              decoration: BoxDecoration(
                color: C.surface,
                borderRadius: BorderRadius.circular(28),
                boxShadow: Shadows.glass,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      margin: const EdgeInsets.only(bottom: S.lg),
                      decoration: BoxDecoration(
                        color: C.ink.withValues(alpha: 0.16),
                        borderRadius: BorderRadius.circular(R.pill),
                      ),
                    ),
                  ),
                  if (title != null) ...[
                    Text(title, style: AppText.titleLg),
                    const SizedBox(height: S.md),
                  ],
                  Flexible(child: SingleChildScrollView(child: builder(ctx))),
                ],
              ),
            ),
          ),
        ),
      );
    },
  );
}

/// Baris fakta label–nilai di dalam kartu/sheet.
class FactRow extends StatelessWidget {
  const FactRow({
    super.key,
    required this.label,
    required this.value,
    this.valueColor,
    this.last = false,
  });

  final String label;
  final String value;
  final Color? valueColor;
  final bool last;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.symmetric(vertical: last ? 0 : S.md),
      decoration: BoxDecoration(
        border: last
            ? null
            : const Border(bottom: BorderSide(color: C.outline)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Text(
              label,
              style: AppText.bodyMd.copyWith(color: C.inkMuted),
            ),
          ),
          const SizedBox(width: S.md),
          Flexible(
            child: Text(
              value,
              textAlign: TextAlign.right,
              style: AppText.num(AppText.labelMd)
                  .copyWith(color: valueColor ?? C.ink),
            ),
          ),
        ],
      ),
    );
  }
}
