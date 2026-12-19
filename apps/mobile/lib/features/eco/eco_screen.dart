import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/motion.dart';
import '../../core/theme.dart';
import '../../data/models.dart';
import '../../data/providers.dart';
import '../../ui/app_card.dart';
import '../../ui/donut.dart';
import '../../ui/page.dart';
import '../../ui/pill.dart';
import '../../ui/sheet.dart';

Tone _categoryTone(String category) => switch (category) {
  'overspeed' => Tone.danger,
  'akselerasi' => Tone.info,
  'pengereman' => Tone.warning,
  _ => Tone.purple,
};

IconData _categoryIcon(String category) => switch (category) {
  'overspeed' => LucideIcons.gauge,
  'akselerasi' => LucideIcons.trendingUp,
  'pengereman' => LucideIcons.octagonAlert,
  _ => LucideIcons.cornerUpRight,
};

String _categoryLabel(String category) => switch (category) {
  'overspeed' => 'Overspeed',
  'akselerasi' => 'Akselerasi',
  'pengereman' => 'Pengereman',
  _ => 'Tikungan',
};

Tone _severityTone(String severity) => switch (severity.toUpperCase()) {
  'KRITIS' => Tone.danger,
  'PERINGATAN' => Tone.warning,
  _ => Tone.info,
};

class EcoScreen extends ConsumerStatefulWidget {
  const EcoScreen({super.key});

  @override
  ConsumerState<EcoScreen> createState() => _EcoScreenState();
}

class _EcoScreenState extends ConsumerState<EcoScreen> {
  int _days = 7;

