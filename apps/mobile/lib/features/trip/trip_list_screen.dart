import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/motion.dart';
import '../../core/theme.dart';
import '../../data/models.dart';
import '../../data/providers.dart';
import '../../ui/app_card.dart';
import '../../ui/checkpoint_dots.dart';
import '../../ui/page.dart';
import '../../ui/pill.dart';
import '../../ui/search_pill.dart';

class TripListScreen extends ConsumerStatefulWidget {
  const TripListScreen({super.key});

  @override
  ConsumerState<TripListScreen> createState() => _TripListScreenState();
}

class _TripListScreenState extends ConsumerState<TripListScreen> {
  final _search = TextEditingController();
  String _filter = 'Semua';
  static const _filters = ['Semua', 'Berangkat', 'Loading', 'Selesai'];

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    ref.invalidate(tripsProvider);
    try {
      await ref.read(tripsProvider.future);
    } catch (_) {
      // FutureProvider menangani state error.
    }
  }

  @override
  Widget build(BuildContext context) {
    final tripsAsync = ref.watch(tripsProvider);

    return Scaffold(
      backgroundColor: C.ground,
      body: SafeArea(
        child: PageFrame(
          onRefresh: _refresh,
          children: [
            SwitchFade(
              child: tripsAsync.when(
                loading: () =>
                    const _TripsSkeleton(key: ValueKey('trips-loading')),
                error: (_, _) => Column(
                  key: const ValueKey('trips-error'),
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    StaggeredTitleWithCount(
                      title: 'Riwayat Ritase',
                      count: null,
                    ),
                    const Gap(),
                    AppCard(
                      child: Column(
                        children: [
                          const Icon(
                            LucideIcons.wifiOff,
                            size: 28,
                            color: C.inkMuted,
                          ),
                          const SizedBox(height: S.md),
                          Text(
                            'Gagal memuat riwayat ritase.',
                            style: AppText.titleMd,
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Tarik ke bawah untuk mencoba lagi.',
                            style: AppText.bodyMd.copyWith(color: C.inkMuted),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                data: (all) {
                  final q = _search.text.trim().toLowerCase();
                  final visible = all.where((t) {
                    final byStatus =
                        _filter == 'Semua' || t.status == _filter.toUpperCase();
                    final haystack =
                        '${t.nopol} ${t.driver} ${t.pdcMuat} ${t.pdcBongkar} ${t.ritase} ${t.area}'
                            .toLowerCase();
                    return byStatus && (q.isEmpty || haystack.contains(q));
                  }).toList();
                  final activeCount = all.where((t) => !t.isDone).length;
                  final featured =
                      visible.where((t) => !t.isDone).firstOrNull ??
                      visible.firstOrNull;
                  final rest = featured == null
                      ? visible
                      : visible.where((t) => !identical(t, featured)).toList();

                  return Column(
                    key: const ValueKey('trips-data'),
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Stagger(
                        index: 0,
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                'Riwayat Ritase',
                                style: AppText.displayLgMobile,
                              ),
                            ),
                            MetaPill(text: '$activeCount aktif'),
                          ],
                        ),
                      ),
                      const Gap(),

                      Stagger(
                        index: 1,
                        child: SearchPill(
                          controller: _search,
                          hint: 'Cari plat, driver, PDC…',
                          onChanged: (_) => setState(() {}),
                          onTrailing: () => setState(() => _search.clear()),
                          trailingIcon: LucideIcons.eraser,
                          trailingTooltip: 'Bersihkan pencarian',
                        ),
                      ),
                      const SizedBox(height: S.md),

                      Stagger(
                        index: 2,
                        child: FilterChips(
                          options: _filters,
                          value: _filter,
                          onChanged: (v) => setState(() => _filter = v),
                        ),
                      ),
                      const Gap(),

                      if (visible.isEmpty)
                        AppCard(
                          child: Column(
                            children: [
                              const Icon(
                                LucideIcons.searchX,
                                size: 28,
                                color: C.inkMuted,
                              ),
                              const SizedBox(height: S.sm),
                              Text(
                                'Tidak ada ritase yang cocok dengan pencarian/filter.',
                                textAlign: TextAlign.center,
                                style: AppText.bodyMd.copyWith(
                                  color: C.inkMuted,
                                ),
                              ),
                            ],
                          ),
                        ),

                      if (featured != null)
                        Stagger(
                          index: 3,
                          child: _FeaturedTripCard(
                            trip: featured,
                            onTap: () => context.push('/trip/${featured.id}'),
                          ),
                        ),

                      for (var i = 0; i < rest.length; i++)
                        Padding(
                          padding: const EdgeInsets.only(top: S.md),
                          child: Stagger(
                            index: 4 + i,
                            begin: 0.02,
                            child: _TripCard(
                              trip: rest[i],
                              onTap: () => context.push('/trip/${rest[i].id}'),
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

class StaggeredTitleWithCount extends StatelessWidget {
  const StaggeredTitleWithCount({super.key, required this.title, this.count});

  final String title;
  final int? count;

  @override
  Widget build(BuildContext context) {
    return Stagger(
      index: 0,
      child: Row(
        children: [
          Expanded(child: Text(title, style: AppText.displayLgMobile)),
          if (count != null) MetaPill(text: '$count aktif'),
        ],
      ),
    );
  }
}

String _legTime(String? actual, String? plan) {
  final t = actual ?? plan;
  return t == null || t.isEmpty ? '' : fmtTime(t);
}

String _legValue(Trip trip, {required bool origin}) {
  final time = origin
      ? _legTime(trip.actualOutpool, trip.planDccp)
      : _legTime(trip.actualUnloading, trip.planUnloading);
  final date = fmtDate(trip.tanggal);
  return time.isEmpty ? date : '$date · $time';
}

class _FeaturedTripCard extends StatelessWidget {
  const _FeaturedTripCard({required this.trip, required this.onTap});

  final Trip trip;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      color: C.orange,
      shadow: Shadows.orange,
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(trip.nopol, style: AppText.num(AppText.titleLg)),
                    Text(
                      '${trip.driver} · Area ${trip.area}',
                      style: AppText.bodyMd,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: S.sm),
              StatusPill.status(trip.status, onOrange: true),
            ],
          ),
          const SizedBox(height: S.md),
          Padding(
            padding: const EdgeInsets.symmetric(vertical: S.xs),
            child: CheckpointDots(stage: trip.stage, onOrange: true),
          ),
          const SizedBox(height: S.md),
          RouteRow(
            fromLabel: trip.from,
            fromValue: _legValue(trip, origin: true),
            toLabel: trip.to,
            toValue: _legValue(trip, origin: false),
            onOrange: true,
          ),
        ],
      ),
    );
  }
}

class _TripCard extends StatelessWidget {
  const _TripCard({required this.trip, required this.onTap});

  final Trip trip;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(trip.nopol, style: AppText.num(AppText.titleLg)),
                    Text(
                      '${trip.driver} · Area ${trip.area}',
                      style: AppText.bodyMd.copyWith(color: C.inkMuted),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: S.sm),
              StatusPill.status(trip.status),
            ],
          ),
          const SizedBox(height: S.md),
          Padding(
            padding: const EdgeInsets.symmetric(vertical: S.xs),
            child: CheckpointDots(stage: trip.stage),
          ),
          const SizedBox(height: S.md),
          RouteRow(
            fromLabel: trip.from,
            fromValue: _legValue(trip, origin: true),
            toLabel: trip.to,
            toValue: _legValue(trip, origin: false),
            muted: true,
          ),
        ],
      ),
    );
  }
}

class _TripsSkeleton extends StatelessWidget {
  const _TripsSkeleton({super.key});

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
        box(36),
        const SizedBox(height: S.xl),
        box(48),
        const SizedBox(height: S.xl),
        box(168),
        const SizedBox(height: S.md),
        box(168),
      ],
    );
  }
}
