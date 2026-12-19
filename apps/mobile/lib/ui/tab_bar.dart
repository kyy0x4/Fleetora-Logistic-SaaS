import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../core/motion.dart';
import '../core/theme.dart';

class TabDestination {
  const TabDestination(this.icon, this.label);
  final IconData icon;
  final String label;
}

/// Tab bar kaca mengambang — 5 tab ikon tanpa label, tab aktif berupa
/// lingkaran oranye dengan ikon tinta gelap (sesuai referensi).
class GlassTabBar extends StatelessWidget {
  const GlassTabBar({super.key, required this.index, required this.onTap});

  final int index;
  final ValueChanged<int> onTap;

  static const destinations = <TabDestination>[
    TabDestination(LucideIcons.house, 'Beranda'),
    TabDestination(LucideIcons.mapPin, 'Liveview'),
    TabDestination(LucideIcons.globe, 'Tenko'),
    TabDestination(LucideIcons.truck, 'Trip'),
    TabDestination(LucideIcons.userRound, 'Profil'),
  ];

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.bottomCenter,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(S.page, 0, S.page, S.lg),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 350),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(R.pill),
            child: BackdropFilter(
              filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
              child: Container(
                padding: const EdgeInsets.all(S.sm),
                decoration: BoxDecoration(
                  color: C.surface.withValues(alpha: 0.8),
                  borderRadius: BorderRadius.circular(R.pill),
                  border: Border.all(color: C.surface),
                  boxShadow: Shadows.tabBar,
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    for (var i = 0; i < destinations.length; i++)
                      _TabButton(
                        destination: destinations[i],
                        selected: index == i,
                        onTap: () => onTap(i),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _TabButton extends StatelessWidget {
  const _TabButton({required this.destination, required this.selected, required this.onTap});

  final TabDestination destination;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final reduced = Motion.reduced(context);
    return Semantics(
      button: true,
      selected: selected,
      label: destination.label,
      child: Pressable(
        onTap: onTap,
        scale: 0.92,
        child: AnimatedContainer(
          duration: reduced ? Duration.zero : Motion.state,
          curve: Curves.easeOut,
          width: 48,
          height: 48,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: selected ? C.orange : Colors.transparent,
            boxShadow: selected ? Shadows.subtle : null,
          ),
          child: Icon(
            destination.icon,
            size: 22,
            color: selected ? C.ink : C.inkMuted,
          ),
        ),
      ),
    );
  }
}
