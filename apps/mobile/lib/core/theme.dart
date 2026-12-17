import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// Token desain Fleetora mobile — selaras ekspor Figma (Example/mobile/*/code.html)
/// dan tema terang web (#F6F5F2 ground, oranye brand, tinta #191A18).
class FleetoraColors {
  FleetoraColors._();

  static const brandOrange = Color(0xFFFF6B00);
  static const brandOrangeTint = Color(0xFFFFEDE6);
  static const brandOrangeDark = Color(0xFFB74C00);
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
}

abstract final class AppTheme {
  static ThemeData light() {
    const scheme = ColorScheme(
      brightness: Brightness.light,
      primary: FleetoraColors.brandOrange,
      onPrimary: FleetoraColors.ink,
      primaryContainer: FleetoraColors.brandOrangeTint,
      onPrimaryContainer: Color(0xFF561F00),
      secondary: FleetoraColors.info,
      onSecondary: Colors.white,
      error: FleetoraColors.danger,
      onError: Colors.white,
      surface: FleetoraColors.surface,
      onSurface: FleetoraColors.ink,
      onSurfaceVariant: FleetoraColors.inkMuted,
      surfaceContainerHighest: FleetoraColors.surfaceContainer,
      surfaceContainer: FleetoraColors.surfaceContainer,
      surfaceDim: FleetoraColors.ground,
      outline: FleetoraColors.outline,
      outlineVariant: FleetoraColors.outline,
    );

    final textTheme = GoogleFonts.outfitTextTheme(ThemeData.light().textTheme).apply(
      bodyColor: FleetoraColors.ink,
      displayColor: FleetoraColors.ink,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: FleetoraColors.ground,
      textTheme: textTheme,
      cardTheme: const CardThemeData(
        elevation: 0,
        color: FleetoraColors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(20)),
          side: BorderSide(color: FleetoraColors.outline),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: FleetoraColors.brandOrange,
          foregroundColor: FleetoraColors.ink,
          minimumSize: const Size(48, 48),
          shape: const StadiumBorder(),
          textStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
          elevation: 0,
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: FleetoraColors.ink,
          side: const BorderSide(color: FleetoraColors.outline),
          minimumSize: const Size(48, 48),
          shape: const StadiumBorder(),
          textStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: FleetoraColors.surface,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(999),
          borderSide: const BorderSide(color: FleetoraColors.outline),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(999),
          borderSide: const BorderSide(color: FleetoraColors.outline),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(999),
          borderSide: const BorderSide(color: FleetoraColors.brandOrange, width: 1.4),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(999),
          borderSide: const BorderSide(color: FleetoraColors.danger, width: 1.4),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
        hintStyle: const TextStyle(color: FleetoraColors.inkSubtle, fontSize: 14),
        labelStyle: const TextStyle(color: FleetoraColors.inkMuted, fontSize: 12, fontWeight: FontWeight.w500),
      ),
      chipTheme: const ChipThemeData(
        shape: StadiumBorder(),
        side: BorderSide(color: FleetoraColors.outline),
        backgroundColor: FleetoraColors.surface,
        labelStyle: TextStyle(fontSize: 12, fontWeight: FontWeight.w500, color: FleetoraColors.ink),
      ),
      dividerTheme: const DividerThemeData(color: FleetoraColors.outline, thickness: 1),
    );
  }
}

/// Skala spacing & radius dari token desain.
abstract final class FleetoraSpacing {
  static const xs = 4.0;
  static const sm = 8.0;
  static const md = 12.0;
  static const lg = 16.0;
  static const xl = 20.0;
  static const xxl = 24.0;
  static const pageMargin = 20.0;
}
