import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/auth.dart';
import '../../core/motion.dart';
import '../../core/theme.dart';
import '../../data/models.dart';
import '../../data/providers.dart';
import '../../ui/app_card.dart';
import '../../ui/avatar.dart';
import '../../ui/checkpoint_dots.dart';
import '../../ui/page.dart';
import '../../ui/pill.dart';
import '../../ui/search_pill.dart';
import '../../ui/sheet.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  final _search = TextEditingController();
  String _status = 'Semua';
  String _sort = 'Terbaru';

  static const _statusOptions = ['Semua', 'Berangkat', 'Loading', 'Selesai'];
  static const _sortOptions = ['Terbaru', 'Nopol A–Z', 'Status'];

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    refreshAll(ref);
    try {
      await Future.wait([
        ref.read(homeProvider.future),
        ref.read(tripsProvider.future),
      ]);
    } catch (_) {
      // Biarkan FutureProvider menampilkan state error-nya.
    }
  }

  List<Trip> _applyFilter(List<Trip> all) {
    final q = _search.text.trim().toLowerCase();
    final list = all.where((t) {
      final byStatus = _status == 'Semua' || t.status == _status.toUpperCase();
      final haystack =
          '${t.nopol} ${t.driver} ${t.pdcBongkar} ${t.pdcMuat} ${t.ritase} ${t.area}'
              .toLowerCase();
      return byStatus && (q.isEmpty || haystack.contains(q));
    }).toList();

    if (_sort == 'Nopol A–Z') {
      list.sort((a, b) => a.nopol.compareTo(b.nopol));
    } else if (_sort == 'Status') {
      const order = [
        'BERANGKAT',
        'DI_TUJUAN',
        'LOADING',
        'MENUNGGU',
        'SELESAI',
      ];
      list.sort(
        (a, b) => order.indexOf(a.status).compareTo(order.indexOf(b.status)),
      );
    }
    return list;
  }

  void _openSortSheet() {
    showGlassSheet<void>(
      context,
      title: 'Urutkan ritase',
      builder: (ctx) => Column(
        children: [
          for (final option in _sortOptions)
            Padding(
              padding: const EdgeInsets.only(bottom: S.sm),
              child: Pressable(
                onTap: () {
                  setState(() => _sort = option);
                  Navigator.of(ctx).pop();
                },
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: S.lg,
                    vertical: S.md,
                  ),
                  decoration: BoxDecoration(
                    color: _sort == option ? C.orangeTint : C.surface,
                    borderRadius: BorderRadius.circular(R.md),
                    border: Border.all(
                      color: _sort == option ? C.orange : C.outline,
                    ),
                  ),
                  child: Row(
                    children: [
                      Expanded(child: Text(option, style: AppText.titleMd)),
                      if (_sort == option)
                        const Icon(
                          LucideIcons.check,
                          size: 18,
                          color: C.orangeDark,
                        ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  void _openNotifications(HomeData home) {
    showGlassSheet<void>(
      context,
      title: 'Notifikasi',
      builder: (ctx) => Column(
        children: [
          _NoticeRow(
            icon: LucideIcons.clockAlert,
            tone: Tone.warning,
            title: '${home.tripLate} trip terlambat berangkat',
            subtitle: 'Dari ringkasan operasional hari ini',
            onTap: () {
              Navigator.of(ctx).pop();
              context.go('/trip');
            },
          ),
          const SizedBox(height: S.sm),
          _NoticeRow(
            icon: LucideIcons.heartPulse,
            tone: Tone.danger,
            title: '${home.tenkoNg} driver berstatus NG',
            subtitle: 'Hasil pemeriksaan Tenko terbaru',
            onTap: () {
              Navigator.of(ctx).pop();
              context.go('/tenko');
            },
          ),
          const SizedBox(height: S.sm),
          _NoticeRow(
            icon: LucideIcons.gauge,
            tone: Tone.info,
            title: '${home.ecoToday} pelanggaran eco hari ini',
            subtitle: 'Overspeed, pengereman, akselerasi, tikungan',
            onTap: () {
              Navigator.of(ctx).pop();
              context.push('/eco');
            },
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final homeAsync = ref.watch(homeProvider);
    final tripsAsync = ref.watch(tripsProvider);
    final isDemo = ref.watch(demoModeProvider);
    final email = ref.watch(authStateProvider).asData?.value?.user.email;
    final userName = isDemo ? 'Raka Pratama' : emailToName(email);
    final homeValue = homeAsync.asData?.value;

    return Scaffold(
      backgroundColor: C.ground,
      body: SafeArea(
        child: PageFrame(
          onRefresh: _refresh,
          children: [
            Stagger(
              index: 0,
              child: PageHeader(
                title: 'Tracking\nArmada',
                trailing: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Pressable(
                      onTap: () => context.go('/profil'),
                      child: Avatar(
                        name: userName,
                        size: 44,
                        background: C.orangeTint,
                        foreground: C.orangeDark,
                        borderColor: C.surface,
                      ),
                    ),
                    const SizedBox(width: S.sm),
                    _BellButton(home: homeValue, onTap: _openNotifications),
                  ],
                ),
              ),
            ),
            const Gap(),

            Stagger(
              index: 1,
              child: SearchPill(
                controller: _search,
                hint: 'Cari plat, driver, tujuan…',
                onChanged: (_) => setState(() {}),
                onTrailing: _openSortSheet,
                trailingTooltip: 'Urutkan ritase',
              ),
            ),
            const SizedBox(height: S.md),

            Stagger(
              index: 2,
              child: FilterChips(
                options: _statusOptions,
                value: _status,
                onChanged: (v) => setState(() => _status = v),
              ),
            ),
            const Gap(),

            SwitchFade(
              child: homeAsync.when(
                loading: () =>
                    const _HomeSkeleton(key: ValueKey('home-loading')),
                error: (_, _) => _ErrorCard(
                  key: const ValueKey('home-error'),
                  onRetry: _refresh,
                ),
                data: (home) {
                  final all = tripsAsync.asData?.value ?? const <Trip>[];
                  final visible = _applyFilter(all);
                  final featured =
                      visible.where((t) => !t.isDone).firstOrNull ??
                      visible.firstOrNull;
                  final rest = featured == null
                      ? visible
                      : visible.where((t) => !identical(t, featured)).toList();

                  return Column(
                    key: const ValueKey('home-data'),
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (featured != null)
                        Stagger(
                          index: 3,
                          child: _FeaturedTripCard(
                            trip: featured,
                            onTap: () => context.push('/trip/${featured.id}'),
                          ),
                        )
                      else
                        Stagger(
                          index: 3,
                          child: AppCard(
                            child: Text(
                              'Belum ada ritase aktif untuk filter ini.',
                              textAlign: TextAlign.center,
                              style: AppText.bodyMd.copyWith(color: C.inkMuted),
                            ),
                          ),
                        ),
                      const Gap(),

                      Stagger(index: 4, child: _StatGrid(home: home)),

                      if (rest.isNotEmpty) ...[
                        const Gap(),
                        Stagger(
                          index: 5,
                          child: SectionTitle(
                            text: 'Ritase Lainnya',
                            trailing: Text(
                              '${visible.length} ritase',
                              style: AppText.labelSm.copyWith(
                                color: C.inkMuted,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: S.md),
                        for (var i = 0; i < rest.length; i++)
                          Padding(
                            padding: const EdgeInsets.only(bottom: S.md),
                            child: Stagger(
                              index: 6 + i,
                              begin: 0.02,
                              child: _CompactTripCard(
                                trip: rest[i],
                                onTap: () =>
                                    context.push('/trip/${rest[i].id}'),
                              ),
                            ),
                          ),
                      ],
                    ],
                  );
                },
              ),
            ),

            const Gap(height: S.xl),
            Stagger(
              index: 12,
              child: Text(
                isDemo
                    ? 'Menampilkan data contoh (mode demo) · read-only'
                    : 'Data operasional langsung dari Supabase · read-only',
                textAlign: TextAlign.center,
                style: AppText.labelSm.copyWith(color: C.inkSubtle),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

String emailToName(String? email) {
  if (email == null || email.isEmpty) return 'Pengguna';
  final raw = email.split('@').first.replaceAll(RegExp(r'[._-]+'), ' ').trim();
  if (raw.isEmpty) return 'Pengguna';
  return raw
      .split(' ')
      .where((s) => s.isNotEmpty)
      .map((s) => s[0].toUpperCase() + (s.length > 1 ? s.substring(1) : ''))
      .join(' ');
}

class _BellButton extends StatelessWidget {
  const _BellButton({required this.home, required this.onTap});

  final HomeData? home;
  final ValueChanged<HomeData> onTap;

  @override
  Widget build(BuildContext context) {
    final count = home?.badgeCount ?? 0;
    return Pressable(
      onTap: home == null ? null : () => onTap(home!),
      scale: 0.94,
      child: Container(
        width: 44,
        height: 44,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: C.surface,
          boxShadow: Shadows.subtle,
        ),
        child: Stack(
          clipBehavior: Clip.none,
          children: [
            const Center(child: Icon(LucideIcons.bell, size: 20, color: C.ink)),
            if (count > 0)
              Positioned(
                top: -2,
                right: -2,
                child: Container(
                  constraints: const BoxConstraints(minWidth: 20),
                  height: 20,
                  padding: const EdgeInsets.symmetric(horizontal: 5),
                  alignment: Alignment.center,
                  decoration: const BoxDecoration(
                    color: C.danger,
                    borderRadius: BorderRadius.all(Radius.circular(R.pill)),
                  ),
                  child: Text(
                    count > 9 ? '9+' : '$count',
                    style: AppText.num(AppText.labelSm)
                        .copyWith(color: C.surface, fontSize: 11),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _FeaturedTripCard extends StatelessWidget {
  const _FeaturedTripCard({required this.trip, required this.onTap});

  final Trip trip;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final eta = trip.planUnloading != null
        ? ' · ETA ${fmtTime(trip.planUnloading)}'
        : '';
    final date = fmtDate(trip.tanggal);

    return AppCard(
      color: C.orange,
      shadow: Shadows.orangeStrong,
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: const BoxDecoration(
                  shape: BoxShape.circle,
                  color: C.surface,
                ),
                child: const Icon(
                  LucideIcons.truck,
                  size: 22,
                  color: C.orangeDark,
                ),
              ),
              const SizedBox(width: S.md),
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
          const SizedBox(height: S.lg),
          Column(
            children: [
              CheckpointDots(stage: trip.stage, onOrange: true),
              const SizedBox(height: 6),
              Text(
                '${trip.stage <= 1 ? 'Berangkat menuju' : 'Menuju'} ${trip.to} · ${trip.ritase}$eta',
                style: AppText.num(AppText.labelSm).copyWith(color: C.ink),
                textAlign: TextAlign.center,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
          const SizedBox(height: S.md),
          Container(height: 1, color: C.ink.withValues(alpha: 0.15)),
          const SizedBox(height: S.md),
          RouteRow(
            fromLabel: trip.from,
            fromValue: date,
            toLabel: trip.to,
            toValue: date,
            onOrange: true,
            showArrow: true,
          ),
        ],
      ),
    );
  }
}

class _StatGrid extends StatelessWidget {
  const _StatGrid({required this.home});

  final HomeData home;

  @override
  Widget build(BuildContext context) {
    final tiles = [
      _StatTile(
        value: fmtInt(home.totalArmada),
        label: 'Total Armada',
        highlight: true,
        onTap: () => context.go('/trip'),
      ),
      _StatTile(
        value: fmtInt(home.tripAktif),
        label: 'Trip Aktif',
        onTap: () => context.go('/trip'),
      ),
      _StatTile(
        value: fmtPct(home.leadtimePct),
        label: 'Leadtime Ontime',
        small: true,
        onTap: () => context.go('/trip'),
      ),
      _StatTile(
        value: fmtInt(home.ecoToday),
        label: 'Eco hari ini',
        onTap: () => context.push('/eco'),
      ),
    ];

    return Column(
      children: [
        Row(
          children: [
            Expanded(child: tiles[0]),
            const SizedBox(width: S.md),
            Expanded(child: tiles[1]),
          ],
        ),
        const SizedBox(height: S.md),
        Row(
          children: [
            Expanded(child: tiles[2]),
            const SizedBox(width: S.md),
            Expanded(child: tiles[3]),
          ],
        ),
      ],
    );
  }
}

class _StatTile extends StatelessWidget {
  const _StatTile({
    required this.value,
    required this.label,
    this.highlight = false,
    this.small = false,
    this.onTap,
  });

  final String value;
  final String label;
  final bool highlight;
  final bool small;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final style = small
        ? AppText.num(AppText.headlineLg)
        : AppText.num(AppText.displayLgMobile);
    return AppCard(
      color: highlight ? C.orange : C.surface,
      padding: const EdgeInsets.all(S.lg),
      shadow: highlight ? Shadows.orange : Shadows.card,
      onTap: onTap,
      child: SizedBox(
        height: 78,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.centerLeft,
                    child: Text(value, style: style),
                  ),
                ),
                Icon(
                  LucideIcons.arrowUpRight,
                  size: 18,
                  color: highlight ? C.ink : C.inkMuted,
                ),
              ],
            ),
            Text(
              label,
              style: AppText.bodyMd.copyWith(
                color: highlight ? C.ink : C.inkMuted,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ],
        ),
      ),
    );
  }
}

class _CompactTripCard extends StatelessWidget {
  const _CompactTripCard({required this.trip, required this.onTap});

  final Trip trip;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      padding: const EdgeInsets.all(S.lg),
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(trip.nopol, style: AppText.num(AppText.titleMd)),
                    Text(
                      '${trip.driver} · ${trip.ritase}',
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
          CheckpointDots(stage: trip.stage),
          const SizedBox(height: S.sm),
          Row(
            children: [
              Expanded(
                child: Text(
                  '${trip.from} · ${fmtDate(trip.tanggal)}',
                  style: AppText.num(AppText.labelSm)
                      .copyWith(color: C.inkMuted),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              Text(
                trip.to,
                style: AppText.num(AppText.labelSm).copyWith(color: C.ink),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _HomeSkeleton extends StatelessWidget {
  const _HomeSkeleton({super.key});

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
        box(190),
        const SizedBox(height: S.xl),
        Row(
          children: [
            Expanded(child: box(110)),
            const SizedBox(width: S.md),
            Expanded(child: box(110)),
          ],
        ),
        const SizedBox(height: S.md),
        Row(
          children: [
            Expanded(child: box(110)),
            const SizedBox(width: S.md),
            Expanded(child: box(110)),
          ],
        ),
      ],
    );
  }
}

class _ErrorCard extends StatelessWidget {
  const _ErrorCard({super.key, required this.onRetry});
  final Future<void> Function() onRetry;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      child: Column(
        children: [
          const Icon(LucideIcons.wifiOff, size: 28, color: C.inkMuted),
          const SizedBox(height: S.md),
          Text(
            'Gagal memuat data dari server.',
            style: AppText.titleMd,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 4),
          Text(
            'Periksa koneksi internet Anda, lalu coba lagi.',
            style: AppText.bodyMd.copyWith(color: C.inkMuted),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: S.lg),
          OutlinedButton.icon(
            onPressed: onRetry,
            icon: const Icon(LucideIcons.refreshCw, size: 16),
            label: const Text('Coba lagi'),
          ),
        ],
      ),
    );
  }
}

class _NoticeRow extends StatelessWidget {
  const _NoticeRow({
    required this.icon,
    required this.tone,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  final IconData icon;
  final Tone tone;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Pressable(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(S.lg),
        decoration: BoxDecoration(
          color: C.ground,
          borderRadius: BorderRadius.circular(R.lg),
        ),
        child: Row(
          children: [
            IconBadge(icon: icon, size: 40, tone: tone),
            const SizedBox(width: S.md),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: AppText.titleMd),
                  Text(
                    subtitle,
                    style: AppText.bodyMd.copyWith(color: C.inkMuted),
                  ),
                ],
              ),
            ),
            const Icon(LucideIcons.chevronRight, size: 18, color: C.inkMuted),
          ],
        ),
      ),
    );
  }
}
