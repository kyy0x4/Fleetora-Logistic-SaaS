import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../core/motion.dart';
import '../../core/supabase_client.dart';
import '../../core/theme.dart';

/// Login modern minimalis tanpa gambar — mengikuti referensi (pill brand di
/// atas, kartu kaca di tengah, footer pill) tetapi latarnya gradien lembut
/// ground→tint oranye, bukan foto.
class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _passwordFocus = FocusNode();
  String? _emailError;
  String? _passwordError;
  String? _formError;
  bool _obscure = true;
  bool _submitting = false;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    _passwordFocus.dispose();
    super.dispose();
  }

  String? _validateEmail(String value) {
    final v = value.trim();
    if (v.isEmpty) return 'Email wajib diisi.';
    if (!RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(v)) {
      return 'Format email belum benar. Contoh: nama@perusahaan.co.id.';
    }
    return null;
  }

  String _mapAuthError(Object error) {
    final message = error is AuthException ? error.message : error.toString();
    if (message.contains('Invalid login credentials')) {
      return 'Email atau kata sandi salah. Periksa kembali, lalu coba lagi.';
    }
    if (message.toLowerCase().contains('rate limit')) {
      return 'Terlalu banyak percobaan masuk. Tunggu sebentar, lalu coba lagi.';
    }
    if (message.toLowerCase().contains('failed to fetch') || message.toLowerCase().contains('network')) {
      return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda, lalu coba lagi.';
    }
    return message;
  }

  Future<void> _submit() async {
    final emailError = _validateEmail(_emailController.text);
    final passwordError = _passwordController.text.isEmpty ? 'Kata sandi wajib diisi.' : null;
    setState(() {
      _emailError = emailError;
      _passwordError = passwordError;
      _formError = null;
    });
    if (emailError != null || passwordError != null) return;

    final client = supabaseClient;
    if (client == null) {
      setState(() => _formError = 'Supabase belum dikonfigurasi (SUPABASE_URL / SUPABASE_ANON_KEY). Gunakan mode demo untuk meninjau.');
      return;
    }

    setState(() => _submitting = true);
    try {
      await client.auth.signInWithPassword(
        email: _emailController.text.trim(),
        password: _passwordController.text,
      );
      // Sukses: auth state berubah → router mengarahkan ke Beranda.
    } catch (e) {
      if (!mounted) return;
      setState(() => _formError = _mapAuthError(e));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  void _enterDemo() => setDemoMode(true);

  Widget _label(String text) => Padding(
        padding: const EdgeInsets.only(bottom: 6),
        child: Text(text, style: AppText.labelMd.copyWith(color: C.ink)),
      );

  @override
  Widget build(BuildContext context) {
    final reduced = Motion.reduced(context);

    Widget enter(int step, Widget child) {
      if (reduced) return child;
      return child
          .animate()
          .fadeIn(duration: Motion.enter, curve: Motion.curve, delay: Motion.stagger(step), begin: 0.3)
          .slideY(begin: 0.05, end: 0, duration: Motion.enter, curve: Motion.curve, delay: Motion.stagger(step));
    }

    return Scaffold(
      body: Stack(
        fit: StackFit.expand,
        children: [
          // Latar gradien lembut tanpa gambar.
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [C.ground, C.ground, C.orangeTint],
                stops: [0, 0.55, 1],
              ),
            ),
          ),
          Positioned(
            top: -80,
            right: -70,
            child: Container(
              width: 240,
              height: 240,
              decoration: const BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(colors: [Color(0x33FF6B00), Color(0x00FF6B00)]),
              ),
            ),
          ),
          Positioned(
            bottom: -100,
            left: -80,
            child: Container(
              width: 280,
              height: 280,
              decoration: const BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(colors: [Color(0x26FF6B00), Color(0x00FF6B00)]),
              ),
            ),
          ),

          SafeArea(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 430),
                child: Column(
                  children: [
                    // Pill brand atas
                    Align(
                      alignment: Alignment.centerLeft,
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(S.page, S.xxl, S.page, 0),
                        child: enter(
                          0,
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: S.md, vertical: S.xs),
                            decoration: BoxDecoration(
                              color: C.surface.withValues(alpha: 0.8),
                              borderRadius: BorderRadius.circular(R.pill),
                              border: Border.all(color: C.surface),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Container(
                                  width: 10,
                                  height: 10,
                                  decoration: const BoxDecoration(shape: BoxShape.circle, color: C.orange),
                                ),
                                const SizedBox(width: S.sm),
                                Text('KMDI Monitoring Center', style: AppText.labelMd.copyWith(color: C.ink)),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),

                    // Kartu kaca login
                    Expanded(
                      child: Center(
                        child: SingleChildScrollView(
                          padding: const EdgeInsets.symmetric(horizontal: S.page, vertical: S.xxl),
                          child: enter(
                            1,
                            ClipRRect(
                              borderRadius: BorderRadius.circular(R.xl),
                              child: BackdropFilter(
                                filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
                                child: Container(
                                  padding: const EdgeInsets.all(S.xxl),
                                  decoration: BoxDecoration(
                                    color: C.surface.withValues(alpha: 0.9),
                                    borderRadius: BorderRadius.circular(R.xl),
                                    border: Border.all(color: C.surface),
                                    boxShadow: Shadows.glass,
                                  ),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.stretch,
                                    children: [
                                      Row(
                                        children: [
                                          Container(
                                            width: 44,
                                            height: 44,
                                            decoration: BoxDecoration(
                                              color: C.orange,
                                              borderRadius: BorderRadius.circular(R.md),
                                              boxShadow: const [
                                                BoxShadow(color: Color(0x47FF6B00), blurRadius: 16, offset: Offset(0, 6)),
                                              ],
                                            ),
                                            child: const Icon(LucideIcons.truck, color: C.ink, size: 22),
                                          ),
                                          const SizedBox(width: S.md),
                                          Expanded(
                                            child: Column(
                                              crossAxisAlignment: CrossAxisAlignment.start,
                                              children: [
                                                Text('Fleetora · KMDI Logistics', style: AppText.labelSm.copyWith(color: C.inkMuted)),
                                                Text('Masuk', style: AppText.headlineLg),
                                              ],
                                            ),
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: S.sm),
                                      Text(
                                        'Masuk untuk memantau armada car carrier, ritase, dan kesiapan driver secara real-time.',
                                        style: AppText.bodyMd,
                                      ),
                                      const SizedBox(height: S.xl),

                                      enter(2, _label('Email')),
                                      enter(
                                        2,
                                        TextField(
                                          controller: _emailController,
                                          keyboardType: TextInputType.emailAddress,
                                          textInputAction: TextInputAction.next,
                                          autocorrect: false,
                                          onSubmitted: (_) => _passwordFocus.requestFocus(),
                                          style: AppText.bodyLg,
                                          decoration: InputDecoration(
                                            hintText: 'nama@kmdi-logistics.co.id',
                                            prefixIcon: const Icon(LucideIcons.mail, size: 18, color: C.inkMuted),
                                            prefixIconConstraints: const BoxConstraints(minWidth: 46),
                                            errorText: _emailError,
                                            errorStyle: AppText.labelSm.copyWith(color: C.dangerText),
                                          ),
                                          onChanged: (_) {
                                            if (_emailError != null) setState(() => _emailError = null);
                                          },
                                        ),
                                      ),
                                      const SizedBox(height: S.lg),

                                      enter(3, _label('Kata sandi')),
                                      enter(
                                        3,
                                        TextField(
                                          controller: _passwordController,
                                          focusNode: _passwordFocus,
                                          obscureText: _obscure,
                                          textInputAction: TextInputAction.done,
                                          onSubmitted: (_) => _submit(),
                                          style: AppText.bodyLg,
                                          decoration: InputDecoration(
                                            hintText: 'Masukkan kata sandi',
                                            prefixIcon: const Icon(LucideIcons.lock, size: 18, color: C.inkMuted),
                                            prefixIconConstraints: const BoxConstraints(minWidth: 46),
                                            errorText: _passwordError,
                                            errorStyle: AppText.labelSm.copyWith(color: C.dangerText),
                                            suffixIcon: IconButton(
                                              icon: Icon(_obscure ? LucideIcons.eye : LucideIcons.eyeOff, size: 18, color: C.inkMuted),
                                              tooltip: _obscure ? 'Tampilkan kata sandi' : 'Sembunyikan kata sandi',
                                              onPressed: () => setState(() => _obscure = !_obscure),
                                            ),
                                          ),
                                          onChanged: (_) {
                                            if (_passwordError != null) setState(() => _passwordError = null);
                                          },
                                        ),
                                      ),
                                      const SizedBox(height: S.xl),

                                      AnimatedSwitcher(
                                        duration: reduced ? Duration.zero : const Duration(milliseconds: 200),
                                        transitionBuilder: (child, animation) => FadeTransition(opacity: animation, child: child),
                                        child: _formError == null
                                            ? const SizedBox.shrink(key: ValueKey('no-error'))
                                            : Container(
                                                key: const ValueKey('error'),
                                                margin: const EdgeInsets.only(bottom: S.lg),
                                                padding: const EdgeInsets.symmetric(horizontal: S.lg, vertical: S.md),
                                                decoration: BoxDecoration(
                                                  color: C.dangerTint,
                                                  borderRadius: BorderRadius.circular(R.base),
                                                  border: Border.all(color: C.danger.withValues(alpha: 0.35)),
                                                ),
                                                child: Text(_formError!, style: AppText.labelSm.copyWith(color: C.dangerText, height: 1.5)),
                                              ),
                                      ),

                                      enter(
                                        4,
                                        FilledButton(
                                          onPressed: _submitting ? null : _submit,
                                          style: FilledButton.styleFrom(
                                            minimumSize: const Size.fromHeight(50),
                                            foregroundColor: C.ink,
                                            disabledBackgroundColor: C.orange.withValues(alpha: 0.6),
                                            disabledForegroundColor: C.ink,
                                            shadowColor: C.orange.withValues(alpha: 0.28),
                                          ),
                                          child: _submitting
                                              ? const SizedBox(
                                                  width: 20,
                                                  height: 20,
                                                  child: CircularProgressIndicator(strokeWidth: 2.4, color: C.ink),
                                                )
                                              : const Text('Masuk'),
                                        ),
                                      ),
                                      const SizedBox(height: S.xl),

                                      enter(
                                        5,
                                        Container(
                                          padding: const EdgeInsets.only(top: S.md),
                                          decoration: BoxDecoration(
                                            border: Border(
                                              top: BorderSide(color: C.outline.withValues(alpha: 0.6)),
                                            ),
                                          ),
                                          child: Row(
                                            children: [
                                              TextButton(
                                                onPressed: _submitting ? null : _enterDemo,
                                                child: Text('Mode demo', style: AppText.labelMd.copyWith(color: C.orangeDark)),
                                              ),
                                              const SizedBox(width: S.sm),
                                              Expanded(
                                                child: Text(
                                                  'Monitoring read-only',
                                                  textAlign: TextAlign.right,
                                                  maxLines: 1,
                                                  overflow: TextOverflow.ellipsis,
                                                  style: AppText.labelSm.copyWith(color: C.inkSubtle),
                                                ),
                                              ),
                                            ],
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),

                    // Footer pill
                    Padding(
                      padding: const EdgeInsets.fromLTRB(S.page, 0, S.page, S.xxl),
                      child: enter(
                        6,
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: S.md, vertical: S.xs),
                          decoration: BoxDecoration(
                            color: C.surface.withValues(alpha: 0.75),
                            borderRadius: BorderRadius.circular(R.pill),
                            border: Border.all(color: C.surface),
                          ),
                          child: Text('Mode Monitoring Read-Only · v2.4', style: AppText.labelSm.copyWith(color: C.ink)),
                        ),
                      ),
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
}
