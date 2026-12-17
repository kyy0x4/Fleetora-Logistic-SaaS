import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/theme.dart';

/// Kerangka utama: konten branch + tab bar kaca mengambang (liquid glass),
/// ikon tab aktif dalam lingkaran oranye seperti referensi desain.
class AppShell extends StatelessWidget {
  const AppShell({super.key, required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  static const _destinations = <({IconData icon, String label})>[
    (icon: LucideIcons.house, label: 'Beranda'),
    (icon: LucideIcons.mapPin, label: 'Liveview'),
    (icon: LucideIcons.route, label: 'Trip'),
    (icon: LucideIcons.heartPulse, label: 'Tenko'),
    (icon: LucideIcons.userRound, label: 'Profil'),
  ];

  void _onTap(int index) {
    navigationShell.goBranch(index, initialLocation: index == navigationShell.currentIndex);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: FleetoraColors.ground,
      body: Stack(
        children: [
          navigationShell,
          Positioned(
            left: FleetoraSpacing.lg,
            right: FleetoraSpacing.lg,
            bottom: FleetoraSpacing.lg,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(999),
              child: BackdropFilter(
                filter: ImageFilter.blur(sigmaX: 18, sigmaY: 18),
                child: Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: FleetoraColors.surface.withValues(alpha: 0.82),
                    borderRadius: BorderRadius.circular(999),
                    border: Border.all(color: FleetoraColors.surface),
                    boxShadow: const [
                      BoxShadow(color: Color(0x1A191A18), blurRadius: 24, offset: Offset(0, 10)),
                    ],
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      for (var i = 0; i < _destinations.length; i++)
                        _TabButton(
                          icon: _destinations[i].icon,
                          label: _destinations[i].label,
                          selected: navigationShell.currentIndex == i,
                          onTap: () => _onTap(i),
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _TabButton extends StatelessWidget {
  const _TabButton({
    required this.icon,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final color = selected ? FleetoraColors.ink : FleetoraColors.inkMuted;
    return Expanded(
      child: Semantics(
        button: true,
        selected: selected,
        label: label,
        child: InkWell(
          borderRadius: BorderRadius.circular(999),
          onTap: onTap,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 220),
            curve: Curves.easeInOutCubic,
            padding: const EdgeInsets.symmetric(vertical: 9),
            decoration: BoxDecoration(
              color: selected ? FleetoraColors.brandOrange : Colors.transparent,
              borderRadius: BorderRadius.circular(999),
            ),
            child: Icon(icon, size: 21, color: selected ? Colors.white : color),
          ),
        ),
      ),
    );
  }
}
