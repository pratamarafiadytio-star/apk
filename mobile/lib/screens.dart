import 'package:flutter/material.dart';

const rose = Color(0xffb43c68);
const paper = Color(0xfffff6f8);
const ink = Color(0xff422532);
const muted = Color(0xff785f6a);
const blush = Color(0xffffe4ed);

class NadiMark extends StatelessWidget {
  const NadiMark({super.key, this.size = 88});
  final double size;

  @override
  Widget build(BuildContext context) => SizedBox.square(
        dimension: size,
        child: const CustomPaint(painter: _MarkPainter()),
      );
}

class _MarkPainter extends CustomPainter {
  const _MarkPainter();

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(size.width / 300, size.height / 300);
    canvas.drawRRect(
      RRect.fromRectAndRadius(
          const Rect.fromLTWH(0, 0, 300, 300), const Radius.circular(84)),
      Paint()..color = const Color(0xffb14361),
    );
    canvas.translate(50, 50);
    final mark = Path()
      ..moveTo(9, 127)
      ..cubicTo(9, 81, 48, 45, 89, 45)
      ..cubicTo(129, 45, 157, 77, 157, 116)
      ..lineTo(157, 134)
      ..cubicTo(157, 146, 163, 149, 171, 141)
      ..cubicTo(181, 131, 195, 138, 190, 151)
      ..cubicTo(184, 168, 164, 188, 143, 188)
      ..cubicTo(126, 188, 115, 178, 115, 162)
      ..lineTo(115, 122)
      ..cubicTo(115, 104, 103, 90, 87, 90)
      ..cubicTo(69, 90, 54, 105, 54, 126)
      ..lineTo(54, 166)
      ..cubicTo(54, 179, 44, 188, 31, 188)
      ..cubicTo(19, 188, 9, 179, 9, 166)
      ..close()
      ..moveTo(138, 57)
      ..cubicTo(136, 28, 154, 10, 182, 11)
      ..quadraticBezierTo(184, 11, 184, 13)
      ..cubicTo(185, 42, 167, 59, 140, 58)
      ..quadraticBezierTo(138, 58, 138, 57)
      ..close();
    canvas.drawPath(mark, Paint()..color = Colors.white);
    canvas.restore();
  }

  @override
  bool shouldRepaint(_MarkPainter oldDelegate) => false;
}

class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key});
  @override
  Widget build(BuildContext context) => ColoredBox(
      color: paper,
      child: Material(
          color: paper,
          child: Center(
              child: TweenAnimationBuilder<double>(
                  duration: const Duration(milliseconds: 650),
                  tween: Tween(begin: 0, end: 1),
                  curve: Curves.easeOutCubic,
                  builder: (_, v, child) => Opacity(
                      opacity: v,
                      child:
                          Transform.scale(scale: .85 + .15 * v, child: child)),
                  child:
                      const Column(mainAxisSize: MainAxisSize.min, children: [
                    NadiMark(),
                    SizedBox(height: 16),
                    Text('Nadi',
                        style: TextStyle(
                            fontSize: 44,
                            letterSpacing: -2.5,
                            fontWeight: FontWeight.w900,
                            color: ink)),
                    Text('B Y   D A Y S H E E T',
                        style: TextStyle(
                            color: rose,
                            fontWeight: FontWeight.bold,
                            fontSize: 11)),
                    SizedBox(height: 40),
                    SizedBox(
                        width: 90,
                        child: LinearProgressIndicator(
                            color: rose, backgroundColor: blush))
                  ])))));
}
