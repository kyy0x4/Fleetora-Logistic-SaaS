import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/theme.dart';
import '../dashboard/dashboard_repository.dart';

Color _statusColor(String status) => switch (status) {
      'SELESAI' => FleetoraColors.successText,
      'BERANGKAT' || 'DI_TUJUAN' => FleetoraColors.infoText,
      'LOADING' || 'MENUNGGU' => FleetoraColors.warningText,
      _ => FleetoraColors.inkMuted,
    };

Color _statusBg(String status) => switch (status) {
      'SELESAI' => FleetoraColors.successTint,
      'BERANGKAT' || 'DI_TUJUAN' => FleetoraColors.infoTint,
      'LOADING' || 'MENUNGGU' => FleetoraColors.warningTint,
      _ => FleetoraColors.surfaceContainer,
    };

class TripListScreen extends ConsumerStatefulWidget {
  const TripListScreen({super.key});

  @override
  ConsumerState<TripListScreen> createState() => _TripListScreenState();
}

class _TripListScreenState extends ConsumerState<TripListScreen> {
  final _searchController = TextEditingController();
  String _filter = 'Semua';
  static const _filters = ['Semua', 'Berangkat', 'Loading', 'Selesai', 'Menunggu'];

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final tripsAsync = ref.watch(dashboardTripsProvider);
    final reduced = MediaQuery.maybeOf(context)?.disableAnimations ?? false;

