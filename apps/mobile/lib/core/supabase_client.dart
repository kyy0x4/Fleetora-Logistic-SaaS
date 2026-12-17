import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

/// Konfigurasi Supabase dari dart-define (anon key bersifat publishable,
/// keamanan dijaga RLS — sama seperti web). Contoh menjalankan lokal:
///
/// flutter run dengan --dart-define SUPABASE_URL dan SUPABASE_ANON_KEY
/// (nilai diambil dari apps/web/.env.local, jangan di-commit).
const supabaseUrl = String.fromEnvironment('SUPABASE_URL');
const supabaseAnonKey = String.fromEnvironment('SUPABASE_ANON_KEY');

bool get supabaseConfigured => supabaseUrl.isNotEmpty && supabaseAnonKey.isNotEmpty;

SupabaseClient? get supabaseClient =>
    supabaseConfigured ? Supabase.instance.client : null;

/// Mode demo in-memory (tanpa persistensi): repository mengembalikan data contoh
/// dan tidak memanggil Supabase sama sekali, seperti perilaku web terbaru.
final ValueNotifier<bool> demoModeNotifier = ValueNotifier<bool>(false);

Future<void> initSupabase() async {
  if (!supabaseConfigured) return;
  await Supabase.initialize(url: supabaseUrl, publishableKey: supabaseAnonKey);
}

void setDemoMode(bool enabled) {
  demoModeNotifier.value = enabled;
}

bool get isDemoMode => demoModeNotifier.value;
