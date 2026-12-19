import 'package:flutter/cupertino.dart' show CupertinoPageTransitionsBuilder;
import 'package:flutter/material.dart';

/// Token warna persis dari referensi desain (Example/mobile/*/code.html).
abstract final class C {
  static const orange = Color(0xFFFF6B00);
  static const orangeTint = Color(0xFFFFEDE6);
  static const orangeDark = Color(0xFFB74C00);
  static const ground = Color(0xFFF6F5F2);
  static const ink = Color(0xFF191A18);
  static const inkMuted = Color(0xFF5E605A);
  static const inkSubtle = Color(0xFF767871);
  static const outline = Color(0xFFE2E3DB);
  static const surface = Color(0xFFFFFFFF);
  static const surfaceContainer = Color(0xFFF1F1E9);

  static const success = Color(0xFF368645);
  static const successTint = Color(0xFFE8F5EB);
  static const successText = Color(0xFF1B5E28);
  static const warning = Color(0xFF9D6D29);
  static const warningTint = Color(0xFFFFF4E5);
  static const warningText = Color(0xFF845400);
  static const danger = Color(0xFFD34247);
  static const dangerTint = Color(0xFFFFEDEB);
  static const dangerText = Color(0xFFB5242F);
  static const info = Color(0xFF387AB9);
  static const infoTint = Color(0xFFE9F1FF);
  static const infoText = Color(0xFF0162A2);
  static const purple = Color(0xFF7C5CFC);
  static const purpleTint = Color(0xFFF2EEFF);
  static const purpleText = Color(0xFF5235C4);
}

/// Radius mengikuti skala referensi: sm 8, base 12, md 16, lg 20, xl 24.
abstract final class R {
  static const sm = 8.0;
  static const base = 12.0;
  static const md = 16.0;
  static const lg = 20.0;
  static const xl = 24.0;
  static const pill = 999.0;
}

abstract final class S {
  static const xs = 4.0;
  static const sm = 8.0;
  static const md = 12.0;
  static const lg = 16.0;
  static const xl = 20.0;
  static const xxl = 24.0;
  static const page = 20.0;
  static const bottomBar = 112.0;
}

/// Shadow lembut referensi — kartu tanpa border, hanya bayangan halus.
abstract final class Shadows {
  static const card = <BoxShadow>[
    BoxShadow(color: Color(0x0D191A18), blurRadius: 24, offset: Offset(0, 8)),
  ];
  static const subtle = <BoxShadow>[
    BoxShadow(color: Color(0x0A191A18), blurRadius: 16, offset: Offset(0, 4)),
  ];
  static const orange = <BoxShadow>[
    BoxShadow(color: Color(0x38FF6B00), blurRadius: 28, offset: Offset(0, 12)),
  ];
  static const orangeStrong = <BoxShadow>[
    BoxShadow(color: Color(0x3DFF6B00), blurRadius: 32, offset: Offset(0, 14)),
  ];
  static const tabBar = <BoxShadow>[
    BoxShadow(color: Color(0x1A191A18), blurRadius: 32, offset: Offset(0, 12)),
  ];
  static const glass = <BoxShadow>[
    BoxShadow(color: Color(0x1F191A18), blurRadius: 40, offset: Offset(0, 16)),
  ];
}

/// Skala tipografi persis dari referensi.
abstract final class AppText {
  static const tabular = <FontFeature>[FontFeature.tabularFigures()];

  static TextStyle _s(
    double size,
    double height, {
    double ls = 0,
    FontWeight w = FontWeight.w400,
    Color color = C.ink,
  }) =>
      TextStyle(
        fontFamily: 'Outfit',
        fontSize: size,
        height: height / size,
        letterSpacing: ls,
        fontWeight: w,
        color: color,
      );

  static final displayLg = _s(34, 38, ls: -0.34, w: FontWeight.w600);
  static final displayLgMobile = _s(32, 36, ls: -0.32, w: FontWeight.w600);
  static final headlineLg = _s(24, 30, ls: -0.24, w: FontWeight.w600);
  static final headlineMd = _s(20, 26, ls: -0.2, w: FontWeight.w600);
  static final titleLg = _s(18, 24, ls: -0.1, w: FontWeight.w600);
  static final titleMd = _s(16, 22, w: FontWeight.w600);
  static final bodyLg = _s(14, 20);
  static final bodyMd = _s(13, 18);
  static final labelLg = _s(14, 18, w: FontWeight.w500);
  static final labelMd = _s(12, 16, ls: 0.1, w: FontWeight.w500);
  static final labelSm = _s(12, 14, ls: 0.2, w: FontWeight.w500);
  static final micro = _s(12, 12, ls: 0.4, w: FontWeight.w600);

