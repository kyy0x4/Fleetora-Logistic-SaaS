import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/motion.dart';
import '../../core/theme.dart';
import '../../data/models.dart';
import '../../data/providers.dart';
import '../../ui/app_card.dart';
import '../../ui/avatar.dart';
import '../../ui/page.dart';
import '../../ui/pill.dart';
import '../../ui/sheet.dart';

class TripDetailScreen extends ConsumerWidget {
  const TripDetailScreen({super.key, required this.tripId});

  final String tripId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tripsAsync = ref.watch(tripsProvider);

    return Scaffold(
      backgroundColor: C.ground,
      body: SafeArea(
        child: tripsAsync.when(
          loading: () =>
              const Center(child: CircularProgressIndicator(color: C.orange)),
          error: (_, _) => _MissingTrip(
            title: 'Gagal memuat detail trip.',
            subtitle: 'Tarik ke bawah di daftar ritase untuk mencoba lagi.',
          ),
          data: (trips) {
            final trip = trips.where((t) => t.id == tripId).firstOrNull;
            if (trip == null) {
              return const _MissingTrip(
                title: 'Ritase tidak ditemukan.',
                subtitle:
                    'Data mungkin sudah berganti atau belum dimuat ulang.',
              );
            }
            return PageFrame(
              padding: const EdgeInsets.fromLTRB(S.page, S.xxl, S.page, 48),
              children: [
                Stagger(index: 0, child: _Header(trip: trip)),
                const Gap(),
                Stagger(index: 1, child: _CheckpointCard(trip: trip)),
                const Gap(),
                Stagger(index: 2, child: _DriverCard(trip: trip)),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.trip});

  final Trip trip;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Pressable(
          onTap: () {
            if (context.canPop()) {
              context.pop();
            } else {
              context.go('/trip');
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
        const SizedBox(width: S.md),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Detail Trip', style: AppText.headlineLg),
              Text(
                '${trip.nopol} · ${trip.from} → ${trip.to}',
                style: AppText.num(AppText.bodyMd).copyWith(color: C.inkMuted),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
        const SizedBox(width: S.sm),
        StatusPill.status(trip.status),
      ],
    );
  }
}

class _Step {
  const _Step({
    required this.icon,
    required this.title,
    required this.desc,
    required this.time,
    required this.note,
    required this.done,
    this.noteColor,
  });

  final IconData icon;
  final String title;
  final String desc;
  final String time;
  final String note;
  final bool done;
  final Color? noteColor;
}

Color _devColor(int? dev) {
  if (dev == null) return C.inkMuted;
  if (dev > 15) return C.dangerText;
  if (dev > 0) return C.warningText;
  return C.successText;
}

class _CheckpointCard extends StatelessWidget {
  const _CheckpointCard({required this.trip});

  final Trip trip;

  List<_Step> _steps() {
    final devOut = trip.actualOutpool != null ? trip.devOutpool : null;
    final devUnl = trip.actualUnloading != null ? trip.devUnloading : null;

    final outpoolNote = trip.actualOutpool == null
        ? ''
        : (devOut != null ? fmtDev(devOut) : 'Tercatat');
    final inPdcNote = trip.actualInPdc == null
        ? ''
        : (trip.loadingMinutes != null
              ? '${trip.loadingMinutes} mnt loading'
              : 'Tiba di PDC');
    final outPdcNote = trip.actualOutPdc == null ? '' : 'Selesai muat';
    final unloadingNote = trip.actualUnloading == null
        ? 'Estimasi'
        : (devUnl != null ? fmtDev(devUnl) : 'Tercatat');

    String unloadingTime = '—';
    if (trip.actualUnloading != null) {
      unloadingTime = fmtTime(trip.actualUnloading);
    } else if (trip.planUnloading != null) {
      unloadingTime = fmtTime(trip.planUnloading);
    }

    return [
      _Step(
        icon: LucideIcons.calendarCheck,
        title: 'Plan DCCP',
        desc: 'Rencana keberangkatan',
        time: trip.planDccp != null ? fmtTime(trip.planDccp) : '—',
        note: trip.planDccp != null ? 'Rencana' : '',
        done: trip.planDccp != null,
      ),
      _Step(
        icon: LucideIcons.logOut,
        title: 'Outpool',
        desc: 'Keluar pool ${trip.from}',
        time: trip.actualOutpool != null ? fmtTime(trip.actualOutpool) : '—',
        note: outpoolNote,
        noteColor: _devColor(devOut),
        done: trip.actualOutpool != null,
      ),
      _Step(
        icon: LucideIcons.warehouse,
        title: 'In PDC',
        desc: 'Tiba di PDC muat ${trip.from}',
        time: trip.actualInPdc != null ? fmtTime(trip.actualInPdc) : '—',
        note: inPdcNote,
        noteColor: C.inkMuted,
        done: trip.actualInPdc != null,
      ),
      _Step(
        icon: LucideIcons.truck,
        title: 'Out PDC',
        desc: 'Berangkat menuju ${trip.to}',
        time: trip.actualOutPdc != null ? fmtTime(trip.actualOutPdc) : '—',
        note: outPdcNote,
        noteColor: C.inkMuted,
        done: trip.actualOutPdc != null,
      ),
      _Step(
        icon: LucideIcons.packageCheck,
        title: 'Unloading',
        desc: 'Bongkar di ${trip.to}',
        time: unloadingTime,
        note: unloadingNote,
        noteColor: trip.actualUnloading != null
            ? _devColor(devUnl)
            : C.inkMuted,
        done: trip.actualUnloading != null,
      ),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final steps = _steps();
    final current = steps.indexWhere((s) => !s.done);

    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Text('Status Checkpoint', style: AppText.titleLg),
              ),
              Text(
                'Tahap ${trip.stage}/4',
                style: AppText.num(AppText.labelMd).copyWith(color: C.inkMuted),
              ),
            ],
          ),
          const SizedBox(height: S.lg),
          for (var i = 0; i < steps.length; i++)
            Stagger(
              index: 2 + i,
              begin: 0.02,
              child: _TimelineRow(
                step: steps[i],
                isCurrent: i == current,
                last: i == steps.length - 1,
                connectorDone: steps[i].done,
              ),
            ),
        ],
      ),
    );
  }
}

