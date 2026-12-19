import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../core/motion.dart';
import '../../core/theme.dart';
import '../../ui/tab_bar.dart';

/// Kerangka utama: konten branch + tab bar kaca mengambang (liquid glass).
/// Urutan tab mengikuti referensi: Beranda, Liveview, Tenko, Trip, Profil.
class AppShell extends StatelessWidget {
  const AppShell({super.key, required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: C.ground,
      extendBody: true,
      body: Stack(
        children: [
          Positioned.fill(child: navigationShell),
          Positioned.fill(
            child: GlassTabBar(
              index: navigationShell.currentIndex,
              onTap: (index) => navigationShell.goBranch(
                index,
                initialLocation: index == navigationShell.currentIndex,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Kontainer branch dengan animasi pindah tab: halaman baru masuk dari arah
/// tab (kiri/kanan) sambil fade, halaman lama memudar keluar. State tiap tab
/// tetap dipertahankan (semua branch hidup di Stack, yang tersembunyi
/// di-offstage + ticker dimatikan).
class AnimatedBranchContainer extends StatefulWidget {
  const AnimatedBranchContainer({
    super.key,
    required this.navigationShell,
    required this.children,
  });

  final StatefulNavigationShell navigationShell;
  final List<Widget> children;

  @override
  State<AnimatedBranchContainer> createState() =>
      _AnimatedBranchContainerState();
}

class _AnimatedBranchContainerState extends State<AnimatedBranchContainer>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 260),
    value: 1,
  );

  int _current = 0;
  int? _previous;
  int _direction = 1;

  @override
  void initState() {
    super.initState();
    _current = widget.navigationShell.currentIndex;
    _controller.addStatusListener((status) {
      if (status == AnimationStatus.completed && _previous != null && mounted) {
        setState(() => _previous = null);
      }
    });
  }

  @override
  void didUpdateWidget(covariant AnimatedBranchContainer oldWidget) {
    super.didUpdateWidget(oldWidget);
    final next = widget.navigationShell.currentIndex;
    if (next == _current) return;
    _direction = next > _current ? 1 : -1;
    _previous = _current;
    _current = next;
    if (Motion.reduced(context)) {
      _previous = null;
      _controller.value = 1;
    } else {
      _controller.forward(from: 0);
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      fit: StackFit.expand,
      children: [
        for (var i = 0; i < widget.children.length; i++)
          _BranchSlot(
            key: ValueKey('branch-$i'),
            active: i == _current,
            previous: i == _previous,
            direction: _direction,
            controller: _controller,
            child: widget.children[i],
          ),
      ],
    );
  }
}

class _BranchSlot extends StatelessWidget {
  const _BranchSlot({
    super.key,
    required this.active,
    required this.previous,
    required this.direction,
    required this.controller,
    required this.child,
  });

  final bool active;
  final bool previous;
  final int direction;
  final AnimationController controller;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final visible = active || previous;
    return Offstage(
      offstage: !visible,
      child: TickerMode(
        enabled: visible,
        child: IgnorePointer(
          ignoring: !active,
          child: AnimatedBuilder(
            animation: controller,
            child: child,
            builder: (context, child) {
              final curved = Motion.curve.transform(
                controller.value.clamp(0.0, 1.0),
              );
              final double opacity;
              final double dx;
              if (active) {
                opacity = curved;
                dx = direction * 28 * (1 - curved);
              } else if (previous) {
                opacity = 1 - curved;
                dx = -direction * 16 * curved;
              } else {
                opacity = 0;
                dx = 0;
              }
              return Opacity(
                opacity: opacity.clamp(0.0, 1.0),
                child: Transform.translate(offset: Offset(dx, 0), child: child),
              );
            },
          ),
        ),
      ),
    );
  }
}