  static TextStyle num(TextStyle s) => s.copyWith(fontFeatures: tabular);
}

/// Varian warna semantik untuk pill/badge.
enum Tone { success, warning, danger, info, orange, purple, neutral }

class TonePair {
  const TonePair(this.bg, this.fg);
  final Color bg;
  final Color fg;
}

TonePair tonePair(Tone tone) => switch (tone) {
      Tone.success => const TonePair(C.successTint, C.successText),
      Tone.warning => const TonePair(C.warningTint, C.warningText),
      Tone.danger => const TonePair(C.dangerTint, C.dangerText),
      Tone.info => const TonePair(C.infoTint, C.infoText),
      Tone.orange => const TonePair(C.orangeTint, C.orangeDark),
      Tone.purple => const TonePair(C.purpleTint, C.purpleText),
      Tone.neutral => const TonePair(C.surfaceContainer, C.inkMuted),
    };

abstract final class AppTheme {
  static ThemeData light() {
    const scheme = ColorScheme(
      brightness: Brightness.light,
      primary: C.orange,
      onPrimary: C.ink,
      primaryContainer: C.orangeTint,
      onPrimaryContainer: Color(0xFF561F00),
      secondary: C.info,
      onSecondary: Colors.white,
      error: C.danger,
      onError: Colors.white,
      surface: C.surface,
      onSurface: C.ink,
      onSurfaceVariant: C.inkMuted,
      surfaceContainerHighest: C.surfaceContainer,
      surfaceContainer: C.surfaceContainer,
      surfaceDim: C.ground,
      outline: C.outline,
      outlineVariant: C.outline,
    );

    final text = TextTheme(
      displayLarge: AppText.displayLg,
      displayMedium: AppText.displayLgMobile,
      displaySmall: AppText.headlineLg,
      headlineLarge: AppText.headlineLg,
      headlineMedium: AppText.headlineMd,
      headlineSmall: AppText.titleLg,
      titleLarge: AppText.titleMd,
      titleMedium: AppText.titleMd,
      titleSmall: AppText.labelLg,
      bodyLarge: AppText.bodyLg,
      bodyMedium: AppText.bodyMd,
      bodySmall: AppText.bodyMd,
      labelLarge: AppText.labelLg,
      labelMedium: AppText.labelMd,
      labelSmall: AppText.labelSm,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: C.ground,
      fontFamily: 'Outfit',
      textTheme: text,
      dividerTheme: const DividerThemeData(color: C.outline, thickness: 1, space: 1),
      iconTheme: const IconThemeData(color: C.ink, size: 20),
      splashFactory: InkSparkle.splashFactory,
      pageTransitionsTheme: const PageTransitionsTheme(
        builders: {
          TargetPlatform.android: CupertinoPageTransitionsBuilder(),
          TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
          TargetPlatform.macOS: CupertinoPageTransitionsBuilder(),
        },
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: C.orange,
          foregroundColor: C.ink,
          minimumSize: const Size.fromHeight(48),
          shape: const StadiumBorder(),
          elevation: 0,
          textStyle: AppText.labelLg,
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: C.ink,
          side: const BorderSide(color: C.outline),
          minimumSize: const Size.fromHeight(48),
          shape: const StadiumBorder(),
          textStyle: AppText.labelLg,
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: C.orangeDark,
          textStyle: AppText.labelMd,
          minimumSize: Size.zero,
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
          tapTargetSize: MaterialTapTargetSize.shrinkWrap,
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: C.surface,
        isDense: true,
        hintStyle: AppText.bodyLg.copyWith(color: C.inkSubtle),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(R.pill),
          borderSide: const BorderSide(color: C.outline),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(R.pill),
          borderSide: const BorderSide(color: C.outline),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(R.pill),
          borderSide: const BorderSide(color: C.orange, width: 1.4),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(R.pill),
          borderSide: const BorderSide(color: C.danger, width: 1.4),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(R.pill),
          borderSide: const BorderSide(color: C.danger, width: 1.4),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: Colors.transparent,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: C.ink,
        contentTextStyle: AppText.bodyMd.copyWith(color: Colors.white),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(R.base)),
      ),
    );
  }
}
