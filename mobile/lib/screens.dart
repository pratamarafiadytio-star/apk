import 'package:flutter/material.dart';

const rose = Color(0xffb43c68);
const paper = Color(0xfffff6f8);
const ink = Color(0xff422532);
const muted = Color(0xff785f6a);
const blush = Color(0xffffe4ed);
const headline = TextStyle(
    fontSize: 28,
    height: 1.15,
    fontWeight: FontWeight.w800,
    letterSpacing: -.9);
const heading = TextStyle(fontSize: 18, fontWeight: FontWeight.w700);
const detail = TextStyle(fontSize: 15, height: 1.5, color: muted);

class Bloom extends StatelessWidget {
  const Bloom({super.key, this.size = 88});
  final double size;
  @override
  Widget build(BuildContext context) => Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(size * .34),
          gradient: const LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [Color(0xffe97299), Color(0xffa22757)]),
          boxShadow: const [
            BoxShadow(
                color: Color(0x27ad255d), offset: Offset(0, 10), blurRadius: 24)
          ]),
      child: Icon(Icons.spa_rounded, size: size * .63, color: Colors.white));
}

class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key});
  @override
  Widget build(BuildContext context) => ColoredBox(
      color: paper,
      child: Center(
          child: TweenAnimationBuilder<double>(
              duration: const Duration(milliseconds: 650),
              tween: Tween(begin: 0, end: 1),
              curve: Curves.easeOutCubic,
              builder: (_, v, child) => Opacity(
                  opacity: v,
                  child: Transform.scale(scale: .85 + .15 * v, child: child)),
              child: const Column(mainAxisSize: MainAxisSize.min, children: [
                Bloom(),
                SizedBox(height: 16),
                Text('nadi',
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
              ]))));
}

class Welcome extends StatefulWidget {
  const Welcome(
      {super.key,
      required this.initial,
      required this.onFinish,
      required this.onCancel});
  final Map<String, dynamic> initial;
  final void Function(String, String) onFinish;
  final VoidCallback onCancel;
  @override
  State<Welcome> createState() => _WelcomeState();
}

class _WelcomeState extends State<Welcome> {
  late bool en = widget.initial['language'] == 'en';
  late final bool replay = widget.initial['ready'] == true;
  late final name =
      TextEditingController(text: replay ? widget.initial['name'] : '');
  int step = 0;
  bool tried = false;
  String t(String id, String english) => en ? english : id;
  @override
  void dispose() {
    name.dispose();
    super.dispose();
  }

  void back() {
    if (step > 0) {
      setState(() {
        step--;
        tried = false;
      });
    } else if (replay) {
      widget.onCancel();
    }
  }

  void next() {
    if (step == 7 || (step == 6 && replay)) {
      if (name.text.trim().isNotEmpty)
        widget.onFinish(name.text.trim(), en ? 'en' : 'id');
    } else {
      setState(() {
        step++;
        tried = false;
      });
    }
  }

