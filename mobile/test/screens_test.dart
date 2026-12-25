import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:nadi/screens.dart';

void main() {
  testWidgets('tour, validation, then English home on a small screen',
      (tester) async {
    tester.view.physicalSize = const Size(320, 568);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    String result = '';
    await tester.pumpWidget(MaterialApp(
        home: Scaffold(
            body: Welcome(
                initial: const {},
                onCancel: () {},
                onFinish: (name, lang) => result = '$lang:$name'))));
    Future<void> tap(String text) async {
      await tester.ensureVisible(find.text(text).first);
      await tester.pumpAndSettle();
      await tester.tap(find.text(text).first);
      await tester.pumpAndSettle();
    }

    await tap('English');
    await tap('Start tour');
    await tap('Drink water');
    expect(find.textContaining('100%'), findsOneWidget);
    for (int i = 0; i < 5; i++) {
      await tap('Next');
    }
    expect(find.text('Settings'), findsWidgets);
    await tap('Finish tour');
    await tester.enterText(find.byType(TextField), '  ');
    await tester.pump();
    expect(
        tester.widget<FilledButton>(find.byType(FilledButton)).enabled, false);
    await tester.enterText(find.byType(TextField), '  Ana  ');
    await tester.pump();
    await tap('Go to Home');
    expect(result, 'en:Ana');
    await tester.pumpWidget(MaterialApp(
        home: HomeScreen(data: const {
      'language': 'en',
      'date': 'Friday',
      'name': 'Ana',
      'tasks': [],
      'done': 0,
      'total': 0,
      'balance': 'Rp 0',
      'due': 0
    }, open: (s) => result = s, toggle: (_) {})));
    await tester.pumpAndSettle();
    await tap('More');
    expect(result, 'more');
  });
}
