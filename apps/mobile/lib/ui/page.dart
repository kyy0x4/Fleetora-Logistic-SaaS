import 'package:flutter/material.dart';

import '../core/motion.dart';
import '../core/theme.dart';

/// Kerangka halaman: lebar maksimum 430 (desain 390), margin 20,
/// jarak atas 24, dan ruang bawah untuk tab bar kaca.
class PageFrame extends StatelessWidget {
  const PageFrame({
    super.key,
    required this.children,
    this.padding,
    this.onRefresh,
    this.controller,
  });

  final List<Widget> children;
  final EdgeInsetsGeometry? padding;
  final Future<void> Function()? onRefresh;
  final ScrollController? controller;

  @override
  Widget build(BuildContext context) {
    final list = ListView(
      controller: controller,
      physics: const AlwaysScrollableScrollPhysics(),
      padding:
          padding ??
          const EdgeInsets.fromLTRB(S.page, S.xxl, S.page, S.bottomBar),
      children: children,
    );

    final content = Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 430),
        child: list,
      ),
    );

    if (onRefresh == null) return content;
    return RefreshIndicator(
      color: C.orange,
      backgroundColor: C.surface,
      onRefresh: onRefresh!,
      child: content,
    );
  }
}

/// Header halaman: judul (boleh 2 baris) + aksi kanan.
class PageHeader extends StatelessWidget {
  const PageHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.trailing,
    this.leading,
  });

  final String title;
  final String? subtitle;
  final Widget? trailing;
  final Widget? leading;

  @override
  Widget build(BuildContext context) {
    final text = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(title, style: AppText.displayLgMobile),
        if (subtitle != null) ...[
          const SizedBox(height: 2),
          Text(subtitle!, style: AppText.bodyMd.copyWith(color: C.inkMuted)),
        ],
      ],
    );

    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (leading != null) ...[leading!, const SizedBox(width: S.md)],
        Expanded(child: text),
        if (trailing != null) ...[
          const SizedBox(width: S.md),
          Padding(padding: const EdgeInsets.only(top: 4), child: trailing!),
        ],
      ],
    );
  }
}

/// Transisi halus saat konten async berganti (skeleton → data / error).
/// Anak harus punya key berbeda per state agar AnimatedSwitcher bekerja.
class SwitchFade extends StatelessWidget {
  const SwitchFade({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final reduced = Motion.reduced(context);
    return AnimatedSwitcher(
      duration: reduced ? Duration.zero : Motion.enter,
      reverseDuration: reduced
          ? Duration.zero
          : const Duration(milliseconds: 160),
      switchInCurve: Motion.curve,
      switchOutCurve: Curves.easeIn,
      layoutBuilder: (current, previous) => Stack(
        alignment: Alignment.topCenter,
        children: [...previous, ?current],
      ),
      transitionBuilder: (child, animation) => FadeTransition(
        opacity: animation,
        child: SlideTransition(
          position: Tween<Offset>(
            begin: const Offset(0, 0.03),
            end: Offset.zero,
          ).animate(animation),
          child: child,
        ),
      ),
      child: child,
    );
  }
}

/// Judul kecil di dalam halaman (mis. "Ritase Lainnya").
class SectionTitle extends StatelessWidget {
  const SectionTitle({super.key, required this.text, this.trailing});

  final String text;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(child: Text(text, style: AppText.titleLg)),
        ?trailing,
      ],
    );
  }
}