  Widget language(bool english, String title) => Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Material(
          color: en == english ? blush : Colors.white,
          shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(20),
              side: BorderSide(
                  color: en == english ? rose : const Color(0xffeddae1),
                  width: 1.5)),
          child: ListTile(
              contentPadding:
                  const EdgeInsets.symmetric(horizontal: 18, vertical: 5),
              onTap: () => setState(() => en = english),
              leading: Text(english ? 'EN' : 'ID',
                  style: const TextStyle(
                      fontSize: 16, fontWeight: FontWeight.w900, color: rose)),
              title: Text(title,
                  style: const TextStyle(fontWeight: FontWeight.bold)),
              trailing: Icon(
                  en == english ? Icons.check_circle : Icons.circle_outlined,
                  color: en == english ? rose : muted))));
  @override
  Widget build(BuildContext context) {
    final titles = [
      t('Pilih bahasa', 'Choose your language'),
      t('Beranda', 'Home'),
      t('Agenda', 'Agenda'),
      t('Tambah cepat', 'Quick add'),
      t('Keuangan', 'Money'),
      t('Lainnya', 'More'),
      t('Pengaturan', 'Settings'),
      t('Mau dipanggil siapa?', 'What should we call you?')
    ];
    final copy = [
      t('Selamat datang di Nadi. Kamu bisa mengubah bahasa kapan saja di Pengaturan.',
          'Welcome to Nadi. You can change your language anytime in Settings.'),
      t('Lihat progres tugas dan kebiasaan hari ini. Coba centang tugas contoh di bawah.',
          'Track your tasks and habits for today. Try checking the sample task below.'),
      t('Ketuk jadwal untuk melihat detail. Di Agenda, atur jam mulai dan selesai agar waktu luang terlihat.',
          'Tap a time slot for details. Set start and end times in Agenda to see your free time.'),
      t('Ketuk tombol + di tengah navigasi untuk mencatat sesuatu tanpa mencari menunya.',
          'Tap the + in the middle of the navigation bar to quickly capture something.'),
      t('Buat dompet pertama, lalu catat pemasukan dan pengeluaran. Ketuk saldo untuk melihat pengaruh tabungan.',
          'Create a wallet, then log income and expenses. Tap the balance to see how savings affect it.'),
      t('Buka Lainnya untuk menemukan jurnal, bacaan, target, dan Ramadhan. Coba buka Kebiasaan.',
          'Find your journal, books, goals and Ramadan in More. Try opening Habits.'),
      t('Ketuk ikon roda gigi di Beranda untuk mengatur tema, bahasa, dan pembaruan. Ekspor cadangan sebelum pindah HP.',
          'Tap the gear on Home to change the theme or language and check updates. Export a backup before switching phones.'),
      t('Nama ini muncul di Beranda dan hanya disimpan di perangkatmu.',
          'Your name appears on Home and stays on this device.')
    ];
    final icons = [
      Icons.translate,
      Icons.radio_button_unchecked,
      Icons.calendar_month_outlined,
      Icons.add,
      Icons.account_balance_wallet_outlined,
      Icons.repeat,
      Icons.settings_outlined
    ];
    final examples = [
      '',
      t('Minum air', 'Drink water'),
      t('09.00   Jalan pagi', '09:00   Morning walk'),
      t('Tambah', 'Add'),
      t('Saldo  Rp150.000', 'Balance  Rp150.000'),
      t('Kebiasaan', 'Habits'),
      t('Pengaturan', 'Settings')
    ];
    final results = [
      '',
      t('1 dari 1 selesai · 100%', '1 of 1 done · 100%'),
      t('09.00 – 09.30  ·  30 menit', '09:00 – 09:30  ·  30 minutes'),
      t('Tugas   •   Transaksi   •   Jurnal',
          'Task   •   Transaction   •   Journal'),
      t('Tabungan Rp50.000\nBebas pakai Rp100.000',
          'Saved Rp50.000\nAvailable Rp100.000'),
      t('Minum air  ·  3 hari beruntun', 'Drink water  ·  3 day streak'),
      t('Bahasa   •   Cadangan   •   Cek pembaruan',
          'Language   •   Backup   •   Check updates')
    ];
    final tour = step > 0 && step < 7;
    return PopScope(
        canPop: step == 0 && !replay,
        onPopInvokedWithResult: (didPop, _) {
          if (!didPop) back();
        },
        child: ColoredBox(
            color: paper,
            child: Center(
                child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 510),
                    child: Padding(
                        padding: const EdgeInsets.fromLTRB(22, 12, 22, 18),
                        child: Column(children: [
                          Row(children: [
                            if (step > 0 || replay)
                              IconButton(
                                  onPressed: back,
                                  icon: Icon(step == 0
                                      ? Icons.close
                                      : Icons.arrow_back_rounded)),
                            const Text('nadi',
                                style: TextStyle(
                                    fontSize: 25,
                                    letterSpacing: -1,
                                    fontWeight: FontWeight.w900,
                                    color: rose)),
                            const Spacer(),
                            if (tour)
                              Flexible(
                                  child: FittedBox(
                                      fit: BoxFit.scaleDown,
                                      child: Text(
                                          t('TUR  ', 'TOUR  ') + '$step / 6',
                                          style: const TextStyle(
                                              letterSpacing: 1,
                                              color: rose,
                                              fontWeight: FontWeight.bold))))
                          ]),
                          if (tour)
                            LinearProgressIndicator(
                                value: step / 6,
                                borderRadius: BorderRadius.circular(6),
                                backgroundColor: blush,
                                minHeight: 5),
                          Expanded(
                              child: Center(
                                  child: SingleChildScrollView(
                                      padding: const EdgeInsets.symmetric(
                                          vertical: 18),
                                      child: AnimatedSwitcher(
                                          duration:
                                              const Duration(milliseconds: 220),
                                          child: Column(
                                              key: ValueKey(step),
                                              crossAxisAlignment:
                                                  CrossAxisAlignment.stretch,
                                              children: [
                                                if (!tour &&
                                                    MediaQuery.sizeOf(context)
                                                            .height >
                                                        635)
                                                  const Align(
                                                      alignment:
                                                          Alignment.centerLeft,
                                                      child: Bloom(size: 72)),
                                                if (tour)
                                                  Align(
                                                      alignment:
                                                          Alignment.centerLeft,
                                                      child: CircleAvatar(
                                                          backgroundColor:
                                                              blush,
                                                          radius: 30,
                                                          child: Icon(
                                                              icons[step],
                                                              size: 30,
                                                              color: rose))),
                                                const SizedBox(height: 24),
                                                Text(titles[step],
                                                    style: headline),
                                                const SizedBox(height: 10),
                                                Text(copy[step], style: detail),
                                                const SizedBox(height: 24),
                                                if (step == 0) ...[
                                                  language(false,
                                                      'Bahasa Indonesia'),
                                                  language(true, 'English')
                                                ],
                                                if (tour)
                                                  Container(
                                                      padding:
                                                          const EdgeInsets.all(
                                                              18),
                                                      decoration: BoxDecoration(
                                                          color: Colors.white,
                                                          borderRadius:
                                                              BorderRadius
                                                                  .circular(26),
                                                          border: Border.all(
                                                              color: blush)),
                                                      child: Column(
                                                          crossAxisAlignment:
                                                              CrossAxisAlignment
                                                                  .stretch,
                                                          children: [
                                                            Text(
                                                                t('LATIHAN  /  Ketuk untuk mencoba',
                                                                    'PRACTICE  /  Tap to try'),
                                                                style: const TextStyle(
                                                                    color:
                                                                        muted,
                                                                    fontSize:
                                                                        12,
                                                                    fontWeight:
                                                                        FontWeight
                                                                            .w600)),
                                                            const SizedBox(
                                                                height: 14),
                                                            FilledButton.tonalIcon(
                                                                style: FilledButton.styleFrom(
                                                                    backgroundColor:
                                                                        blush,
                                                                    foregroundColor:
                                                                        rose,
                                                                    minimumSize:
                                                                        const Size.fromHeight(
                                                                            60)),
                                                                onPressed: () =>
                                                                    setState(() => tried =
                                                                        !tried),
                                                                icon: Icon(tried
                                                                    ? Icons
                                                                        .check_circle
                                                                    : icons[
                                                                        step]),
                                                                label: Text(examples[step],
                                                                    style: TextStyle(
                                                                        decoration: step == 1 && tried
                                                                            ? TextDecoration.lineThrough
                                                                            : null,
                                                                        fontWeight: FontWeight.bold))),
                                                            const SizedBox(
                                                                height: 14),
                                                            if (tried)
                                                              Text(
                                                                  results[step],
                                                                  style: const TextStyle(
                                                                      fontWeight:
                                                                          FontWeight
                                                                              .bold),
                                                                  textAlign:
                                                                      TextAlign
                                                                          .center),
                                                            if (!tried)
                                                              Text(
                                                                  t('Contoh ini tidak disimpan.',
                                                                      'This example won’t be saved.'),
                                                                  textAlign:
                                                                      TextAlign
                                                                          .center,
                                                                  style: const TextStyle(
                                                                      color:
                                                                          muted,
                                                                      fontSize:
                                                                          13)),
                                                          ])),
                                                if (step == 7)
                                                  TextField(
                                                      controller: name,
                                                      autofocus: true,
                                                      maxLength: 32,
                                                      textCapitalization:
                                                          TextCapitalization
                                                              .words,
                                                      textInputAction:
                                                          TextInputAction.done,
                                                      onSubmitted: (_) =>
                                                          next(),
                                                      onChanged: (_) =>
                                                          setState(() {}),
                                                      decoration: InputDecoration(
                                                          filled: true,
                                                          fillColor:
                                                              Colors.white,
                                                          labelText: t(
                                                              'Nama pengguna',
                                                              'Username'),
                                                          hintText: t(
                                                              'Nama panggilan',
                                                              'Your name'),
                                                          prefixIcon:
                                                              const Icon(Icons
                                                                  .person_outline),
                                                          border: OutlineInputBorder(
                                                              borderRadius:
                                                                  BorderRadius.circular(18)))),
                                              ]))))),
                          FilledButton.icon(
                              style: FilledButton.styleFrom(
                                  minimumSize: const Size.fromHeight(56),
                                  backgroundColor: rose),
                              onPressed: step == 7 && name.text.trim().isEmpty
                                  ? null
                                  : next,
                              iconAlignment: IconAlignment.end,
                              icon: const Icon(Icons.arrow_forward_rounded),
                              label: Text(
                                  step == 0
                                      ? t('Mulai tur', 'Start tour')
                                      : step == 6
                                          ? t('Selesai tur', 'Finish tour')
                                          : step == 7
                                              ? t('Masuk ke Beranda',
                                                  'Go to Home')
                                              : t('Lanjut', 'Next'),
                                  style: const TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.bold))),
                        ]))))));
  }
}

