import 'package:fleetora/core/theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('AppTheme light uses Fleetora ground color', (tester) async {
    await tester.pumpWidget(MaterialApp(theme: AppTheme.light(), home: const Scaffold(body: Text('Fleetora'))));
    expect(find.text('Fleetora'), findsOneWidget);
    final context = tester.element(find.text('Fleetora'));
    expect(Theme.of(context).scaffoldBackgroundColor, FleetoraColors.ground);
  });
}
