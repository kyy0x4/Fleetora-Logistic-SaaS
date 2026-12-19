import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'supabase_client.dart';

/// Stream sesi auth (null bila Supabase belum dikonfigurasi / mode demo).
final authStateProvider = StreamProvider<Session?>((ref) {
  final client = supabaseClient;
  if (client == null) return Stream.value(null);
  return client.auth.onAuthStateChange.map((state) => state.session);
});