  void _openViolation(EcoViolation v) {
    showGlassSheet<void>(
      context,
      title: 'Detail Pelanggaran',
      builder: (ctx) {
        final tone = tonePair(_categoryTone(v.category));
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(
              padding: const EdgeInsets.all(S.lg),
              decoration: BoxDecoration(
                color: tone.bg,
                borderRadius: BorderRadius.circular(R.lg),
              ),
              child: Row(
                children: [
                  Icon(_categoryIcon(v.category), size: 22, color: tone.fg),
                  const SizedBox(width: S.md),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          v.title,
                          style: AppText.titleMd.copyWith(color: tone.fg),
                        ),
                        Text(
                          _categoryLabel(v.category),
                          style: AppText.labelSm.copyWith(color: tone.fg),
                        ),
                      ],
                    ),
                  ),
                  StatusPill(
                    label: v.severity,
                    tone: _severityTone(v.severity),
                  ),
                ],
              ),
            ),
            const SizedBox(height: S.lg),
            FactRow(
              label: 'Jenis peringatan',
              value: v.jenis.isEmpty ? '—' : v.jenis,
            ),
            if (v.detail.isNotEmpty)
              FactRow(
                label: 'Detail',
                value: v.category == 'overspeed'
                    ? '${v.detail} km/j'
                    : v.detail,
              ),
            FactRow(
              label: 'Pengemudi',
              value: v.driver.isEmpty ? '—' : v.driver,
            ),
            FactRow(label: 'Nopol', value: v.plate.isEmpty ? '—' : v.plate),
            FactRow(label: 'Area', value: v.area.isEmpty ? '—' : v.area),
            FactRow(
              label: 'Waktu',
              value:
                  '${fmtTime(v.waktu)}${v.date != null ? ' · ${fmtDate(v.date)}' : ''}',
              last: true,
            ),
          ],
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final ecoAsync = ref.watch(ecoProvider(_days));

    return Scaffold(
      backgroundColor: C.ground,
      body: SafeArea(
        child: PageFrame(
          padding: const EdgeInsets.fromLTRB(S.page, S.xxl, S.page, 48),
          onRefresh: () async {
            ref.invalidate(ecoProvider(_days));
            try {
              await ref.read(ecoProvider(_days).future);
            } catch (_) {
              // FutureProvider menangani state error.
            }
          },
          children: [
            Stagger(
              index: 0,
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
                        color: C.surface,
                        boxShadow: Shadows.subtle,
                      ),
                      child: const Icon(
                        LucideIcons.arrowLeft,
                        size: 20,
                        color: C.ink,
                      ),
                    ),
                  ),
                  const SizedBox(width: S.md),
                  Expanded(
                    child: Text('Eco Driving', style: AppText.headlineLg),
                  ),
                  _PeriodChips(
                    days: _days,
                    onChanged: (v) => setState(() => _days = v),
                  ),
                ],
              ),
            ),
            const Gap(),

            SwitchFade(
              child: ecoAsync.when(
                loading: () => const _EcoSkeleton(key: ValueKey('eco-loading')),
                error: (_, _) => AppCard(
                  key: const ValueKey('eco-error'),
                  child: Column(
                    children: [
                      const Icon(
                        LucideIcons.wifiOff,
                        size: 28,
                        color: C.inkMuted,
                      ),
                      const SizedBox(height: S.md),
                      Text(
                        'Gagal memuat data eco driving.',
                        style: AppText.titleMd,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Periksa koneksi internet Anda, lalu coba lagi.',
                        style: AppText.bodyMd.copyWith(color: C.inkMuted),
                        textAlign: TextAlign.center,
                      ),
                    ],
                  ),
                ),
                data: (eco) {
                  final label = _days == 7 ? '7 Hari' : '30 Hari';
                  final delta = eco.deltaPct;
                  final hasPrev = eco.prevTotal > 0;
                  final down = delta <= 0;
                  final deltaColor = !hasPrev
                      ? C.inkMuted
                      : (down ? C.successText : C.dangerText);
                  final deltaText = !hasPrev
                      ? 'Belum ada data pembanding'
                      : '${down ? '▼' : '▲'} ${delta.abs().toStringAsFixed(1).replaceAll('.', ',')}% dari periode sebelumnya';

                  return Column(
                    key: ValueKey('eco-data-$_days'),
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      // Donut + ringkasan
                      Stagger(
                        index: 1,
                        child: AppCard(
                          child: Row(
                            children: [
                              DonutChart(
                                size: 112,
                                stroke: 12,
                                segments: [
                                  DonutSegment(
                                    eco.overspeed.toDouble(),
                                    C.danger,
                                  ),
                                  DonutSegment(
                                    eco.akselerasi.toDouble(),
                                    C.info,
                                  ),
                                  DonutSegment(
                                    eco.pengereman.toDouble(),
                                    C.warning,
                                  ),
                                  DonutSegment(
                                    eco.tikungan.toDouble(),
                                    C.purple,
                                  ),
                                ],
                                center: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Text(
                                      fmtInt(eco.total),
                                      style: AppText.num(AppText.headlineLg),
                                    ),
                                    Text(
                                      'Total',
                                      style: AppText.labelSm.copyWith(
                                        color: C.inkMuted,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: S.lg),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Text(
                                      'Pelanggaran $label',
                                      style: AppText.titleMd,
                                    ),
                                    const SizedBox(height: 3),
                                    Row(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        if (hasPrev)
                                          Padding(
                                            padding: const EdgeInsets.only(
                                              top: 2,
                                            ),
                                            child: Icon(
                                              down
                                                  ? LucideIcons.trendingDown
                                                  : LucideIcons.trendingUp,
                                              size: 13,
                                              color: deltaColor,
                                            ),
                                          ),
                                        if (hasPrev) const SizedBox(width: 4),
                                        Expanded(
                                          child: Text(
                                            deltaText,
                                            style: AppText.labelSm.copyWith(
                                              color: deltaColor,
                                            ),
                                            maxLines: 2,
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: S.md),
                                    _LegendRow(
                                      color: C.danger,
                                      label: 'Overspeed',
                                      value: eco.overspeed,
                                    ),
                                    _LegendRow(
                                      color: C.info,
                                      label: 'Akselerasi',
                                      value: eco.akselerasi,
                                    ),
                                    _LegendRow(
                                      color: C.warning,
                                      label: 'Pengereman',
                                      value: eco.pengereman,
                                    ),
                                    _LegendRow(
                                      color: C.purple,
                                      label: 'Tikungan',
                                      value: eco.tikungan,
                                      last: true,
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: S.md),

                      // 4 kartu skor
                      Stagger(
                        index: 2,
                        child: Row(
                          children: [
                            Expanded(
                              child: _ScoreTile(
                                label: 'Overspeed',
                                value: '${eco.overspeed}',
                                icon: LucideIcons.gauge,
                                tone: Tone.danger,
                              ),
                            ),
                            const SizedBox(width: S.md),
                            Expanded(
                              child: _ScoreTile(
                                label: 'Akselerasi',
                                value: '${eco.akselerasi}',
                                icon: LucideIcons.trendingUp,
                                tone: Tone.info,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: S.md),
                      Stagger(
                        index: 3,
                        child: Row(
                          children: [
                            Expanded(
                              child: _ScoreTile(
                                label: 'Pengereman',
                                value: '${eco.pengereman}',
                                icon: LucideIcons.octagonAlert,
                                tone: Tone.warning,
                              ),
                            ),
                            const SizedBox(width: S.md),
                            Expanded(
                              child: _ScoreTile(
                                label: 'Tikungan',
                                value: '${eco.tikungan}',
                                icon: LucideIcons.cornerUpRight,
                                tone: Tone.purple,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const Gap(),

                      Stagger(
                        index: 4,
                        child: SectionTitle(
                          text: 'Pelanggaran Terbaru',
                          trailing: Text(
                            '${eco.violations.length} catatan',
                            style: AppText.labelSm.copyWith(color: C.inkMuted),
                          ),
                        ),
                      ),
                      const SizedBox(height: S.md),

                      if (eco.violations.isEmpty)
                        AppCard(
                          child: Column(
                            children: [
                              const Icon(
                                LucideIcons.shieldCheck,
                                size: 28,
                                color: C.successText,
                              ),
                              const SizedBox(height: S.sm),
                              Text(
                                'Belum ada pelanggaran eco driving tercatat.',
                                style: AppText.bodyMd.copyWith(
                                  color: C.inkMuted,
                                ),
                                textAlign: TextAlign.center,
                              ),
                            ],
                          ),
                        ),

                      for (var i = 0; i < eco.violations.length; i++)
                        Padding(
                          padding: const EdgeInsets.only(bottom: S.md),
                          child: Stagger(
                            index: 5 + i,
                            begin: 0.02,
                            child: _ViolationCard(
                              violation: eco.violations[i],
                              onTap: () => _openViolation(eco.violations[i]),
                            ),
                          ),
                        ),
                    ],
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

class _PeriodChips extends StatelessWidget {
  const _PeriodChips({required this.days, required this.onChanged});

  final int days;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) {
    final reduced = Motion.reduced(context);
    Widget chip(String label, int value) {
      final active = days == value;
      return Pressable(
        haptic: true,
        onTap: () => onChanged(value),
        child: AnimatedContainer(
          duration: reduced ? Duration.zero : const Duration(milliseconds: 200),
          curve: Curves.easeOut,
          padding: const EdgeInsets.symmetric(horizontal: S.md, vertical: S.sm),
          decoration: BoxDecoration(
            color: active ? C.ink : C.surface,
            borderRadius: BorderRadius.circular(R.pill),
            boxShadow: active ? null : Shadows.subtle,
          ),
          child: AnimatedDefaultTextStyle(
            duration: reduced
                ? Duration.zero
                : const Duration(milliseconds: 200),
            curve: Curves.easeOut,
            style: AppText.labelSm.copyWith(
              color: active ? C.surface : C.inkMuted,
            ),
            child: Text(label),
          ),
        ),
      );
    }

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        chip('7 hari', 7),
        const SizedBox(width: 6),
        chip('30 hari', 30),
      ],
    );
  }
}

class _LegendRow extends StatelessWidget {
  const _LegendRow({
    required this.color,
    required this.label,
    required this.value,
    this.last = false,
  });

  final Color color;
  final String label;
  final int value;
  final bool last;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(bottom: last ? 0 : 5),
      child: Row(
        children: [
          Container(
            width: 8,
            height: 8,
            decoration: BoxDecoration(shape: BoxShape.circle, color: color),
          ),
          const SizedBox(width: 6),
          Expanded(
            child: Text(
              label,
              style: AppText.labelSm.copyWith(color: C.inkMuted),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
          Text(
            '$value',
            style: AppText.num(AppText.labelSm).copyWith(color: C.ink),
          ),
        ],
      ),
    );
  }
}

class _ScoreTile extends StatelessWidget {
  const _ScoreTile({
    required this.label,
    required this.value,
    required this.icon,
    required this.tone,
  });

  final String label;
  final String value;
  final IconData icon;
  final Tone tone;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      padding: const EdgeInsets.all(S.lg),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              IconBadge(icon: icon, size: 36, tone: tone),
              const Spacer(),
              Text(value, style: AppText.num(AppText.headlineMd)),
            ],
          ),
          const SizedBox(height: S.md),
          Text(label, style: AppText.bodyMd.copyWith(color: C.inkMuted)),
        ],
      ),
    );
  }
}

class _ViolationCard extends StatelessWidget {
  const _ViolationCard({required this.violation, required this.onTap});

  final EcoViolation violation;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final time = fmtTime(violation.waktu);
    final date = fmtDate(violation.date);
    return AppCard(
      padding: const EdgeInsets.all(S.lg),
      onTap: onTap,
      child: Row(
        children: [
          IconBadge(
            icon: _categoryIcon(violation.category),
            size: 40,
            tone: _categoryTone(violation.category),
          ),
          const SizedBox(width: S.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  violation.title,
                  style: AppText.titleMd,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 2),
                Text(
                  '${violation.driver} · ${violation.plate}',
                  style: AppText.bodyMd.copyWith(color: C.inkMuted),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 2),
                Text(
                  '$time · ${violation.area}${violation.date != null ? ' · $date' : ''}',
                  style: AppText.num(AppText.labelSm)
                      .copyWith(color: C.inkSubtle),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
          const SizedBox(width: S.sm),
          StatusPill(
            label: violation.severity,
            tone: _severityTone(violation.severity),
          ),
        ],
      ),
    );
  }
}

class _EcoSkeleton extends StatelessWidget {
  const _EcoSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    Widget box(double h, [double r = R.xl]) => Container(
      height: h,
      decoration: BoxDecoration(
        color: C.surfaceContainer,
        borderRadius: BorderRadius.circular(r),
      ),
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        box(170),
        const SizedBox(height: S.md),
        Row(
          children: [
            Expanded(child: box(104)),
            const SizedBox(width: S.md),
            Expanded(child: box(104)),
          ],
        ),
        const SizedBox(height: S.md),
        Row(
          children: [
            Expanded(child: box(104)),
            const SizedBox(width: S.md),
            Expanded(child: box(104)),
          ],
        ),
        const SizedBox(height: S.xl),
        box(84),
        const SizedBox(height: S.md),
        box(84),
      ],
    );
  }
}
