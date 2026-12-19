import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/auth.dart';
import '../../core/motion.dart';
import '../../core/supabase_client.dart';
import '../../core/theme.dart';
import '../../data/models.dart';
import '../../data/providers.dart';
import '../../ui/app_card.dart';
import '../../ui/avatar.dart';
import '../../ui/page.dart';
import '../../ui/sheet.dart';

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  bool _signingOut = false;

  Future<void> _signOut() async {
    setState(() => _signingOut = true);
    try {
      if (ref.read(demoModeProvider)) {
        setDemoMode(false);
      } else {
        final client = supabaseClient;
        if (client != null) await client.auth.signOut();
      }
      // Redirect ke login ditangani router saat status auth berubah.
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Gagal keluar. Periksa koneksi lalu coba lagi.')),
      );
    } finally {
      if (mounted) setState(() => _signingOut = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDemo = ref.watch(demoModeProvider);
    final user = ref.watch(authStateProvider).asData?.value?.user;

    final name = isDemo ? 'Raka Pratama' : (user?.email != null ? _nameFromEmail(user!.email!) : 'Pengguna');
    final email = isDemo ? 'demo@fleetora.id' : (user?.email ?? '—');
    final lastSignIn = user?.lastSignInAt;
    final provider = user?.appMetadata['provider']?.toString() ?? (isDemo ? 'demo' : 'email');
    final userId = isDemo ? 'MODE-DEMO' : (user?.id ?? '—');

    return Scaffold(
      backgroundColor: C.ground,
      body: SafeArea(
        child: PageFrame(
          children: [
            Stagger(
              index: 0,
              child: Text('Profil', style: AppText.displayLgMobile),
            ),
            const Gap(),

            // Kartu identitas
            Stagger(
              index: 1,
              child: AppCard(
                child: Row(
                  children: [
                    Avatar(
                      name: name,
                      size: 64,
                      background: C.orangeTint,
                      foreground: C.orangeDark,
                      borderColor: C.orangeTint,
                      borderWidth: 2,
                    ),
                    const SizedBox(width: S.lg),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Wrap(
                            spacing: S.sm,
                            runSpacing: 4,
                            crossAxisAlignment: WrapCrossAlignment.center,
                            children: [
                              Text(name, style: AppText.titleLg, maxLines: 1, overflow: TextOverflow.ellipsis),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: S.sm, vertical: 2),
                                decoration: BoxDecoration(
                                  color: C.orangeTint,
                                  borderRadius: BorderRadius.circular(R.pill),
                                ),
                                child: Text(
                                  'Monitoring',
                                  style: AppText.labelSm.copyWith(color: C.orangeDark),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            email,
                            style: AppText.bodyMd.copyWith(color: C.inkMuted),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: S.md),

            // Fakta akun
            Stagger(
              index: 2,
              child: AppCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text('Informasi Akun', style: AppText.titleLg),
                    const SizedBox(height: S.md),
                    FactRow(label: 'Peran', value: 'Monitoring read-only'),
                    FactRow(label: 'Sumber data', value: isDemo ? 'Mode demo (lokal)' : 'Supabase live'),
                    FactRow(
                      label: 'Login terakhir',
                      value: lastSignIn == null ? (isDemo ? 'Sesi demo' : '—') : fmtDate(lastSignIn),
                    ),
                    FactRow(
                      label: 'Status sesi',
                      value: isDemo || user != null ? 'Aktif' : 'Tidak aktif',
                      valueColor: C.successText,
                      last: true,
                    ),
                  ],
                ),
              ),
            ),
            const Gap(),

            // Menu
            Stagger(
              index: 3,
              child: _MenuRow(
                icon: LucideIcons.userRound,
                title: 'Data Diri',
                subtitle: 'Nama, email, dan ID pengguna',
                onTap: () => _openDataDiri(context, name: name, email: email, userId: userId),
              ),
            ),
            const SizedBox(height: S.md),
            Stagger(
              index: 4,
              child: _MenuRow(
                icon: LucideIcons.shieldCheck,
                title: 'Sesi & Keamanan',
                subtitle: 'Login terakhir dan hak akses',
                onTap: () => _openSessionSheet(
                  context,
                  lastSignIn: lastSignIn,
                  provider: provider,
                  isDemo: isDemo,
                ),
              ),
            ),
            const SizedBox(height: S.md),
            Stagger(
              index: 5,
              child: _MenuRow(
                icon: LucideIcons.info,
                title: 'Tentang Aplikasi',
                subtitle: 'Versi dan cakupan monitoring',
                onTap: () => _openAboutSheet(context),
              ),
            ),
            const Gap(),

            // Keluar
            Stagger(
              index: 6,
              child: OutlinedButton.icon(
                onPressed: _signingOut ? null : _signOut,
                style: OutlinedButton.styleFrom(
                  foregroundColor: C.dangerText,
                  backgroundColor: C.surface,
                  side: BorderSide(color: C.danger.withValues(alpha: 0.35)),
                  minimumSize: const Size.fromHeight(50),
                  shape: const StadiumBorder(),
                  textStyle: AppText.labelLg,
                ),
                icon: _signingOut
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2.2, color: C.dangerText),
                      )
                    : const Icon(LucideIcons.logOut, size: 18),
                label: Text(_signingOut ? 'Keluar…' : 'Keluar'),
              ),
            ),
            const Gap(),

            Stagger(
              index: 7,
              child: Text(
                'Fleetora Mobile v1.0.0 · KMDI Logistics',
                textAlign: TextAlign.center,
                style: AppText.labelSm.copyWith(color: C.inkSubtle),
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _nameFromEmail(String email) {
    final raw = email.split('@').first.replaceAll(RegExp(r'[._-]+'), ' ').trim();
    if (raw.isEmpty) return 'Pengguna';
    return raw
        .split(' ')
        .where((s) => s.isNotEmpty)
        .map((s) => s[0].toUpperCase() + (s.length > 1 ? s.substring(1) : ''))
        .join(' ');
  }

  void _openDataDiri(BuildContext context, {required String name, required String email, required String userId}) {
    showGlassSheet<void>(
      context,
      title: 'Data Diri',
      builder: (ctx) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          FactRow(label: 'Nama', value: name),
          FactRow(label: 'Email', value: email),
          FactRow(label: 'ID pengguna', value: userId.length > 12 ? '${userId.substring(0, 8)}…' : userId),
          const FactRow(label: 'Peran', value: 'Monitoring read-only', last: true),
          const SizedBox(height: S.md),
          Text(
            'Data diri dikelola melalui akun Supabase. Aplikasi mobile hanya menampilkan informasi.',
            style: AppText.labelSm.copyWith(color: C.inkSubtle),
          ),
        ],
      ),
    );
  }

  void _openSessionSheet(
    BuildContext context, {
    required String? lastSignIn,
    required String provider,
    required bool isDemo,
  }) {
    showGlassSheet<void>(
      context,
      title: 'Sesi & Keamanan',
      builder: (ctx) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          FactRow(label: 'Status sesi', value: isDemo ? 'Mode demo (lokal)' : 'Aktif'),
          FactRow(
            label: 'Login terakhir',
            value: lastSignIn == null ? (isDemo ? 'Sesi demo' : '—') : fmtDate(lastSignIn),
          ),
          FactRow(label: 'Metode masuk', value: provider == 'demo' ? 'Mode demo' : 'Email & kata sandi'),
          FactRow(label: 'Akses', value: 'Baca saja (read-only)', last: true),
          const SizedBox(height: S.md),
          Text(
            'Mobile hanya untuk memantau: tidak ada form input operasional selain login. Keluar tersedia lewat tombol Keluar di halaman Profil.',
            style: AppText.labelSm.copyWith(color: C.inkSubtle),
          ),
        ],
      ),
    );
  }

  void _openAboutSheet(BuildContext context) {
    showGlassSheet<void>(
      context,
      title: 'Tentang Aplikasi',
      builder: (ctx) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const FactRow(label: 'Aplikasi', value: 'Fleetora Mobile'),
          const FactRow(label: 'Versi', value: '1.0.0'),
          const FactRow(label: 'Cakupan', value: 'Monitoring armada KMDI'),
          const FactRow(label: 'Hak akses', value: 'Read-only'),
          const FactRow(label: 'Backend', value: 'Supabase (RLS)'),
          const SizedBox(height: S.md),
          Text(
            'Beranda, Liveview, Tenko, Riwayat Ritase, Eco Driving, dan Profil. Tidak ada input operasional di luar login.',
            style: AppText.labelSm.copyWith(color: C.inkSubtle),
          ),
        ],
      ),
    );
  }
}

class _MenuRow extends StatelessWidget {
  const _MenuRow({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      padding: const EdgeInsets.symmetric(horizontal: S.lg, vertical: S.md),
      onTap: onTap,
      child: Row(
        children: [
          IconBadge(icon: icon, size: 40, tone: Tone.orange),
          const SizedBox(width: S.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: AppText.titleMd),
                Text(
                  subtitle,
                  style: AppText.bodyMd.copyWith(color: C.inkMuted),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
          const SizedBox(width: S.sm),
          const Icon(LucideIcons.chevronRight, size: 18, color: C.inkSubtle),
        ],
      ),
    );
  }
}
