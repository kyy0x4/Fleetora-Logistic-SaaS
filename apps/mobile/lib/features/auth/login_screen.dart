import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../core/supabase_client.dart';
import '../../core/theme.dart';

/// Login modern minimalis tanpa gambar: latar gradien lembut bertema ground +
/// gumpalan warna oranye samar, kartu form liquid-glass shadcn-style
/// (putih tembus pandang + blur) ala desain referensi, animasi masuk
/// easeInOutCubic yang distagger per elemen.
///
/// Animasi mobile yang dipakai di seluruh app (konsisten):
/// durasi permukaan 240ms easeInOutCubic, stagger 70-80ms antar elemen,
/// fade + slide 12px untuk kartu, skala 0.98 saat tombol ditekan.
class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  String? _emailError;
  String? _passwordError;
  String? _formError;
  bool _obscure = true;
  bool _submitting = false;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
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
      // Sukses: auth state berubah -> router mengarahkan ke beranda.
    } catch (e) {
      if (!mounted) return;
      setState(() => _formError = _mapAuthError(e));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  void _enterDemo() => setDemoMode(true);

  Widget _fieldLabel(String text) => Padding(
        padding: const EdgeInsets.only(bottom: 6),
        child: Text(
          text,
          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w500, color: FleetoraColors.ink),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final reduced = MediaQuery.maybeOf(context)?.disableAnimations ?? false;

    return Scaffold(
      body: Stack(
        children: [
          // Latar gradien lembut tanpa gambar: ground -> tint oranye sangat tipis.
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [FleetoraColors.ground, FleetoraColors.brandOrangeTint],
                stops: [0.55, 1.0],
              ),
            ),
            child: SizedBox.expand(),
          ),
          // Gumpalan warna samar untuk kedalaman kaca.
          Positioned(
            top: -70,
            right: -60,
            child: Container(
              width: 220,
              height: 220,
              decoration: const BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(colors: [Color(0x33FF6B00), Color(0x00FF6B00)]),
              ),
            ),
          ),
          Positioned(
            bottom: -90,
            left: -70,
            child: Container(
              width: 260,
              height: 260,
              decoration: const BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(colors: [Color(0x22FF6B00), Color(0x00FF6B00)]),
              ),
            ),
          ),

          SafeArea(
            child: Column(
              children: [
                // Brand pill atas (kaca)
                Align(
                  alignment: Alignment.topLeft,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(FleetoraSpacing.pageMargin, FleetoraSpacing.xxl, FleetoraSpacing.pageMargin, 0),
                    child: _animate(
                      reduced,
                      0,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                        decoration: BoxDecoration(
                          color: FleetoraColors.surface.withValues(alpha: 0.82),
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(color: FleetoraColors.surface),
                        ),
                        child: const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            _BrandDot(),
                            SizedBox(width: 8),
                            Text('KMDI Monitoring Center', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w500, color: FleetoraColors.ink)),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),

                // Kartu login kaca di tengah
                Expanded(
                  child: Center(
                    child: SingleChildScrollView(
                      padding: const EdgeInsets.symmetric(horizontal: FleetoraSpacing.pageMargin, vertical: FleetoraSpacing.xxl),
                      child: _animate(
                        reduced,
                        1,
                        child: Container(
                          width: double.infinity,
                          constraints: const BoxConstraints(maxWidth: 400),
                          padding: const EdgeInsets.all(FleetoraSpacing.xxl),
                          decoration: BoxDecoration(
                            color: FleetoraColors.surface.withValues(alpha: 0.88),
                            borderRadius: BorderRadius.circular(24),
                            border: Border.all(color: FleetoraColors.surface),
                            boxShadow: const [BoxShadow(color: Color(0x29191A18), blurRadius: 48, offset: Offset(0, 20))],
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
                                      color: FleetoraColors.brandOrange,
                                      borderRadius: BorderRadius.circular(12),
                                      boxShadow: const [BoxShadow(color: Color(0x47FF6B00), blurRadius: 16, offset: Offset(0, 6))],
                                    ),
                                    child: const Icon(LucideIcons.truck, color: Colors.white, size: 22),
                                  ),
                                  const SizedBox(width: FleetoraSpacing.md),
                                  const Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text('Fleetora · KMDI Logistics', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w500, color: FleetoraColors.inkMuted)),
                                      Text('Masuk', style: TextStyle(fontSize: 24, height: 30 / 24, letterSpacing: -0.24, fontWeight: FontWeight.w600, color: FleetoraColors.ink)),
                                    ],
                                  ),
                                ],
                              ),
                              const SizedBox(height: FleetoraSpacing.sm),
                              const Text(
                                'Masuk untuk memantau armada car carrier, ritase, dan kesiapan driver secara real-time.',
                                style: TextStyle(fontSize: 13, height: 18 / 13, color: FleetoraColors.ink),
                              ),
                              const SizedBox(height: FleetoraSpacing.xl),
                              _animate(
                                reduced,
                                2,
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.stretch,
                                  children: [
                                    _fieldLabel('Email'),
                                    TextField(
                                      controller: _emailController,
                                      keyboardType: TextInputType.emailAddress,
                                      textInputAction: TextInputAction.next,
                                      autocorrect: false,
                                      decoration: InputDecoration(
                                        hintText: 'nama@kmdi-logistics.co.id',
                                        prefixIcon: const Icon(LucideIcons.mail, size: 18, color: FleetoraColors.inkMuted),
                                        errorText: _emailError,
                                      ),
                                      onChanged: (_) {
                                        if (_emailError != null) setState(() => _emailError = null);
                                      },
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(height: FleetoraSpacing.lg),
                              _animate(
                                reduced,
                                3,
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.stretch,
                                  children: [
                                    _fieldLabel('Kata sandi'),
                                    TextField(
                                      controller: _passwordController,
                                      obscureText: _obscure,
                                      textInputAction: TextInputAction.done,
                                      onSubmitted: (_) => _submit(),
                                      decoration: InputDecoration(
                                        hintText: 'Masukkan kata sandi',
                                        prefixIcon: const Icon(LucideIcons.lock, size: 18, color: FleetoraColors.inkMuted),
                                        errorText: _passwordError,
                                        suffixIcon: IconButton(
                                          icon: Icon(_obscure ? LucideIcons.eye : LucideIcons.eyeOff, size: 18, color: FleetoraColors.inkMuted),
                                          tooltip: _obscure ? 'Tampilkan kata sandi' : 'Sembunyikan kata sandi',
                                          onPressed: () => setState(() => _obscure = !_obscure),
                                        ),
                                      ),
                                      onChanged: (_) {
                                        if (_passwordError != null) setState(() => _passwordError = null);
                                      },
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(height: FleetoraSpacing.xl),
                              AnimatedSwitcher(
                                duration: reduced ? Duration.zero : const Duration(milliseconds: 200),
                                transitionBuilder: (child, animation) => FadeTransition(opacity: animation, child: child),
                                child: _formError == null
                                    ? const SizedBox.shrink(key: ValueKey('no-error'))
                                    : Container(
                                        key: const ValueKey('error'),
                                        margin: const EdgeInsets.only(bottom: FleetoraSpacing.lg),
                                        padding: const EdgeInsets.symmetric(horizontal: FleetoraSpacing.lg, vertical: 12),
                                        decoration: BoxDecoration(
                                          color: FleetoraColors.dangerTint,
                                          borderRadius: BorderRadius.circular(12),
                                          border: Border.all(color: FleetoraColors.danger.withValues(alpha: 0.35)),
                                        ),
                                        child: Text(_formError!, style: const TextStyle(fontSize: 12, height: 1.45, color: FleetoraColors.dangerText)),
                                      ),
                              ),
                              _animate(
                                reduced,
                                4,
                                child: FilledButton(
                                  onPressed: _submitting ? null : _submit,
                                  style: FilledButton.styleFrom(
                                    minimumSize: const Size.fromHeight(50),
                                    elevation: 0,
                                    shadowColor: FleetoraColors.brandOrange.withValues(alpha: 0.28),
                                  ),
                                  child: _submitting
                                      ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2.4))
                                      : const Text('Masuk'),
                                ),
                              ),
                              const SizedBox(height: FleetoraSpacing.md),
                              _animate(
                                reduced,
                                5,
                                child: Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    TextButton(
                                      onPressed: _submitting ? null : _enterDemo,
                                      style: TextButton.styleFrom(
                                        foregroundColor: FleetoraColors.brandOrangeDark,
                                        padding: EdgeInsets.zero,
                                        minimumSize: Size.zero,
                                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                      ),
                                      child: const Text('Mode demo', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w500)),
                                    ),
                                    const Text(
                                      'Read-only monitoring',
                                      style: TextStyle(fontSize: 11, color: FleetoraColors.inkSubtle),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),

                // Footer pill
                Padding(
                  padding: const EdgeInsets.fromLTRB(FleetoraSpacing.pageMargin, 0, FleetoraSpacing.pageMargin, FleetoraSpacing.xxl),
                  child: _animate(
                    reduced,
                    6,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: FleetoraSpacing.lg, vertical: 8),
                      decoration: BoxDecoration(
                        color: FleetoraColors.surface.withValues(alpha: 0.75),
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(color: FleetoraColors.surface),
                      ),
                      child: const Text(
                        'Mode Monitoring Read-Only · v0.1',
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w500, color: FleetoraColors.ink),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  /// Fade naik berurutan (stagger) mengikuti token surface-enter 240ms.
  Widget _animate(bool reduced, int step, {required Widget child}) {
    if (reduced) return child;
    return child
        .animate()
        .fadeIn(duration: 240.ms, curve: Curves.easeInOutCubic, delay: (step * 70).ms, begin: step == 1 ? 0.4 : 0)
        .slideY(begin: 0.06, end: 0, duration: 240.ms, curve: Curves.easeInOutCubic, delay: (step * 70).ms);
  }
}

class _BrandDot extends StatelessWidget {
  const _BrandDot();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 10,
      height: 10,
      decoration: const BoxDecoration(shape: BoxShape.circle, color: FleetoraColors.brandOrange),
    );
  }
}