class _TimelineRow extends StatelessWidget {
  const _TimelineRow({
    required this.step,
    required this.isCurrent,
    required this.last,
    required this.connectorDone,
  });

  final _Step step;
  final bool isCurrent;
  final bool last;
  final bool connectorDone;

  @override
  Widget build(BuildContext context) {
    final active = step.done || isCurrent;

    final tile = Container(
      width: 44,
      height: 44,
      decoration: BoxDecoration(
        color: active ? C.orangeTint : C.surfaceContainer,
        borderRadius: BorderRadius.circular(R.md),
        border: isCurrent
            ? Border.all(color: C.orange.withValues(alpha: 0.45), width: 2)
            : null,
      ),
      child: Icon(
        step.icon,
        size: 20,
        color: active ? C.orangeDark : C.inkMuted,
      ),
    );

    final timeColor = step.done
        ? C.ink
        : isCurrent
        ? C.orangeDark
        : C.inkSubtle;

    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 44,
            child: Column(
              children: [
                tile,
                if (!last)
                  Expanded(
                    child: Center(
                      child: Container(
                        width: 2,
                        color: connectorDone
                            ? C.orange.withValues(alpha: 0.3)
                            : C.outline,
                      ),
                    ),
                  )
                else
                  const SizedBox(height: 2),
              ],
            ),
          ),
          const SizedBox(width: S.md),
          Expanded(
            child: Padding(
              padding: EdgeInsets.only(top: 2, bottom: last ? 0 : S.lg),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    step.title,
                    style: AppText.titleMd.copyWith(
                      color: active ? C.ink : C.inkSubtle,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    step.desc,
                    style: AppText.bodyMd.copyWith(
                      color: active ? C.inkMuted : C.inkSubtle,
                    ),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(width: S.sm),
          Padding(
            padding: EdgeInsets.only(top: 2, bottom: last ? 0 : S.lg),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 96),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    step.time,
                    style: AppText.num(
                      AppText.bodyMd,
                    ).copyWith(color: timeColor, fontWeight: FontWeight.w600),
                  ),
                  if (step.note.isNotEmpty) ...[
                    const SizedBox(height: 2),
                    Text(
                      step.note,
                      style: AppText.num(AppText.labelSm)
                          .copyWith(color: step.noteColor ?? C.inkMuted),
                      textAlign: TextAlign.right,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _DriverCard extends ConsumerWidget {
  const _DriverCard({required this.trip});

  final Trip trip;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tenkoAsync = ref.watch(tenkoByNopolProvider(trip.nopol));
    final check = tenkoAsync.asData?.value;

    late final String tenkoLabel;
    late final Color tenkoColor;
    if (tenkoAsync.isLoading) {
      tenkoLabel = 'Memuat…';
      tenkoColor = C.inkSubtle;
    } else if (check == null) {
      tenkoLabel = 'Belum ada';
      tenkoColor = C.inkSubtle;
    } else {
      switch (check.hasil) {
        case 'OK':
          tenkoLabel = 'OK';
          tenkoColor = C.orangeDark;
        case 'FIT_WITH_RESTRICTION':
          tenkoLabel = 'FWR';
          tenkoColor = C.warningText;
        case 'NG':
          tenkoLabel = 'NG';
          tenkoColor = C.dangerText;
        default:
          tenkoLabel = check.hasil;
          tenkoColor = C.inkMuted;
      }
    }

    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text('Informasi Driver', style: AppText.titleLg),
          const SizedBox(height: S.lg),
          Row(
            children: [
              Avatar(name: trip.driver, url: trip.avatar, size: 48),
              const SizedBox(width: S.md),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      trip.driver,
                      style: AppText.titleMd,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    Text(
                      '${trip.nopol} · Area ${trip.area}',
                      style: AppText.num(AppText.bodyMd)
                          .copyWith(color: C.inkMuted),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: S.sm),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    check?.hasil == 'OK'
                        ? LucideIcons.circleCheck
                        : LucideIcons.circleAlert,
                    size: 16,
                    color: tenkoColor,
                  ),
                  const SizedBox(width: 5),
                  Text(
                    tenkoLabel,
                    style: AppText.labelMd.copyWith(color: tenkoColor),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: S.lg),
          const Divider(height: 1),
          FactRow(label: 'Ritase', value: trip.ritase),
          FactRow(label: 'Tanggal', value: fmtDate(trip.tanggal)),
          FactRow(label: 'Area', value: trip.area, last: true),
          const SizedBox(height: S.lg),
          FilledButton.icon(
            style: FilledButton.styleFrom(
              backgroundColor: C.orange,
              foregroundColor: C.ink,
              shadowColor: C.orange.withValues(alpha: 0.3),
            ),
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text(
                    'Nomor telepon ${trip.driver} belum tersedia di data monitoring.',
                  ),
                  duration: const Duration(seconds: 2),
                ),
              );
            },
            icon: const Icon(LucideIcons.phone, size: 18),
            label: const Text('Hubungi Driver'),
          ),
        ],
      ),
    );
  }
}

class _MissingTrip extends StatelessWidget {
  const _MissingTrip({required this.title, required this.subtitle});

  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 430),
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(S.page),
          child: AppCard(
            child: Column(
              children: [
                const Icon(LucideIcons.truck, size: 28, color: C.inkMuted),
                const SizedBox(height: S.md),
                Text(
                  title,
                  style: AppText.titleMd,
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 4),
                Text(
                  subtitle,
                  style: AppText.bodyMd.copyWith(color: C.inkMuted),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: S.lg),
                OutlinedButton.icon(
                  onPressed: () => context.go('/trip'),
                  icon: const Icon(LucideIcons.arrowLeft, size: 16),
                  label: const Text('Kembali ke Riwayat Ritase'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
