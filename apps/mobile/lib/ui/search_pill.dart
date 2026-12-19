import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../core/theme.dart';

/// Search bar pill kaca seperti referensi (ikon cari + aksi filter di kanan).
class SearchPill extends StatelessWidget {
  const SearchPill({
    super.key,
    required this.controller,
    required this.hint,
    this.onChanged,
    this.onTrailing,
    this.trailingIcon = LucideIcons.slidersHorizontal,
    this.trailingTooltip = 'Filter lanjutan',
  });

  final TextEditingController controller;
  final String hint;
  final ValueChanged<String>? onChanged;
  final VoidCallback? onTrailing;
  final IconData trailingIcon;
  final String trailingTooltip;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(R.pill),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
        child: Container(
          padding: const EdgeInsets.only(left: S.lg, right: S.sm),
          decoration: BoxDecoration(
            color: C.surface.withValues(alpha: 0.8),
            borderRadius: BorderRadius.circular(R.pill),
            border: Border.all(color: C.surface),
            boxShadow: Shadows.subtle,
          ),
          child: Row(
            children: [
              const Icon(LucideIcons.search, size: 18, color: C.inkMuted),
              const SizedBox(width: S.sm),
              Expanded(
                child: TextField(
                  controller: controller,
                  onChanged: onChanged,
                  textInputAction: TextInputAction.search,
                  style: AppText.bodyLg,
                  decoration: InputDecoration(
                    isDense: true,
                    filled: false,
                    hintText: hint,
                    hintStyle: AppText.bodyLg.copyWith(color: C.inkSubtle),
                    border: InputBorder.none,
                    enabledBorder: InputBorder.none,
                    focusedBorder: InputBorder.none,
                    contentPadding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                ),
              ),
              AnimatedSwitcher(
                duration: const Duration(milliseconds: 180),
                switchInCurve: Curves.easeOut,
                switchOutCurve: Curves.easeIn,
                transitionBuilder: (child, animation) => FadeTransition(
                  opacity: animation,
                  child: ScaleTransition(
                    scale: Tween(begin: 0.7, end: 1.0).animate(animation),
                    child: child,
                  ),
                ),
                child: controller.text.isEmpty
                    ? const SizedBox.shrink(key: ValueKey('clear-hidden'))
                    : IconButton(
                        key: const ValueKey('clear-visible'),
                        onPressed: () {
                          controller.clear();
                          onChanged?.call('');
                        },
                        icon: const Icon(
                          LucideIcons.x,
                          size: 16,
                          color: C.inkMuted,
                        ),
                        tooltip: 'Hapus pencarian',
                        visualDensity: VisualDensity.compact,
                      ),
              ),
              IconButton(
                onPressed: onTrailing,
                icon: Icon(trailingIcon, size: 18, color: C.inkMuted),
                tooltip: trailingTooltip,
                visualDensity: VisualDensity.compact,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
