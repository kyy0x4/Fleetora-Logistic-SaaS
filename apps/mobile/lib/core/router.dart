import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../features/auth/login_screen.dart';
import '../features/home/home_screen.dart';
import '../features/placeholder/placeholder_screens.dart';
import '../features/shell/app_shell.dart';
import '../features/trip/trip_screen.dart';
import 'supabase_client.dart';

/// Stream sesi auth (null bila Supabase belum dikonfigurasi).
final authStateProvider = StreamProvider<Session?>((ref) {
  final client = supabaseClient;
  if (client == null) return Stream.value(null);
  return client.auth.onAuthStateChange.map((state) => state.session);
});

bool get _isDemo => demoModeNotifier.value;

final routerProvider = Provider<GoRouter>((ref) {
  final refresh = ValueNotifier<int>(0);
  void bump() {
    refresh.value++;
  }

  final authSub = supabaseClient?.auth.onAuthStateChange.listen((_) => bump());
  void demoListener() => bump();
  demoModeNotifier.addListener(demoListener);
  ref.onDispose(() {
    authSub?.cancel();
    demoModeNotifier.removeListener(demoListener);
    refresh.dispose();
  });

  return GoRouter(
    initialLocation: '/',
    refreshListenable: refresh,
    redirect: (context, state) {
      final session = supabaseClient?.auth.currentSession;
      final loggedIn = session != null || _isDemo;
      final atLogin = state.matchedLocation == '/login';
      if (!loggedIn) return atLogin ? null : '/login';
      if (atLogin) return '/';
      return null;
    },
    routes: [
      GoRoute(path: '/login', builder: (context, state) => const LoginScreen()),
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) => AppShell(navigationShell: navigationShell),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/', builder: (context, state) => const HomeScreen()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/liveview', builder: (context, state) => const LiveviewScreen()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/trip',
                builder: (context, state) => const TripListScreen(),
                routes: [
                  GoRoute(
                    path: ':id',
                    builder: (context, state) => TripDetailScreen(tripId: state.pathParameters['id'] ?? ''),
                  ),
                ],
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/tenko', builder: (context, state) => const TenkoHasilScreen()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/profil', builder: (context, state) => const ProfilScreen()),
            ],
          ),
        ],
      ),
    ],
  );
});