    return Scaffold(
      backgroundColor: FleetoraColors.ground,
      body: SafeArea(
        child: tripsAsync.when(
          loading: () => const Center(child: CircularProgressIndicator(color: FleetoraColors.brandOrange)),
          error: (_, _) => const Center(child: Text('Gagal memuat trip. Tarik untuk mencoba lagi.', style: TextStyle(color: FleetoraColors.inkMuted))),
          data: (all) {
            final q = _searchController.text.trim().toLowerCase();
            final visible = all.where((t) {
              final byStatus = _filter == 'Semua' || t.status == _filter.toUpperCase();
              final byQuery = q.isEmpty || '${t.nopol} ${t.driver} ${t.pdcBongkar} ${t.pdcMuat} ${t.ritase}'.toLowerCase().contains(q);
              return byStatus && byQuery;
            }).toList();

            return RefreshIndicator(
              color: FleetoraColors.brandOrange,
              onRefresh: () async => ref.invalidate(dashboardTripsProvider),
              child: ListView(
                padding: const EdgeInsets.fromLTRB(FleetoraSpacing.pageMargin, FleetoraSpacing.xl, FleetoraSpacing.pageMargin, 120),
                children: [
                  const Text('Riwayat Ritase', style: TextStyle(fontSize: 30, height: 36 / 30, letterSpacing: -0.3, fontWeight: FontWeight.w600, color: FleetoraColors.ink)),
                  const SizedBox(height: FleetoraSpacing.md),
                  TextField(
                    controller: _searchController,
                    decoration: const InputDecoration(
                      hintText: 'Cari plat, driver, tujuan…',
                      prefixIcon: Icon(LucideIcons.search, size: 18, color: FleetoraColors.inkMuted),
                    ),
                    onChanged: (_) => setState(() {}),
                  ),
                  const SizedBox(height: FleetoraSpacing.md),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        for (final label in _filters)
                          Padding(
                            padding: const EdgeInsets.only(right: FleetoraSpacing.sm),
                            child: ChoiceChip(
                              label: Text(label),
                              selected: _filter == label,
                              onSelected: (_) => setState(() => _filter = label),
                              selectedColor: FleetoraColors.ink,
                              labelStyle: TextStyle(color: _filter == label ? Colors.white : FleetoraColors.inkMuted, fontSize: 12, fontWeight: FontWeight.w500),
                              showCheckmark: false,
                              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: FleetoraSpacing.lg),
                  if (visible.isEmpty)
                    const Padding(
                      padding: EdgeInsets.only(top: 40),
                      child: Text('Tidak ada ritase yang cocok.', textAlign: TextAlign.center, style: TextStyle(color: FleetoraColors.inkMuted, fontSize: 13)),
                    ),
                  for (var i = 0; i < visible.length; i++)
                    Padding(
                      padding: const EdgeInsets.only(bottom: FleetoraSpacing.md),
                      child: reduced
                          ? _TripListCard(trip: visible[i])
                          : _TripListCard(trip: visible[i])
                              .animate()
                              .fadeIn(duration: 280.ms, curve: Curves.easeInOutCubic, delay: (i * 60).ms, begin: 0.2)
                              .slideY(begin: 0.06, end: 0, duration: 280.ms, curve: Curves.easeInOutCubic, delay: (i * 60).ms),
                    ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}

class _TripListCard extends StatelessWidget {
  const _TripListCard({required this.trip});

  final DashboardTrip trip;

  @override
  Widget build(BuildContext context) {
    final stage = trip.actualUnloading != null
        ? 4
        : trip.actualOutPdc != null
            ? 3
            : trip.actualInPdc != null
                ? 2
                : trip.actualOutpool != null
                    ? 1
                    : 0;
    return Material(
      color: FleetoraColors.surface,
      borderRadius: BorderRadius.circular(20),
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: () => context.push('/trip/${trip.id}'),
        child: Container(
          padding: const EdgeInsets.all(FleetoraSpacing.lg),
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(20), border: Border.all(color: FleetoraColors.outline)),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(trip.nopol, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: FleetoraColors.ink)),
                        Text('${trip.driver} · ${trip.ritase}', style: const TextStyle(fontSize: 11, color: FleetoraColors.inkMuted)),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                    decoration: BoxDecoration(color: _statusBg(trip.status), borderRadius: BorderRadius.circular(999)),
                    child: Text(trip.status, style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: _statusColor(trip.status))),
                  ),
                ],
              ),
              const SizedBox(height: FleetoraSpacing.lg),
              Row(
                children: List.generate(5, (i) {
                  final done = i < stage;
                  final current = i == stage;
                  return Expanded(
                    child: Row(
                      children: [
                        Container(
                          width: 18,
                          height: 18,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: done ? FleetoraColors.brandOrange : Colors.transparent,
                            border: Border.all(color: done || current ? FleetoraColors.brandOrange : FleetoraColors.outline, width: 1.6),
                          ),
                          child: done ? const Icon(LucideIcons.check, size: 11, color: Colors.white) : null,
                        ),
                        if (i < 4)
                          Expanded(
                            child: Container(
                              height: 2,
                              margin: const EdgeInsets.symmetric(horizontal: 4),
                              color: done ? FleetoraColors.brandOrange : FleetoraColors.outline,
                            ),
                          ),
                      ],
                    ),
                  );
                }),
              ),
              const SizedBox(height: FleetoraSpacing.sm),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('${trip.pdcMuat.isEmpty ? 'Pool' : trip.pdcMuat} · ${trip.tanggal}', style: const TextStyle(fontSize: 11, color: FleetoraColors.inkMuted)),
                  Text(trip.pdcBongkar.isEmpty ? 'Tujuan' : trip.pdcBongkar, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: FleetoraColors.ink)),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

int? _devMinutes(String? plan, String? actual) {
  if (plan == null || actual == null) return null;
  int toMin(String t) {
    final parts = t.split(':').map(int.parse).toList();
    return parts[0] * 60 + (parts.length > 1 ? parts[1] : 0);
  }

  var diff = (toMin(actual) - toMin(plan)) % 1440;
  if (diff < 0) diff += 1440;
  if (diff >= 720) diff -= 1440;
  return diff;
}

String _fmtTime(String? t) {
  if (t == null || t.isEmpty) return '—';
  final parts = t.split(':');
  return parts.length >= 2 ? '${parts[0]}:${parts[1]}' : t;
}

String _fmtDev(int? dev) {
  if (dev == null) return '';
  return '${dev > 0 ? '+' : ''}$dev mnt';
}

class TripDetailScreen extends ConsumerWidget {
  const TripDetailScreen({super.key, required this.tripId});

  final String tripId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tripsAsync = ref.watch(dashboardTripsProvider);
    final reduced = MediaQuery.maybeOf(context)?.disableAnimations ?? false;

    return Scaffold(
      backgroundColor: FleetoraColors.ground,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        title: const Text('Detail Trip', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w600, color: FleetoraColors.ink)),
        leading: IconButton(
          icon: const Icon(LucideIcons.arrowLeft, color: FleetoraColors.ink),
          onPressed: () => context.pop(),
        ),
      ),
      body: tripsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator(color: FleetoraColors.brandOrange)),
        error: (_, _) => const Center(child: Text('Gagal memuat detail trip.')),
        data: (trips) {
          final trip = trips.where((t) => t.id == tripId).firstOrNull;
          if (trip == null) {
            return const Center(child: Text('Trip tidak ditemukan pada daftar termuat.', style: TextStyle(color: FleetoraColors.inkMuted)));
          }
          final steps = <({String name, String sub, String? plan, String? actual, IconData icon})>[
            (name: 'Plan DCCP', sub: 'Rencana berangkat dari pool', plan: trip.planDccp, actual: trip.actualOutpool, icon: LucideIcons.calendarClock),
            (name: 'Outpool', sub: 'Berangkat dari pool', plan: null, actual: trip.actualOutpool, icon: LucideIcons.logOut),
            (name: 'In PDC · ${trip.pdcMuat}', sub: 'Tiba untuk muat', plan: null, actual: trip.actualInPdc, icon: LucideIcons.mapPin),
            (name: 'Out PDC · ${trip.pdcMuat}', sub: 'Selesai loading', plan: null, actual: trip.actualOutPdc, icon: LucideIcons.packageCheck),
            (name: 'Unloading · ${trip.pdcBongkar}', sub: 'Bongkar di tujuan', plan: trip.planUnloading, actual: trip.actualUnloading, icon: LucideIcons.flag),
          ];
          final firstPending = steps.indexWhere((s) => s.actual == null);

          Widget animated(int i, Widget child) {
            if (reduced) return child;
            return child
                .animate()
                .fadeIn(duration: 280.ms, curve: Curves.easeInOutCubic, delay: (i * 80).ms, begin: 0.2)
                .slideY(begin: 0.05, end: 0, duration: 280.ms, curve: Curves.easeInOutCubic, delay: (i * 80).ms);
          }

          return ListView(
            padding: const EdgeInsets.fromLTRB(FleetoraSpacing.pageMargin, FleetoraSpacing.md, FleetoraSpacing.pageMargin, 40),
            children: [
              animated(
                0,
                Container(
                  padding: const EdgeInsets.all(FleetoraSpacing.xl),
                  decoration: BoxDecoration(
                    color: FleetoraColors.brandOrange,
                    borderRadius: BorderRadius.circular(24),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(trip.nopol, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: Colors.white)),
                            Text('${trip.driver} · ${trip.ritase} · ${trip.area}', style: TextStyle(fontSize: 12, color: Colors.white.withValues(alpha: 0.88))),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
                        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(999)),
                        child: Text(trip.status, style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: _statusColor(trip.status))),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: FleetoraSpacing.lg),
              animated(
                1,
                Container(
                  padding: const EdgeInsets.all(FleetoraSpacing.xl),
                  decoration: BoxDecoration(
                    color: FleetoraColors.surface,
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(color: FleetoraColors.outline),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      for (var i = 0; i < steps.length; i++) ...[
                        if (i > 0)
                          Container(
                            margin: const EdgeInsets.only(left: 19),
                            width: 2,
                            height: 18,
                            color: steps[i - 1].actual != null ? FleetoraColors.brandOrange : FleetoraColors.outline,
                          ),
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              width: 40,
                              height: 40,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: steps[i].actual != null ? FleetoraColors.brandOrangeTint : FleetoraColors.surfaceContainer,
                              ),
                              child: Icon(
                                steps[i].actual != null ? LucideIcons.check : steps[i].icon,
                                size: 18,
                                color: steps[i].actual != null ? FleetoraColors.brandOrange : FleetoraColors.inkSubtle,
                              ),
                            ),
                            const SizedBox(width: FleetoraSpacing.md),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    steps[i].name,
                                    style: TextStyle(
                                      fontSize: 14,
                                      fontWeight: FontWeight.w600,
                                      color: i == firstPending && steps[i].actual == null ? FleetoraColors.brandOrange : FleetoraColors.ink,
                                    ),
                                  ),
                                  Text(steps[i].sub, style: const TextStyle(fontSize: 11, color: FleetoraColors.inkMuted)),
                                ],
                              ),
                            ),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.end,
                              children: [
                                Text(
                                  steps[i].actual != null ? _fmtTime(steps[i].actual) : (steps[i].plan != null ? 'Target ${_fmtTime(steps[i].plan)}' : '—'),
                                  style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: FleetoraColors.ink),
                                ),
                                if (steps[i].plan != null && steps[i].actual != null)
                                  Text(
                                    _fmtDev(_devMinutes(steps[i].plan, steps[i].actual)),
                                    style: TextStyle(
                                      fontSize: 10,
                                      color: (_devMinutes(steps[i].plan, steps[i].actual) ?? 0) > 15 ? FleetoraColors.danger : FleetoraColors.successText,
                                    ),
                                  ),
                              ],
                            ),
                          ],
                        ),
                      ],
                    ],
                  ),
                ),
              ),
              const SizedBox(height: FleetoraSpacing.lg),
              animated(
                2,
                Container(
                  padding: const EdgeInsets.all(FleetoraSpacing.xl),
                  decoration: BoxDecoration(
                    color: FleetoraColors.surface,
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(color: FleetoraColors.outline),
                  ),
                  child: Row(
                    children: [
                      CircleAvatar(
                        radius: 24,
                        backgroundColor: FleetoraColors.brandOrangeTint,
                        child: Text(
                          trip.driver.split(' ').where((s) => s.isNotEmpty).take(2).map((s) => s[0]).join().toUpperCase(),
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: FleetoraColors.brandOrangeDark),
                        ),
                      ),
                      const SizedBox(width: FleetoraSpacing.md),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text('Driver Information', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, letterSpacing: 0.4, color: FleetoraColors.inkSubtle)),
                            Text(trip.driver, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: FleetoraColors.ink)),
                            Text('${trip.tanggal} · ${trip.area}', style: const TextStyle(fontSize: 11, color: FleetoraColors.inkMuted)),
                          ],
                        ),
                      ),
                      IconButton.filled(
                        onPressed: () {},
                        icon: const Icon(LucideIcons.phone, size: 19),
                        style: IconButton.styleFrom(backgroundColor: FleetoraColors.brandOrange, foregroundColor: Colors.white),
                        tooltip: 'Hubungi driver',
                      ),
                    ],
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
