import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/motion.dart';
import '../../core/theme.dart';
import '../../data/models.dart';
import '../../data/providers.dart';
import '../../ui/app_card.dart';
import '../../ui/avatar.dart';
import '../../ui/donut.dart';
import '../../ui/page.dart';
import '../../ui/pill.dart';
import '../../ui/sheet.dart';

Tone _hasilTone(String hasil) => switch (hasil) {
  'OK' => Tone.success,
  'FIT_WITH_RESTRICTION' => Tone.warning,
  'NG' => Tone.danger,
  _ => Tone.neutral,
};

String _hasilLabel(String hasil) => switch (hasil) {
  'OK' => 'OK',
  'FIT_WITH_RESTRICTION' => 'FWR',
  'NG' => 'NG',
  _ => hasil,
};

String _numOrDash(num? v, {int decimals = 0, String unit = ''}) {
  if (v == null) return '—';
  final s = decimals == 0
      ? '${v.round()}'
      : v.toStringAsFixed(decimals).replaceAll('.', ',');
  return unit.isEmpty ? s : '$s $unit';
}

class TenkoScreen extends ConsumerWidget {
  const TenkoScreen({super.key});

  void _openDriver(BuildContext context, TenkoDriver d) {
    showGlassSheet<void>(
      context,
      title: 'Hasil Pemeriksaan',
      builder: (ctx) {
        final tone = tonePair(_hasilTone(d.hasil));
        final hasVitals =
            d.sistolik != null ||
            d.diastolik != null ||
            d.suhu != null ||
            d.alkohol != null;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Avatar(name: d.name, url: d.avatar, size: 52),
                const SizedBox(width: S.md),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        d.name,
                        style: AppText.titleLg,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      Text(
                        '${d.nopol} · ${d.area}',
                        style: AppText.num(AppText.bodyMd)
                            .copyWith(color: C.inkMuted),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: S.sm),
                StatusPill(
                  label: _hasilLabel(d.hasil),
                  tone: _hasilTone(d.hasil),
                ),
              ],
            ),
            const SizedBox(height: S.lg),
            if (d.failReason != null && d.failReason!.isNotEmpty)
              Container(
                margin: const EdgeInsets.only(bottom: S.lg),
                padding: const EdgeInsets.all(S.md),
                decoration: BoxDecoration(
                  color: tone.bg,
                  borderRadius: BorderRadius.circular(R.base),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(LucideIcons.stethoscope, size: 16, color: tone.fg),
                    const SizedBox(width: S.sm),
                    Expanded(
                      child: Text(
                        d.failReason!,
                        style: AppText.bodyMd.copyWith(
                          color: tone.fg,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            FactRow(
              label: 'Sistolik',
              value: _numOrDash(d.sistolik, unit: 'mmHg'),
            ),
            FactRow(
              label: 'Diastolik',
              value: _numOrDash(d.diastolik, unit: 'mmHg'),
            ),
            FactRow(
              label: 'Suhu tubuh',
              value: _numOrDash(d.suhu, decimals: 1, unit: '°C'),
            ),
            FactRow(
              label: 'Alkohol',
              value: d.alkohol == null
                  ? '—'
                  : (d.alkohol! > 0
                        ? '${_numOrDash(d.alkohol, decimals: 1)}%'
                        : 'Tidak terdeteksi'),
            ),
            FactRow(
              label: 'Waktu tidur',
              value: _numOrDash(d.tidur, decimals: 0, unit: 'jam'),
            ),
            FactRow(
              label: 'Fatigue',
              value: (d.fatigue == null || d.fatigue!.isEmpty)
                  ? '—'
                  : d.fatigue!,
            ),
            FactRow(
              label: 'Mata',
              value: (d.mata == null || d.mata!.isEmpty) ? '—' : d.mata!,
              last: true,
            ),
            const SizedBox(height: S.md),
            Text(
              hasVitals
                  ? 'Ambang batas: sistolik ≥130 / diastolik ≥85, suhu >37,5°C, alkohol >0.'
                  : 'Rincian tanda vital tidak tersedia pada catatan ini.',
              style: AppText.labelSm.copyWith(color: C.inkSubtle),
            ),
          ],
        );
      },
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tenkoAsync = ref.watch(tenkoProvider);

    return Scaffold(
      backgroundColor: C.ground,
      body: SafeArea(
        child: PageFrame(
          onRefresh: () async {
            ref.invalidate(tenkoProvider);
            try {
              await ref.read(tenkoProvider.future);
            } catch (_) {
              // FutureProvider menangani state error.
            }
          },
          children: [
            Stagger(
              index: 0,
              child: PageHeader(
                title: 'Tenko Hasil',
                subtitle:
                    'Rekap pemeriksaan kesehatan driver · 30 hari terakhir',
              ),
            ),
            const Gap(),

            SwitchFade(
              child: tenkoAsync.when(
                loading: () =>
                    const _TenkoSkeleton(key: ValueKey('tenko-loading')),
                error: (_, _) => AppCard(
                  key: const ValueKey('tenko-error'),
                  child: Column(
                    children: [
                      const Icon(
                        LucideIcons.wifiOff,
                        size: 28,
                        color: C.inkMuted,
                      ),
                      const SizedBox(height: S.md),
                      Text('Gagal memuat hasil Tenko.', style: AppText.titleMd),
                      const SizedBox(height: 4),
                      Text(
                        'Periksa koneksi internet Anda, lalu tarik untuk mencoba lagi.',
                        style: AppText.bodyMd.copyWith(color: C.inkMuted),
                        textAlign: TextAlign.center,
                      ),
                    ],
                  ),
                ),
                data: (tenko) => Column(
                  key: const ValueKey('tenko-data'),
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    // Total checkup oranye
                    Stagger(
                      index: 1,
                      child: AppCard(
                        color: C.orange,
                        shadow: Shadows.orange,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        'Total Checkup',
                                        style: AppText.bodyMd.copyWith(
                                          color: C.ink,
                                        ),
                                      ),
                                      const SizedBox(height: 2),
                                      Text(
                                        fmtInt(tenko.total),
                                        style: AppText.num(
                                          AppText.displayLgMobile,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: S.md,
                                    vertical: 6,
                                  ),
                                  decoration: BoxDecoration(
                                    color: C.surface,
                                    borderRadius: BorderRadius.circular(R.pill),
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Container(
                                        width: 8,
                                        height: 8,
                                        decoration: const BoxDecoration(
                                          shape: BoxShape.circle,
                                          color: C.success,
                                        ),
                                      ),
                                      const SizedBox(width: 6),
                                      Text(
                                        '${fmtPct(tenko.okPct)} OK',
                                        style: AppText.num(AppText.labelMd)
                                            .copyWith(color: C.ink),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: S.md),
                            Container(
                              height: 1,
                              color: C.ink.withValues(alpha: 0.15),
                            ),
                            const SizedBox(height: S.sm),
                            Row(
                              children: [
                                _TotalBreakdown(label: 'OK', value: tenko.ok),
                                const SizedBox(width: S.lg),
                                _TotalBreakdown(label: 'FWR', value: tenko.fwr),
                                const SizedBox(width: S.lg),
                                _TotalBreakdown(label: 'NG', value: tenko.ng),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: S.md),

                    // 4 kartu temuan
                    Stagger(
                      index: 2,
                      child: Row(
                        children: [
                          Expanded(
                            child: _FindingTile(
                              label: 'Tensi Abnormal',
                              value: tenko.tensi,
                              icon: LucideIcons.heartPulse,
                              tone: Tone.warning,
                            ),
                          ),
                          const SizedBox(width: S.md),
                          Expanded(
                            child: _FindingTile(
                              label: 'Suhu Abnormal',
                              value: tenko.suhu,
                              icon: LucideIcons.thermometer,
                              tone: Tone.danger,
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
                            child: _FindingTile(
                              label: 'Alkohol',
                              value: tenko.alkohol,
                              icon: LucideIcons.wine,
                              tone: Tone.purple,
                            ),
                          ),
                          const SizedBox(width: S.md),
                          Expanded(
                            child: _FindingTile(
                              label: 'Status NG',
                              value: tenko.ng,
                              icon: LucideIcons.triangleAlert,
                              tone: Tone.danger,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Gap(),

                    // Distribusi hasil (donut + legenda)
                    Stagger(
                      index: 4,
                      child: SectionTitle(text: 'Distribusi Hasil'),
                    ),
                    const SizedBox(height: S.md),
                    Stagger(
                      index: 5,
                      child: AppCard(
                        child: Row(
                          children: [
                            DonutChart(
                              size: 124,
                              stroke: 13,
                              segments: [
                                DonutSegment(tenko.ok.toDouble(), C.orange),
                                DonutSegment(tenko.fwr.toDouble(), C.warning),
                                DonutSegment(tenko.ng.toDouble(), C.danger),
                              ],
                              center: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    fmtPct(tenko.okPct),
                                    style: AppText.num(AppText.headlineMd),
                                  ),
                                  Text(
                                    'OK',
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
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  _DistRow(
                                    color: C.orange,
                                    label: 'OK · Layak',
                                    count: tenko.ok,
                                    total: tenko.total,
                                  ),
                                  const SizedBox(height: S.md),
                                  _DistRow(
                                    color: C.warning,
                                    label: 'FWR',
                                    sub: 'Fit With Restriction',
                                    count: tenko.fwr,
                                    total: tenko.total,
                                  ),
                                  const SizedBox(height: S.md),
                                  _DistRow(
                                    color: C.danger,
                                    label: 'NG',
                                    sub: 'Tidak Layak',
                                    count: tenko.ng,
                                    total: tenko.total,
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const Gap(),

                    // Pareto penyebab kesehatan
                    Stagger(
                      index: 6,
                      child: SectionTitle(text: 'Pareto Penyebab'),
                    ),
                    const SizedBox(height: S.md),
                    Stagger(
                      index: 7,
                      child: AppCard(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Text(
                              'Hanya temuan kesehatan — APD & dokumen tidak dihitung.',
                              style: AppText.labelSm.copyWith(
                                color: C.inkSubtle,
                              ),
                            ),
                            const SizedBox(height: S.lg),
                            if (tenko.pareto.isEmpty)
                              Text(
                                'Belum ada temuan kesehatan pada periode ini.',
                                style: AppText.bodyMd.copyWith(
                                  color: C.inkMuted,
                                ),
                              )
                            else
                              for (var i = 0; i < tenko.pareto.length; i++)
                                Padding(
                                  padding: EdgeInsets.only(
                                    bottom: i == tenko.pareto.length - 1
                                        ? 0
                                        : S.md,
                                  ),
                                  child: _ParetoBar(
                                    item: tenko.pareto[i],
                                    max: tenko.pareto.first.total,
                                    index: i,
                                  ),
                                ),
                          ],
                        ),
                      ),
                    ),
                    const Gap(),

                    // Driver perlu perhatian
                    Stagger(
                      index: 8,
                      child: SectionTitle(
                        text: 'Driver Perlu Perhatian',
                        trailing: tenko.drivers.isEmpty
                            ? null
                            : Text(
                                '${tenko.drivers.length} driver',
                                style: AppText.labelSm.copyWith(
                                  color: C.inkMuted,
                                ),
                              ),
                      ),
                    ),
                    const SizedBox(height: S.md),

                    if (tenko.drivers.isEmpty)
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
                              'Tidak ada driver dengan temuan pada periode ini.',
                              style: AppText.bodyMd.copyWith(color: C.inkMuted),
                              textAlign: TextAlign.center,
                            ),
                          ],
                        ),
                      )
                    else
                      for (var i = 0; i < tenko.drivers.length; i++)
                        Padding(
                          padding: const EdgeInsets.only(bottom: S.md),
                          child: Stagger(
                            index: 9 + i,
                            begin: 0.02,
                            child: _DriverFindingCard(
                              driver: tenko.drivers[i],
                              onTap: () =>
                                  _openDriver(context, tenko.drivers[i]),
                            ),
                          ),
                        ),

                    const SizedBox(height: S.sm),
                    Stagger(
                      index: 12,
                      child: Text(
                        'Sumber: pemeriksaan tenko (sheet & checksheet web).',
                        textAlign: TextAlign.center,
                        style: AppText.labelSm.copyWith(color: C.inkSubtle),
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

class _TotalBreakdown extends StatelessWidget {
  const _TotalBreakdown({required this.label, required this.value});

  final String label;
  final int value;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(label, style: AppText.labelSm.copyWith(color: C.ink)),
        const SizedBox(width: 5),
        Text(
          fmtInt(value),
          style: AppText.num(AppText.labelMd)
              .copyWith(color: C.ink, fontWeight: FontWeight.w600),
        ),
      ],
    );
  }
}

class _FindingTile extends StatelessWidget {
  const _FindingTile({
    required this.label,
    required this.value,
    required this.icon,
    required this.tone,
  });

  final String label;
  final int value;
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
              Text(fmtInt(value), style: AppText.num(AppText.headlineMd)),
            ],
          ),
          const SizedBox(height: S.md),
          Text(
            label,
            style: AppText.bodyMd.copyWith(color: C.inkMuted),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ],
      ),
    );
  }
}

class _DistRow extends StatelessWidget {
  const _DistRow({
    required this.color,
    required this.label,
    required this.count,
    required this.total,
    this.sub,
  });

  final Color color;
  final String label;
  final String? sub;
  final int count;
  final int total;

  @override
  Widget build(BuildContext context) {
    final pct = total == 0 ? 0.0 : count / total * 100;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(top: 5),
          child: Container(
            width: 10,
            height: 10,
            decoration: BoxDecoration(shape: BoxShape.circle, color: color),
          ),
        ),
        const SizedBox(width: S.sm),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(label, style: AppText.labelMd.copyWith(color: C.ink)),
              if (sub != null)
                Text(
                  sub!,
                  style: AppText.labelSm.copyWith(
                    color: C.inkSubtle,
                    fontSize: 10,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
            ],
          ),
        ),
        const SizedBox(width: S.sm),
        Column(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Text(
              fmtInt(count),
              style: AppText.num(AppText.labelMd)
                  .copyWith(color: C.ink, fontWeight: FontWeight.w600),
            ),
            Text(
              fmtPct(pct),
              style: AppText.num(AppText.labelSm)
                  .copyWith(color: C.inkSubtle, fontSize: 10),
            ),
          ],
        ),
      ],
    );
  }
}

class _ParetoBar extends StatelessWidget {
  const _ParetoBar({
    required this.item,
    required this.max,
    required this.index,
  });

  final ParetoItem item;
  final int max;
  final int index;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                item.label,
                style: AppText.bodyMd.copyWith(
                  color: C.ink,
                  fontWeight: FontWeight.w500,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
            const SizedBox(width: S.sm),
            Text(
              '${fmtInt(item.total)} kasus',
              style: AppText.num(AppText.labelSm).copyWith(color: C.inkMuted),
            ),
          ],
        ),
        const SizedBox(height: 6),
        ProgressBar(
          value: max <= 0 ? 0 : item.total / max,
          color: C.orange,
          height: 10,
          delay: Duration(milliseconds: 70 * index),
        ),
      ],
    );
  }
}

class _DriverFindingCard extends StatelessWidget {
  const _DriverFindingCard({required this.driver, required this.onTap});

  final TenkoDriver driver;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      padding: const EdgeInsets.all(S.lg),
      onTap: onTap,
      child: Row(
        children: [
          Avatar(name: driver.name, url: driver.avatar, size: 44),
          const SizedBox(width: S.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  driver.name,
                  style: AppText.titleMd,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 2),
                Text(
                  '${driver.nopol} · ${driver.area}',
                  style: AppText.num(AppText.bodyMd)
                      .copyWith(color: C.inkMuted),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
          const SizedBox(width: S.sm),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              StatusPill(
                label: _hasilLabel(driver.hasil),
                tone: _hasilTone(driver.hasil),
              ),
              const SizedBox(height: 5),
              Text(
                '${driver.findings} temuan',
                style: AppText.num(AppText.labelSm).copyWith(color: C.inkMuted),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _TenkoSkeleton extends StatelessWidget {
  const _TenkoSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    Widget box(double h) => Container(
      height: h,
      decoration: BoxDecoration(
        color: C.surfaceContainer,
        borderRadius: BorderRadius.circular(R.xl),
      ),
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        box(124),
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
        box(170),
      ],
    );
  }
}
