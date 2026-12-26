import 'package:flutter/material.dart';

const destinations = ['home', 'planner', 'add', 'finance', 'more'];

Color nadiColor(Object? input, Color fallback) {
  final value = input?.toString() ?? '';
  if (!RegExp(r'^#[0-9a-fA-F]{6}$').hasMatch(value)) return fallback;
  return Color(0xff000000 | int.parse(value.substring(1), radix: 16));
}

class NadiDock extends StatefulWidget {
  const NadiDock(
      {super.key, required this.route, required this.data, required this.open});
  final String route;
  final Map<String, dynamic> data;
  final ValueChanged<String> open;
  @override
  State<NadiDock> createState() => _DockState();
}

class _DockState extends State<NadiDock> {
  int? drag;
  @override
  Widget build(BuildContext context) {
    final data = widget.data;
    final labels = data['language'] == 'en'
        ? ['Home', 'Planner', 'Add', 'Finance', 'More']
        : ['Beranda', 'Agenda', 'Tambah', 'Keuangan', 'Lainnya'];
    const icons = [
      Icons.home_rounded,
      Icons.calendar_month_rounded,
      Icons.add_rounded,
      Icons.account_balance_wallet_rounded,
      Icons.grid_view_rounded
    ];
    final current = destinations.indexOf(widget.route);
    final active = drag ?? (current < 0 ? 4 : current);
    final accent = nadiColor(data['accent'], const Color(0xffad3563));
    final paper = nadiColor(data['surface'], Colors.white);
    final muted =
        nadiColor(data['ink'], const Color(0xff462e39)).withValues(alpha: .7);
    final tint = Color.alphaBlend(accent.withValues(alpha: .12), paper);
    return ColoredBox(
        color: nadiColor(data['bg'], paper),
        child: Padding(
            padding: const EdgeInsets.fromLTRB(10, 4, 10, 8),
            child: Center(
                heightFactor: 1,
                child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 540),
                    child: Material(
                        color: paper,
                        shape: StadiumBorder(side: BorderSide(color: tint)),
                        elevation: 6,
                        shadowColor: accent.withValues(alpha: .22),
                        clipBehavior: Clip.antiAlias,
                        child: Padding(
                            padding: const EdgeInsets.all(5),
                            child: LayoutBuilder(builder: (context, box) {
                              final width = box.maxWidth / 5;
                              return GestureDetector(
                                  onHorizontalDragUpdate: (event) {
                                    final target =
                                        (event.localPosition.dx / width)
                                            .floor()
                                            .clamp(0, 4);
                                    if (target != 2 && target != drag)
                                      setState(() => drag = target);
                                  },
                                  onHorizontalDragCancel: () =>
                                      setState(() => drag = null),
                                  onHorizontalDragEnd: (_) {
                                    final target = drag;
                                    setState(() => drag = null);
                                    if (target != null && target != current)
                                      widget.open(destinations[target]);
                                  },
                                  child: SizedBox(
                                      height: 56,
                                      child: Stack(children: [
                                        AnimatedPositioned(
                                            duration: Duration(
                                                milliseconds:
                                                    drag == null ? 220 : 75),
                                            curve: Curves.easeOutCubic,
                                            left: active * width,
                                            width: width,
                                            top: 0,
                                            bottom: 0,
                                            child: DecoratedBox(
                                                decoration: ShapeDecoration(
                                                    shape:
                                                        const StadiumBorder(),
                                                    color: tint))),
                                        Row(
                                            crossAxisAlignment:
                                                CrossAxisAlignment.stretch,
                                            children: [
                                              for (var i = 0; i < 5; i++)
                                                Expanded(
                                                    child: Semantics(
                                                        button: true,
                                                        label: labels[i],
                                                        selected: i == active,
                                                        excludeSemantics: true,
                                                        onTap: () => widget
                                                            .open(destinations[
                                                                i]),
                                                        child: InkWell(
                                                            customBorder:
                                                                const StadiumBorder(),
                                                            onTap: () =>
                                                                widget.open(
                                                                    destinations[
                                                                        i]),
                                                            child: Center(
                                                                child: i == 2
                                                                    ? CircleAvatar(
                                                                        radius:
                                                                            23,
                                                                        backgroundColor:
                                                                            accent,
                                                                        child: Icon(
                                                                            icons[
                                                                                i],
                                                                            size:
                                                                                30,
                                                                            color: accent.computeLuminance() > .18
                                                                                ? Colors
                                                                                    .black
                                                                                : Colors
                                                                                    .white))
                                                                    : Column(
                                                                        mainAxisSize:
                                                                            MainAxisSize.min,
                                                                        children: [
                                                                            Icon(icons[i],
                                                                                color: i == active ? accent : muted,
                                                                                size: 22),
                                                                            const SizedBox(height: 3),
                                                                            Padding(
                                                                                padding: const EdgeInsets.symmetric(horizontal: 3),
                                                                                child: FittedBox(fit: BoxFit.scaleDown, child: Text(labels[i], maxLines: 1, style: TextStyle(fontSize: 11.5, fontWeight: i == active ? FontWeight.w800 : FontWeight.w600, color: i == active ? accent : muted))))
                                                                          ])))))
                                            ])
                                      ])));
                            })))))));
  }
}
