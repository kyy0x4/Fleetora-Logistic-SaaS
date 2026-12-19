import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/auth.dart';
import '../core/supabase_client.dart';
import 'models.dart';
import 'repository.dart';

/// Mode demo sebagai state Riverpod yang disinkronkan dengan notifier global.
class DemoMode extends Notifier<bool> {
  @override
  bool build() {
    void listener() => state = demoModeNotifier.value;
    demoModeNotifier.addListener(listener);
    ref.onDispose(() => demoModeNotifier.removeListener(listener));
    return demoModeNotifier.value;
  }
}

final demoModeProvider = NotifierProvider<DemoMode, bool>(DemoMode.new);

final repositoryProvider = Provider<FleetoraRepository>((ref) => FleetoraRepository());

final homeProvider = FutureProvider<HomeData>((ref) async {
  ref.watch(authStateProvider);
  ref.watch(demoModeProvider);
  return ref.watch(repositoryProvider).home();
});

final tripsProvider = FutureProvider<List<Trip>>((ref) async {
  ref.watch(authStateProvider);
  ref.watch(demoModeProvider);
  return ref.watch(repositoryProvider).trips();
});

final ecoProvider = FutureProvider.family<EcoData, int>((ref, days) async {
  ref.watch(authStateProvider);
  ref.watch(demoModeProvider);
  return ref.watch(repositoryProvider).eco(days: days);
});

final tenkoProvider = FutureProvider<TenkoData>((ref) async {
  ref.watch(authStateProvider);
  ref.watch(demoModeProvider);
  return ref.watch(repositoryProvider).tenko();
});

final tenkoByNopolProvider = FutureProvider.family<TenkoCheck?, String>((ref, nopol) async {
  ref.watch(authStateProvider);
  ref.watch(demoModeProvider);
  return ref.watch(repositoryProvider).tenkoForNopol(nopol);
});

/// Muat ulang seluruh data operasional (pull-to-refresh / setelah login).
void refreshAll(WidgetRef ref) {
  ref.invalidate(homeProvider);
  ref.invalidate(tripsProvider);
  ref.invalidate(ecoProvider);
  ref.invalidate(tenkoProvider);
}