class HomeScreen extends StatelessWidget {
  const HomeScreen(
      {super.key,
      required this.data,
      required this.open,
      required this.toggle});
  final Map<String, dynamic> data;
  final ValueChanged<String> open, toggle;
  @override
  Widget build(BuildContext context) {
    final en = data['language'] == 'en', dark = data['dark'] == true;
    String t(String id, String english) => en ? english : id;
    final accent = Color(
        int.tryParse('ff${data['accent']}'.replaceFirst('#', ''), radix: 16) ??
            rose.toARGB32());
    final scheme = ColorScheme.fromSeed(
        seedColor: accent,
        brightness: dark ? Brightness.dark : Brightness.light);
    final tasks = data['tasks'] as List,
        done = data['done'] as int,
        total = data['total'] as int;
    final double progress = total == 0 ? 0 : done / total;
    final routes = ['home', 'planner', 'add', 'finance', 'more'];
    final labels = [
      t('Beranda', 'Home'),
      t('Agenda', 'Agenda'),
      t('Tambah', 'Add'),
      t('Keuangan', 'Money'),
      t('Lainnya', 'More')
    ];
    final icons = [
      Icons.home_rounded,
      Icons.calendar_month_outlined,
      Icons.add,
      Icons.account_balance_wallet_outlined,
      Icons.grid_view_rounded
    ];
    final card = dark ? scheme.surfaceContainer : Colors.white;
    final primary = dark
        ? scheme.primary
        : Color.alphaBlend(const Color(0x30000000), accent);
    Widget tile(Widget child) => Material(
        color: card,
        borderRadius: BorderRadius.circular(22),
        clipBehavior: Clip.antiAlias,
        child: child);
    return Theme(
        data: ThemeData(colorScheme: scheme),
        child: Material(
            color: scheme.surface,
            child: Column(children: [
              Expanded(
                  child: ListView(
                      padding: const EdgeInsets.fromLTRB(20, 22, 20, 24),
                      children: [
                    Row(children: [
                      Expanded(
                          child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                            Text(data['date'],
                                style: TextStyle(
                                    color: primary,
                                    fontWeight: FontWeight.w600)),
                            const SizedBox(height: 5),
                            Text('${t('Halo', 'Hello')}, ${data['name']}',
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: headline)
                          ])),
                      IconButton(
                          onPressed: () => open('settings'),
                          tooltip: t('Pengaturan', 'Settings'),
                          icon: const Icon(Icons.settings_outlined))
                    ]),
                    if (data['demo'] == true)
                      TextButton(
                          onPressed: () => open('settings'),
                          child:
                              Text(t('Data contoh aktif', 'Demo data active'))),
                    const SizedBox(height: 20),
                    Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 20, vertical: 24),
                        decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(28),
                            gradient: LinearGradient(
                                colors: [
                                  primary,
                                  Color.lerp(primary, scheme.tertiary, .5)!
                                ],
                                begin: Alignment.topLeft,
                                end: Alignment.bottomRight)),
                        child: Builder(builder: (_) {
                          final text = primary.computeLuminance() > .18
                              ? Colors.black
                              : Colors.white;
                          return Row(children: [
                            SizedBox.square(
                                dimension: 82,
                                child: Stack(
                                    alignment: Alignment.center,
                                    children: [
                                      Positioned.fill(
                                          child: CircularProgressIndicator(
                                              value: progress,
                                              strokeWidth: 7,
                                              strokeCap: StrokeCap.round,
                                              color: text,
                                              backgroundColor:
                                                  text.withValues(alpha: .25))),
                                      Text('${(progress * 100).round()}%',
                                          style: TextStyle(
                                              color: text,
                                              fontSize: 22,
                                              fontWeight: FontWeight.bold))
                                    ])),
                            const SizedBox(width: 22),
                            Expanded(
                                child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                  Text(
                                      t('Progres hari ini', 'Today’s progress'),
                                      style: heading.copyWith(color: text)),
                                  const SizedBox(height: 6),
                                  Text(
                                      total == 0
                                          ? t('Mulai dari satu tugas kecil.',
                                              'Start with one small task.')
                                          : t('$done dari $total tugas dan kebiasaan selesai.',
                                              '$done of $total tasks and habits done.'),
                                      style:
                                          TextStyle(color: text, height: 1.4))
                                ]))
                          ]);
                        })),
                    const SizedBox(height: 22),
                    Row(children: [
                      for (final item in [
                        ('habit', Icons.task_alt, t('Kebiasaan', 'Habits')),
                        ('journal', Icons.edit_note, t('Jurnal', 'Journal')),
                        (
                          'reading',
                          Icons.auto_stories_outlined,
                          t('Bacaan', 'Books')
                        ),
                        ('goals', Icons.flag_outlined, t('Target', 'Goals'))
                      ])
                        Expanded(
                            child: InkWell(
                                onTap: () => open(item.$1),
                                borderRadius: BorderRadius.circular(16),
                                child: Column(children: [
                                  CircleAvatar(
                                      radius: 25,
                                      backgroundColor: scheme.primaryContainer,
                                      child: Icon(item.$2,
                                          color: scheme.onPrimaryContainer)),
                                  const SizedBox(height: 7),
                                  Text(item.$3,
                                      style: const TextStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w600))
                                ])))
                    ]),
                    const SizedBox(height: 18),
                    Row(children: [
                      Expanded(
                          child: Text(t('Agenda hari ini', 'Today’s agenda'),
                              style: heading)),
                      TextButton(
                          onPressed: () => open('planner'),
                          child: Text(t('Lihat semua', 'View all')))
                    ]),
                    tile(Column(children: [
                      if (tasks.isEmpty)
                        ListTile(
                            onTap: () => open('task'),
                            leading:
                                Icon(Icons.add_circle_outline, color: primary),
                            title: Text(
                                t('Buat tugas pertama', 'Add your first task')),
                            subtitle: Text(t('Jadwalkan untuk hari ini',
                                'Schedule it for today'))),
                      for (final task in tasks)
                        CheckboxListTile(
                            controlAffinity: ListTileControlAffinity.leading,
                            value: task['done'],
                            onChanged: (_) => toggle(task['id']),
                            title: Text(task['title'],
                                style: TextStyle(
                                    decoration: task['done']
                                        ? TextDecoration.lineThrough
                                        : null)),
                            secondary: Text(task['time']))
                    ])),
                    const SizedBox(height: 16),
                    tile(ListTile(
                        contentPadding: const EdgeInsets.symmetric(
                            horizontal: 18, vertical: 7),
                        leading: Icon(Icons.account_balance_wallet_outlined,
                            color: primary),
                        title:
                            Text(t('Saldo bebas pakai', 'Available balance')),
                        subtitle: Text(data['balance'], style: heading),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => open('finance'))),
                    if (data['due'] > 0)
                      ListTile(
                          onTap: () => open('reminders'),
                          leading: const Icon(Icons.notifications_outlined),
                          title: Text(t('Segera jatuh tempo', 'Due soon') +
                              ' · ${data['due']}')),
                  ])),
              Material(
                  color: card,
                  child: Row(children: [
                    for (int i = 0; i < 5; i++)
                      Expanded(
                          child: InkWell(
                              onTap: i == 0 ? null : () => open(routes[i]),
                              child: Padding(
                                  padding:
                                      const EdgeInsets.symmetric(vertical: 10),
                                  child: Column(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        if (i == 2)
                                          CircleAvatar(
                                              radius: 24,
                                              backgroundColor: primary,
                                              child: Icon(Icons.add,
                                                  color: scheme.onPrimary,
                                                  size: 28,
                                                  semanticLabel: labels[i]))
                                        else ...[
                                          Icon(icons[i],
                                              color: i == 0
                                                  ? primary
                                                  : scheme.onSurfaceVariant),
                                          const SizedBox(height: 4),
                                          Text(labels[i],
                                              style: TextStyle(
                                                  fontSize: 11,
                                                  color: i == 0
                                                      ? primary
                                                      : scheme.onSurfaceVariant,
                                                  fontWeight: FontWeight.w600))
                                        ]
                                      ]))))
                  ])),
            ])));
  }
}
