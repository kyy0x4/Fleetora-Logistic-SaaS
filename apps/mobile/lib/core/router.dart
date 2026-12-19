import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../features/auth/login_screen.dart';
import '../features/eco/eco_screen.dart';
import '../features/home/home_screen.dart';
import '../features/liveview/liveview_screen.dart';
import '../features/profile/profile_screen.dart';
import '../features/shell/app_shell.dart';
import '../features/tenko/tenko_screen.dart';
import '../features/trip/trip_detail_screen.dart';
import '../features/trip/trip_list_screen.dart';
import 'supabase_client.dart';

bool get _isDemo => demoModeNotifier.value;

final _rootKey = GlobalKey<NavigatorState>(debugLabel: 'root');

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
    navigatorKey: _rootKey,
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
      GoRoute(path: '/eco', builder: (context, state) => const EcoScreen()),
      StatefulShellRoute(
        builder: (context, state, navigationShell) =>
            AppShell(navigationShell: navigationShell),
        navigatorContainerBuilder: (context, navigationShell, children) =>
            AnimatedBranchContainer(
              navigationShell: navigationShell,
              children: children,
            ),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/',
                builder: (context, state) => const HomeScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/liveview',
                builder: (context, state) => const LiveviewScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/tenko',
                builder: (context, state) => const TenkoScreen(),
              ),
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
                    parentNavigatorKey: _rootKey,
                    builder: (context, state) => TripDetailScreen(
                      tripId: state.pathParameters['id'] ?? '',
                    ),
                  ),
                ],
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/profil',
                builder: (context, state) => const ProfileScreen(),
              ),
            ],
          ),
        ],
      ),
    ],
  );
});
