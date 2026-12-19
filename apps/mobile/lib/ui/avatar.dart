import 'package:flutter/material.dart';

import '../core/theme.dart';

String initialsOf(String name) {
  final parts = name.trim().split(RegExp(r'[\s._-]+')).where((s) => s.isNotEmpty).toList();
  if (parts.isEmpty) return '—';
  if (parts.length == 1) return parts.first.substring(0, parts.first.length >= 2 ? 2 : 1).toUpperCase();
  return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
}

/// Avatar bulat: foto jaringan bila ada, fallback inisial bertema.
class Avatar extends StatelessWidget {
  const Avatar({
    super.key,
    required this.name,
    this.url,
    this.size = 44,
    this.background = C.orangeTint,
    this.foreground = C.orangeDark,
    this.borderColor,
    this.borderWidth = 2,
  });

  final String name;
  final String? url;
  final double size;
  final Color background;
  final Color foreground;
  final Color? borderColor;
  final double borderWidth;

  @override
  Widget build(BuildContext context) {
    final hasUrl = url != null && url!.isNotEmpty;
    final fallback = Container(
      width: size,
      height: size,
      alignment: Alignment.center,
      color: background,
      child: Text(
        initialsOf(name),
        style: AppText.titleMd.copyWith(
          color: foreground,
          fontSize: size * 0.34,
          height: 1,
        ),
      ),
    );

    final image = hasUrl
        ? Image.network(
            url!,
            width: size,
            height: size,
            fit: BoxFit.cover,
            errorBuilder: (_, _, _) => fallback,
            loadingBuilder: (_, child, progress) => progress == null ? child : fallback,
          )
        : fallback;

    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        border: borderColor == null ? null : Border.all(color: borderColor!, width: borderWidth),
      ),
      child: ClipOval(child: image),
    );
  }
}
