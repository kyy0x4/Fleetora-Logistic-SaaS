import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/supabase_client.dart';
import '../../core/theme.dart';
import '../dashboard/dashboard_repository.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  final _searchController = TextEditingController();
  String _statusFilter = 'Semua';

  static const _filters = ['Semua', 'Berangkat', 'Loading', 'Selesai', 'Menunggu'];

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final summaryAsync = ref.watch(dashboardSummaryProvider);
    final tripsAsync = ref.watch(dashboardTripsProvider);
    final reduced = MediaQuery.maybeOf(context)?.disableAnimations ?? false;
    final email = supabaseClient?.auth.currentUser?.email;
    final isDemo = ref.watch(demoModeProvider);

    Widget anim(int step, Widget child) {
      if (reduced) return child;
      return child
          .animate()
          .fadeIn(duration: 300.ms, curve: Curves.easeInOutCubic, delay: (step * 70).ms, begin: 0.3)
          .slideY(begin: 0.05, end: 0, duration: 300.ms, curve: Curves.easeInOutCubic, delay: (step * 70).ms);
    }

    return Scaffold(
      backgroundColor: FleetoraColors.ground,
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () async {
            ref.invalidate(dashboardSummaryProvider);
            ref.invalidate(dashboardTripsProvider);
            await Future.wait([ref.read(dashboardSummaryProvider.future), ref.read(dashboardTripsProvider.future)]);
          },
          child: ListView(
            padding: const EdgeInsets.fromLTRB(FleetoraSpacing.pageMargin, FleetoraSpacing.xl, FleetoraSpacing.pageMargin, 120),
            children: [
              anim(
                0,
                Row(
                  children: [
                    CircleAvatar(
                      radius: 21,
                      backgroundColor: FleetoraColors.brandOrange,
                      foregroundColor: Colors.white,
                      child: Text(
                        _initials(email),
                        style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                      ),
                    ),
                    const Spacer(),
                    IconButton(
                      onPressed: () {},
                      icon: const Icon(LucideIcons.bell, size: 21, color: FleetoraColors.ink),
                      style: IconButton.styleFrom(backgroundColor: FleetoraColors.surface),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: FleetoraSpacing.lg),
              anim(
                1,
                const Text(
                  'Tracking\nArmada',
                  style: TextStyle(fontSize: 34, height: 38 / 34, letterSpacing: -0.34, fontWeight: FontWeight.w600, color: FleetoraColors.ink),
                ),
              ),
              const SizedBox(height: FleetoraSpacing.lg),
              anim(
                2,
                TextField(
                  controller: _searchController,
                  decoration: const InputDecoration(
                    hintText: 'Cari plat, driver, tujuan…',
                    prefixIcon: Icon(LucideIcons.search, size: 18, color: FleetoraColors.inkMuted),
                  ),
                  onChanged: (_) => setState(() {}),
                ),
              ),
              const SizedBox(height: FleetoraSpacing.md),
              anim(
                3,
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      for (final label in _filters)
                        Padding(
                          padding: const EdgeInsets.only(right: FleetoraSpacing.sm),
                          child: ChoiceChip(
                            label: Text(label),
                            selected: _statusFilter == label,
                            onSelected: (_) => setState(() => _statusFilter = label),
                            selectedColor: FleetoraColors.ink,
                            labelStyle: TextStyle(
                              color: _statusFilter == label ? Colors.white : FleetoraColors.inkMuted,
                              fontSize: 12,
                              fontWeight: FontWeight.w500,
                            ),
                            showCheckmark: false,
                            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: FleetoraSpacing.lg),
              summaryAsync.when(
                loading: () => const _HomeSkeleton(),
                error: (_, _) => const _HomeError(),
                data: (summary) {
                  final trips = tripsAsync.asData?.value ?? const <DashboardTrip>[];
                  final query = _searchController.text.trim().toLowerCase();
                  final visible = trips.where((t) {
                    final matchStatus = _statusFilter == 'Semua' || t.status == _statusFilter.toUpperCase();
                    final matchQuery = query.isEmpty ||
                        '${t.nopol} ${t.driver} ${t.pdcBongkar} ${t.ritase}'.toLowerCase().contains(query);
                    return matchStatus && matchQuery;
                  }).toList();
                  final featured = visible.where((t) => t.status != 'SELESAI').firstOrNull ?? (visible.isEmpty ? null : visible.first);

                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (featured != null) ...[
                        anim(4, _FeaturedTripCard(trip: featured, onTap: () => context.push('/trip/${featured.id}'))),
                        const SizedBox(height: FleetoraSpacing.lg),
                      ],
                      anim(
                        5,
                        GridView.count(
                          crossAxisCount: 2,
                          shrinkWrap: true,
                          physics: const NeverScrollableScrollPhysics(),
                          mainAxisSpacing: FleetoraSpacing.md,
                          crossAxisSpacing: FleetoraSpacing.md,
                          childAspectRatio: 1.55,
                          children: [
                            _StatTile(
                              value: summary.totalArmada.toString(),
                              label: 'Total Armada',
                              sub: '${summary.armadaBeroperasi} beroperasi',
                              filled: true,
                            ),
                            _StatTile(value: summary.tripAktif.toString(), label: 'Trip Aktif', sub: '${summary.tripLate} terlambat berangkat'),
                            _StatTile(value: summary.tripSelesai.toString(), label: 'Selesai Hari Ini', sub: 'Ritase tuntas'),
                            _StatTile(value: summary.tripMenunggu.toString(), label: 'Menunggu', sub: 'Belum berangkat'),
                          ],
                        ),
                      ),
                      const SizedBox(height: FleetoraSpacing.xl),
                      anim(
                        6,
                        Text(
                          partialSummaryNote(isDemo),
                          style: const TextStyle(fontSize: 11, color: FleetoraColors.inkSubtle),
                        ),
                      ),
                      const SizedBox(height: FleetoraSpacing.md),
                      ...visible.asMap().entries.map(
                            (e) => Padding(
                              padding: const EdgeInsets.only(bottom: FleetoraSpacing.md),
                              child: anim(
                                7,
                                _TripRow(trip: e.value, onTap: () => context.push('/trip/${e.value.id}')),
                              ),
                            ),
                          ),
                      if (visible.isEmpty)
                        const Padding(
                          padding: EdgeInsets.only(top: 24),
                          child: Text(
                            'Tidak ada trip yang cocok dengan pencarian/filter ini.',
                            textAlign: TextAlign.center,
                            style: TextStyle(fontSize: 12, color: FleetoraColors.inkMuted),
                          ),
                        ),
                    ],
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  String _initials(String? email) {
    if (email == null || email.isEmpty) return 'RS';
    return email.split('@').first.split(RegExp(r'[._-]')).where((s) => s.isNotEmpty).take(2).map((s) => s[0].toUpperCase()).join();
  }

  String partialSummaryNote(bool isDemo) => isDemo ? 'Menampilkan data contoh (mode demo).' : 'Data operasional hari ini.';
}

class _HomeSkeleton extends StatelessWidget {
  const _HomeSkeleton();

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Container(height: 150, decoration: BoxDecoration(color: FleetoraColors.surfaceContainer, borderRadius: BorderRadius.circular(24))),
        const SizedBox(height: FleetoraSpacing.lg),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: FleetoraSpacing.md,
          crossAxisSpacing: FleetoraSpacing.md,
          childAspectRatio: 1.55,
          children: List.generate(4, (_) => Container(decoration: BoxDecoration(color: FleetoraColors.surfaceContainer, borderRadius: BorderRadius.circular(20)))),
        ),
      ],
    );
  }
}

class _HomeError extends StatelessWidget {
  const _HomeError();

  @override
  Widget build(BuildContext context) {
    return const Padding(
      padding: EdgeInsets.only(top: 24),
      child: Text(
        'Gagal memuat ringkasan. Tarik untuk mencoba lagi.',
        textAlign: TextAlign.center,
        style: TextStyle(fontSize: 12, color: FleetoraColors.inkMuted),
      ),
    );
  }
}

class _StatTile extends StatelessWidget {
  const _StatTile({required this.value, required this.label, required this.sub, this.filled = false});

  final String value;
  final String label;
  final String sub;
  final bool filled;

  @override
  Widget build(BuildContext context) {
    final fg = filled ? Colors.white : FleetoraColors.ink;
    return Container(
      padding: const EdgeInsets.all(FleetoraSpacing.lg),
      decoration: BoxDecoration(
        color: filled ? FleetoraColors.brandOrange : FleetoraColors.surface,
        borderRadius: BorderRadius.circular(20),
        border: filled ? null : Border.all(color: FleetoraColors.outline),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(value, style: TextStyle(fontSize: 28, height: 1, fontWeight: FontWeight.w600, color: fg)),
          const SizedBox(height: 4),
          Text(label, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w500, color: filled ? Colors.white.withValues(alpha: 0.85) : FleetoraColors.inkMuted)),
          Text(sub, style: TextStyle(fontSize: 10, color: filled ? Colors.white.withValues(alpha: 0.75) : FleetoraColors.inkSubtle), maxLines: 1, overflow: TextOverflow.ellipsis),
        ],
      ),
    );
  }
}

int _stageOf(DashboardTrip trip) {
  if (trip.actualUnloading != null) return 4;
  if (trip.actualOutPdc != null) return 3;
  if (trip.actualInPdc != null) return 2;
  if (trip.actualOutpool != null) return 1;
  return 0;
}

class _FeaturedTripCard extends StatelessWidget {
  const _FeaturedTripCard({required this.trip, required this.onTap});

  final DashboardTrip trip;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final stage = _stageOf(trip);
    return Material(
      color: FleetoraColors.brandOrange,
      borderRadius: BorderRadius.circular(24),
      child: InkWell(
        borderRadius: BorderRadius.circular(24),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(FleetoraSpacing.xl),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Container(
                    width: 42,
                    height: 42,
                    decoration: const BoxDecoration(shape: BoxShape.circle, color: Color(0x33FFFFFF)),
                    child: const Icon(LucideIcons.truck, color: Colors.white, size: 20),
                  ),
                  const SizedBox(width: FleetoraSpacing.md),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(trip.nopol, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: Colors.white)),
                        Text(trip.driver, style: TextStyle(fontSize: 11, color: Colors.white.withValues(alpha: 0.85))),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(999)),
                    child: Text(trip.status, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: FleetoraColors.brandOrangeDark)),
                  ),
                ],
              ),
              const SizedBox(height: FleetoraSpacing.xl),
              Row(
                children: List.generate(5, (i) {
                  final done = i < stage;
                  final current = i == stage;
                  return Expanded(
                    child: Row(
                      children: [
                        Container(
                          width: 20,
                          height: 20,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: done || current ? Colors.white : Colors.transparent,
                            border: Border.all(color: Colors.white, width: 1.6),
                          ),
                          child: done ? const Icon(LucideIcons.check, size: 12, color: FleetoraColors.brandOrange) : null,
                        ),
                        if (i < 4)
                          Expanded(
                            child: Container(
                              height: 2,
                              margin: const EdgeInsets.symmetric(horizontal: 4),
                              color: Colors.white.withValues(alpha: done ? 1 : 0.45),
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
                  Text(trip.pdcMuat.isEmpty ? 'Pool' : trip.pdcMuat, style: TextStyle(fontSize: 11, color: Colors.white.withValues(alpha: 0.9))),
                  Text(trip.pdcBongkar.isEmpty ? 'Tujuan' : trip.pdcBongkar, style: TextStyle(fontSize: 11, color: Colors.white.withValues(alpha: 0.9))),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _TripRow extends StatelessWidget {
  const _TripRow({required this.trip, required this.onTap});

  final DashboardTrip trip;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final (color, bg) = switch (trip.status) {
      'SELESAI' => (FleetoraColors.successText, FleetoraColors.successTint),
      'BERANGKAT' || 'DI_TUJUAN' => (FleetoraColors.infoText, FleetoraColors.infoTint),
      'LOADING' || 'MENUNGGU' => (FleetoraColors.warningText, FleetoraColors.warningTint),
      _ => (FleetoraColors.inkMuted, FleetoraColors.surfaceContainer),
    };
    return Material(
      color: FleetoraColors.surface,
      borderRadius: BorderRadius.circular(20),
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(FleetoraSpacing.lg),
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(20), border: Border.all(color: FleetoraColors.outline)),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(trip.nopol, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: FleetoraColors.ink)),
                    const SizedBox(height: 2),
                    Text(
                      '${trip.driver} · ${trip.pdcMuat.isEmpty ? '—' : trip.pdcMuat} → ${trip.pdcBongkar.isEmpty ? '—' : trip.pdcBongkar}',
                      style: const TextStyle(fontSize: 11, color: FleetoraColors.inkMuted),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(999)),
                child: Text(trip.status, style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: color)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
