import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:nadi/screens.dart';
import 'package:nadi/navigation.dart';

void main() {
  testWidgets(
      'persistent navigation handles taps and dragging on narrow screens',
      (tester) async {
    tester.view.physicalSize = const Size(320, 568);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    String result = '';
    Future<void> tap(String text) async {
      await tester.ensureVisible(find.text(text).first);
      await tester.pumpAndSettle();
      await tester.tap(find.text(text).first);
      await tester.pumpAndSettle();
    }

    await tester
        .pumpWidget(const MaterialApp(home: Scaffold(body: SplashScreen())));
    await tester.pump(const Duration(milliseconds: 800));
    expect(find.byType(NadiMark), findsOneWidget);
    await tester.pumpWidget(MaterialApp(
        home: Scaffold(
            bottomNavigationBar: NadiDock(
                route: 'home',
                data: const {'language': 'en'},
                open: (s) => result = s))));
    await tester.pumpAndSettle();
    for (int i = 0; i < 8; i++) {
      await tap('Planner');
      expect(result, 'planner');
      await tap('Home');
      expect(result, 'home');
    }
    await tap('Finance');
    expect(result, 'finance');
    await tap('Home');
    expect(result, 'home');
    await tap('More');
    expect(result, 'more');
    await tester.dragFrom(
        tester.getCenter(find.text('Home')),
        tester.getCenter(find.text('Finance')) -
            tester.getCenter(find.text('Home')));
    await tester.pumpAndSettle();
    expect(result, 'finance');
    expect(tester.takeException(), isNull);
  });
}
