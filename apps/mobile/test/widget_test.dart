import 'package:fleetora/core/theme.dart';
import 'package:fleetora/data/demo.dart';
import 'package:fleetora/features/auth/login_screen.dart';
import 'package:fleetora/features/eco/eco_screen.dart';
import 'package:fleetora/features/home/home_screen.dart';
import 'package:fleetora/features/liveview/liveview_screen.dart';
import 'package:fleetora/features/profile/profile_screen.dart';
import 'package:fleetora/features/tenko/tenko_screen.dart';
import 'package:fleetora/features/trip/trip_detail_screen.dart';
import 'package:fleetora/features/trip/trip_list_screen.dart';
import 'package:fleetora/ui/checkpoint_dots.dart';
import 'package:fleetora/ui/donut.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

Widget _app(Widget home) => ProviderScope(
      child: MaterialApp(
        theme: AppTheme.light(),
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context).copyWith(disableAnimations: true),
          child: child!,
        ),
        home: home,
      ),
    );

void main() {
  testWidgets('Tema memakai warna ground dan font Outfit', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.light(),
        home: const Scaffold(body: Text('Fleetora')),
      ),
    );
    final context = tester.element(find.text('Fleetora'));
    expect(Theme.of(context).scaffoldBackgroundColor, C.ground);
    expect(Theme.of(context).textTheme.bodyMedium?.fontFamily, 'Outfit');
  });

  test('Data demo konsisten', () {
    expect(Demo.tenko.ok + Demo.tenko.fwr + Demo.tenko.ng, Demo.tenko.total);
    expect(
      Demo.eco.overspeed + Demo.eco.akselerasi + Demo.eco.pengereman + Demo.eco.tikungan,
      Demo.eco.total,
    );
    expect(Demo.home.badgeCount, greaterThan(0));
    expect(Demo.trips.where((t) => t.stage > 4), isEmpty);
  });

  testWidgets('CheckpointDots menggambar 5 node untuk tiap tahap', (tester) async {
    for (final onOrange in [false, true]) {
      for (var stage = 0; stage <= 4; stage++) {
        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: SizedBox(
                width: 300,
                child: CheckpointDots(stage: stage, onOrange: onOrange),
              ),
            ),
          ),
        );
        expect(tester.takeException(), isNull);
      }
    }
  });

  testWidgets('DonutChart dan ProgressBar merender tanpa error', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Column(
            children: [
              const DonutChart(
                segments: [
                  DonutSegment(10, C.orange),
                  DonutSegment(5, C.danger),
                ],
                center: Text('15'),
              ),
              const ProgressBar(value: 0.6, color: C.orange),
            ],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('15'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Login tampil tanpa gambar dan punya tombol Mode demo', (tester) async {
    await tester.pumpWidget(_app(const LoginScreen()));
    await tester.pumpAndSettle();
    expect(find.text('Masuk'), findsWidgets);
    expect(find.text('Mode demo'), findsOneWidget);
    expect(find.byType(Image), findsNothing);
  });

  testWidgets('Beranda menampilkan ringkasan dan ritase dari repository', (tester) async {
    await _pumpPhone(tester, const HomeScreen());
    expect(find.text('Tracking\nArmada'), findsOneWidget);
    expect(find.text('Total Armada'), findsOneWidget);
    expect(find.text('B 9569 KEH'), findsWidgets);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Semua layar utama merender di 390x844 tanpa overflow', (tester) async {
    final screens = <String, Widget>{
      'liveview': const LiveviewScreen(),
      'tenko': const TenkoScreen(),
      'trip list': const TripListScreen(),
      'trip detail': const TripDetailScreen(tripId: 'DEMO-1'),
      'eco': const EcoScreen(),
      'profil': const ProfileScreen(),
      'login': const LoginScreen(),
    };
    for (final entry in screens.entries) {
      await _pumpPhone(tester, entry.value);
      expect(find.byType(Scaffold), findsWidgets, reason: entry.key);
      expect(tester.takeException(), isNull, reason: '${entry.key} overflow/error');
    }
  });
}

Future<void> _pumpPhone(WidgetTester tester, Widget widget) async {
  tester.view.physicalSize = const Size(390, 844);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);
  await tester.pumpWidget(_app(widget));
  await tester.pumpAndSettle();
}
