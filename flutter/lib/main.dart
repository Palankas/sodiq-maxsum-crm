import 'dart:async';
import 'dart:io';

import 'package:flutter/services.dart';

import 'dart:convert';

import 'mobile.dart';

import 'package:material_ui/material_ui.dart';

import 'clinic.dart';

void main() => runApp(const SM());

class SM extends StatefulWidget {
  final Clinic? clinic;
  final bool? handset;
  const SM({super.key, this.clinic, this.handset});
  @override
  State<SM> createState() => _SMState();
}

class _SMState extends State<SM> {
  late final c = widget.clinic ?? Clinic();
  bool get mobile => widget.handset ?? (Platform.isAndroid || Platform.isIOS);
  final pin = TextEditingController();
  final nav = GlobalKey<NavigatorState>();
  bool protect = false, locked = false, alarms = false, authenticating = false;
  String? tooth;
  Future<void> browser([String section = '']) async {
    final address = section.isEmpty ? c.base.origin : '${c.base.origin}/#$section';
    if (mobile) {
      await device.invokeMethod('web', address);
    } else {
      await Process.start('rundll32.exe', [
        'url.dll,FileProtocolHandler',
        address,
      ]);
    }
  }

  Future<void> biometric() async {
    if (authenticating) return;
    authenticating = true;
    try {
      final ok = await device.invokeMethod<bool>('auth') ?? false;
      if (!ok) throw Problem('Biometrik tekshiruv amalga oshmadi');
      if (locked) {
        await c.refresh();
        locked = false;
      } else {
        protect = true;
      }
    } finally {
      authenticating = false;
    }
  }

  Future<void> syncAlarms(bool enabled) async {
    final times = enabled
        ? remindersFor([
            ...c.rows('bookings'),
          ], DateTime.now())
        : <int>[];
    final ok = await device.invokeMethod<bool>('reminders', times);
    if (ok != true) throw Problem('Bildirishnomalar uchun ruxsat bering');
    alarms = enabled;
  }

  Widget shield() => Material(
    color: const Color(0xffeef6ff),
    child: Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          spacing: 16,
          children: [
            Image.asset('assets/logo.png', width: 82),
            title('Sodiq Maxsum'),
            FilledButton.icon(
              onPressed: () => run(biometric),
              icon: const Icon(Icons.fingerprint),
              label: Text(t('Qulfni ochish', 'Разблокировать', 'Unlock')),
            ),
            if (error.isNotEmpty) Text(error),
            TextButton(
              onPressed: () async {
                if (authenticating) return;
                nav.currentState?.popUntil((r) => r.isFirst);
                try {
                  await c.logout();
                } catch (_) {}
                if (mounted) setState(reset);
              },
              child: Text(t('Chiqish', 'Выйти', 'Sign out')),
            ),
          ],
        ),
      ),
    ),
  );
  Widget media(BuildContext ctx, RowData r) {
    final items = (r['photos'] as List? ?? []).where(
      (v) => v is Map && v['data'] is String,
    );
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: [
        for (final item in items)
          if (item['data'].toString().startsWith('data:image/'))
            Builder(
              builder: (_) {
                try {
                  final bytes = base64Decode(
                    item['data'].toString().split(',').last,
                  );
                  return InkWell(
                    onTap: () => showDialog(
                      context: ctx,
                      builder: (d) => Dialog(
                        child: Stack(
                          children: [
                            InteractiveViewer(
                              maxScale: 6,
                              child: Image.memory(bytes),
                            ),
                            IconButton.filled(
                              onPressed: () => Navigator.pop(d),
                              icon: const Icon(Icons.close),
                            ),
                          ],
                        ),
                      ),
                    ),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: Image.memory(
                        bytes,
                        width: 90,
                        height: 82,
                        fit: BoxFit.cover,
                        cacheWidth: 200,
                      ),
                    ),
                  );
                } catch (_) {
                  return const Icon(Icons.broken_image);
                }
              },
            ),
        if (mobile && items.length < 6)
          IconButton.filledTonal(
            tooltip: 'Dental foto',
            onPressed: () => run(() async {
              final bytes = await device.invokeMethod<Uint8List>('camera');
              if (bytes == null || !ctx.mounted) return;
              if (bytes.length > 1000000) throw Problem('Rasm 1 MB dan katta');
              final yes = await showDialog<bool>(
                context: ctx,
                builder: (d) => AlertDialog(
                  scrollable: true,
                  title: Text("${r['kind']} · ${r['tooth'] ?? ''}"),
                  content: Image.memory(bytes),
                  actions: [
                    TextButton(
                      onPressed: () => Navigator.pop(d, false),
                      child: Text(cancel),
                    ),
                    FilledButton(
                      onPressed: () => Navigator.pop(d, true),
                      child: Text(save),
                    ),
                  ],
                ),
              );
              if (yes != true) return;
              final s = c.copy();
              final rec = s['records'].firstWhere((e) => e['id'] == r['id']);
              (rec['photos'] ??= []).add({
                'name': 'sm-${id()}.jpg',
                'data': 'data:image/jpeg;base64,${base64Encode(bytes)}',
              });
              await c.save(s);
            }),
            icon: const Icon(Icons.add_a_photo_outlined),
          ),
      ],
    );
  }

  final key = GlobalKey<ScaffoldMessengerState>();
  final login = TextEditingController(text: 'admin'),
      password = TextEditingController(),
      confirm = TextEditingController(),
      url = TextEditingController();
  bool remote = false,
      ready = false,
      busy = false,
      inside = false,
      onlyDebt = false,
      first = false;
  String query = '', lang = 'uz', error = '';
  String? selected;
  int page = 0;
  DateTime day = DateTime.now();
  Timer? timer;
  late AppLifecycleListener life;
  final serverUrl = Platform.environment['SM_HTTPS_ORIGIN'];
  String t(String uz, String ru, String en) => lang == 'en'
      ? en
      : lang == 'ru' ? ru : uz;
  String get patients => t('Bemorlar', 'Пациенты', 'Patients');
  String get visits => t('Qabullar', 'Приёмы', 'Appointments');
  String get settings => t('Sozlamalar', 'Настройки', 'Settings');
  String get save => t('Saqlash', 'Сохранить', 'Save');
  String get doctor => t('Shifokor', 'Врач', 'Doctor');
  String get note => t('Izoh', 'Заметка', 'Note');
  String get name => t('F.I.O.', 'Ф.И.О.', 'Full name');
  String get phone => t('Telefon', 'Телефон', 'Phone');
  String get address => t('Manzil', 'Адрес', 'Address');
  String get year => t('Tug‘ilgan yil', 'Год рождения', 'Birth year');
  String get payment => t('To‘lov', 'Оплата', 'Payment');
  String get newPatient => t('Yangi bemor', 'Новый пациент', 'New patient');
  String get addVisit =>
      t('Navbatga yozish', 'Записать на приём', 'Book visit');
  String get history =>
      t('Kasallik tarixi', 'История болезни', 'Medical history');
  String get cancel => t('Bekor qilish', 'Отмена', 'Cancel');
  String get today => iso(DateTime.now());
  String get empty => t('Yozuvlar yo‘q', 'Нет записей', 'No entries');
  String get web =>
      t('SM v43.3.0 to‘liq oynasi', 'Полная версия SM v43.3.0', 'Full SM v43.3.0');
  String get invalid =>
      t('Ma’lumotni tekshiring', 'Проверьте данные', 'Check input');
  Color get brand => switch (c.prefs['theme']) {
    'teal' => const Color(0xff007b76),
    'violet' => const Color(0xff6044ba),
    'contrast' => const Color(0xff071631),
    _ => const Color(0xff065eb5),
  };
  @override
  void initState() {
    super.initState();
    remote = mobile;
    life = AppLifecycleListener(
      onPause: () {
        if (protect && inside && !authenticating && mounted)
          setState(() => locked = true);
      },
      onDetach: () {
        c.close();
      },
    );
    if (!mobile && serverUrl != null) startLocal();
    timer = Timer.periodic(const Duration(seconds: 7), (_) {
      if (inside && !busy && !locked)
        run(() async {
          if ((await c.call('/api/staff/state-version'))['version'] !=
              c.version)
            await c.refresh();
        }, silent: true);
    });
  }

  @override
  void dispose() {
    timer?.cancel();
    life.dispose();
    c.close();
    for (final e in [login, password, confirm, url, pin]) {
      e.dispose();
    }
    super.dispose();
  }

  void reset() {
    if (mobile && alarms) unawaited(syncAlarms(false).catchError((_) {}));
    protect = locked = alarms = false;
    tooth = null;
    c.clear();
    inside = false;
    selected = null;
    query = '';
    onlyDebt = false;
    page = 0;
    password.clear();
    confirm.clear();
  }

  Future<void> run(
    Future<void> Function() action, {
    bool silent = false,
  }) async {
    if (busy) return;
    busy = true;
    if (!silent)
      setState(() {
        error = '';
      });
    try {
      final old = c.version;
      await action();
      if (mobile && inside && alarms && old != c.version)
        await syncAlarms(true);
    } catch (e) {
      if (e is Problem && e.status == 401 && inside) {
        nav.currentState?.popUntil((r) => r.isFirst);
        reset();
      }
      if (e is Problem && e.status == 409) {
        try {
          await c.refresh();
        } catch (_) {}
      }
      error = e is PlatformException
          ? "Telefon ruxsatlarini tekshiring"
          : e is Problem
          ? e.message
          : e is HandshakeException
          ? 'HTTPS sertifikatini tekshiring'
          : t(
              'Ulanish amalga oshmadi. Server va manzilni tekshiring.',
              'Проверьте соединение с сервером',
              'Check server connection',
            );
      if (inside && mounted) {
        key.currentState
          ?..hideCurrentSnackBar()
          ..showSnackBar(SnackBar(content: Text(error)));
      }
    } finally {
      busy = false;
      if (mounted) setState(() {});
    }
  }

  Future<void> startLocal() => run(() async {
    await c.start();
    ready = true;
    first = c.setup;
  });
  void enter() => run(() async {
    if (remote) {
      c.remote(url.text, fingerprint: pin.text);
    } else {
      await c.start();
    }
    if (!remote &&
        c.setup &&
        (!first ||
            password.text != confirm.text ||
            password.text.length < 12)) {
      first = true;
      ready = true;
      throw Problem('Admin parolini ikki marta kiriting (12–128 belgi)');
    }
    await c.login(c.setup ? 'admin' : login.text.trim(), password.text);
    first = false;
    password.clear();
    confirm.clear();
    lang = c.prefs['language'] == 'en' ? 'en' : c.prefs['language'] == 'ru' ? 'ru' : 'uz';
    inside = true;
  });
  @override
  Widget build(BuildContext context) {
    final colors = ColorScheme.fromSeed(
      seedColor: brand,
      primary: brand,
      surface: Colors.white,
    );
    return MaterialApp(
      navigatorKey: nav,
      debugShowCheckedModeBanner: false,
      scaffoldMessengerKey: key,
      title: 'Sodiq Maxsum',
      theme: ThemeData(
        colorScheme: colors,
        useMaterial3: true,
        visualDensity: c.prefs['density'] == 'dense'
            ? const VisualDensity(horizontal: -3, vertical: -4)
            : c.prefs['density'] == 'compact'
            ? VisualDensity.compact
            : VisualDensity.standard,
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: const Color(0xfff4f8fc),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: BorderSide.none,
          ),
        ),
      ),
      builder: (ctx, child) => MediaQuery(
        data: MediaQuery.of(ctx).copyWith(
          textScaler: TextScaler.linear((c.prefs['fontSize'] ?? 16) / 16),
        ),
        child: Stack(
          fit: StackFit.expand,
          children: [
            Offstage(offstage: locked, child: child!),
            if (locked) shield(),
          ],
        ),
      ),
      home: Builder(
        builder: (ctx) => Scaffold(
          body: AnimatedContainer(
            duration: const Duration(milliseconds: 350),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  brand.withAlpha(39),
                  const Color(0xfff7fcff),
                  const Color(0xffdaf2fa),
                ],
              ),
            ),
            child: SafeArea(child: inside ? desk(ctx) : signIn()),
          ),
        ),
      ),
    );
  }

  Widget panel(Widget child) => Container(
    margin: EdgeInsets.only(bottom: c.prefs['density'] == 'dense' ? 5 : 12),
    padding: EdgeInsets.all(c.prefs['density'] == 'dense' ? 9 : 18),
    decoration: BoxDecoration(
      color: Colors.white.withAlpha(232),
      borderRadius: BorderRadius.circular(22),
      border: Border.all(color: Colors.white),
      boxShadow: const [
        BoxShadow(
          color: Color(0x09003465),
          blurRadius: 20,
          offset: Offset(0, 6),
        ),
      ],
    ),
    child: Material(type: MaterialType.transparency, child: child),
  );
  Widget title(String text) => Text(
    text,
    style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: brand),
  );
  Widget button(IconData icon, String text, VoidCallback action) =>
      FilledButton.icon(
        onPressed: busy ? null : action,
        icon: Icon(icon),
        label: Text(text),
      );
  Widget signIn() {
    final setup = first && !remote;
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: LimitedBox(
          maxWidth: 480,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 480),
            child: panel(
              Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 14,
                children: [
                  Center(child: Image.asset('assets/logo.png', width: 82)),
                  Center(child: title('Sodiq Maxsum')),
                  Center(child: Text(serverUrl ?? 'DENTAL CLINIC   /   v43.3.0')),
                  if (serverUrl == null && !mobile)
                    Wrap(
                      alignment: WrapAlignment.center,
                      spacing: 8,
                      children: [
                        for (final mode in [false, true])
                          ChoiceChip(
                            label: Text(
                              mode
                                  ? t('Klinika serveri', 'Сервер', 'Server')
                                  : t('Lokal', 'Локально', 'Local'),
                            ),
                            selected: remote == mode,
                            onSelected: busy
                                ? null
                                : (_) => setState(() {
                                    remote = mode;
                                    password.clear();
                                    confirm.clear();
                                    error = '';
                                  }),
                          ),
                      ],
                    ),
                  if (remote)
                    Tooltip(message: 'Serverning HTTPS manzilini kiriting.', child: TextField(
                      controller: url,
                      decoration: const InputDecoration(
                        labelText: 'HTTPS',
                        hintText: 'https://192.168.1.10:8443',
                      ),
                    )),
                  if (remote)
                    Tooltip(message: 'Sertifikatning SHA-256 kodini kiriting.', child: TextField(
                      controller: pin,
                      decoration: InputDecoration(
                        labelText: t(
                          'Lokal sertifikat SHA-256',
                          'Локальный SHA-256',
                          'Local SHA-256',
                        ),
                        helperText: t(
                          'Klinika sertifikati uchun',
                          'Для сертификата клиники',
                          'For a clinic certificate',
                        ),
                        helperMaxLines: 2,
                      ),
                    )),
                  if (!ready && !remote)
                    button(Icons.storage, 'Lokal bazani ochish', startLocal)
                  else ...[
                    if (setup)
                      const Text(
                        'Admin uchun yangi parol yarating (12–128 belgi)',
                      )
                    else
                      Tooltip(message: 'Loginni kiriting.', child: TextField(
                        controller: login,
                        decoration: const InputDecoration(labelText: 'Login'),
                      )),
                    Tooltip(message: 'Parolni kiriting.', child: TextField(
                      controller: password,
                      obscureText: true,
                      decoration: InputDecoration(
                        labelText: t('Parol', 'Пароль', 'Password'),
                      ),
                      onSubmitted: setup ? null : (_) => enter(),
                    )),
                    if (setup)
                      Tooltip(message: 'Parolni takrorlang.', child: TextField(
                        controller: confirm,
                        obscureText: true,
                        decoration: const InputDecoration(
                          labelText: 'Parolni takrorlang',
                        ),
                        onSubmitted: (_) => enter(),
                      )),
                    button(
                      Icons.arrow_forward,
                      setup ? save : t('Kirish', 'Войти', 'Sign in'),
                      enter,
                    ),
                  ],
                  if (busy) const LinearProgressIndicator(value: 1),
                  if (error.isNotEmpty)
                    Text(error, style: const TextStyle(color: Colors.red)),
                  Wrap(
                    alignment: WrapAlignment.center,
                    children: [
                      for (final l in ['uz', 'ru', 'en'])
                        TextButton(
                          onPressed: () => setState(() => lang = l),
                          child: Text(l.toUpperCase()),
                        ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget desk(BuildContext ctx) {
    if (c.user['role'] == 'technician') {
      return Scaffold(
        appBar: AppBar(title: const Text('Laboratoriya'), actions: [
          IconButton(icon: const Icon(Icons.logout), tooltip: 'Chiqish',
            onPressed: () => run(() async {try {await c.logout();} finally {reset();}})),
        ]),
        body: ListView(padding: const EdgeInsets.all(16),children: [
          button(Icons.science_outlined, 'Laboratoriyani ochish', () => run(() => browser('lab'))),
          const Text('Ishni tayyor deb belgilash uchun laboratoriyani oching.'),
          for (final r in c.rows('records'))
            panel(Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(c.rows('patients').firstWhere((p) => p['id'] == r['patient'], orElse: () => <String,dynamic>{})['name'] ?? ''),
              Text(formula421(r)),
              Text(r['technical'] ?? ''),
              if (r['shade'] != null) Text("Tish rangi · ${r['shade']}"),
              for (final f in r['photos'] ?? const [])
                Image.memory(base64Decode(f['data'].toString().split(',').last),errorBuilder: (_,__,___) => const Text('Rasm ochilmadi')),
            ])),
        ]),
      );
    }
    final tabs = [patients, visits, settings, if (!c.doctor) payment];
    final icons = [
      Icons.people_outline,
      Icons.calendar_month_outlined,
      Icons.tune,
      Icons.payments_outlined,
    ];
    final narrow =
        MediaQuery.sizeOf(ctx).width < 900 || amount(c.prefs['fontSize']) > 21;
    final patient = c
        .rows('patients')
        .where((p) => p['id'] == selected)
        .firstOrNull;
    void go(int i) => setState(() {
      page = i;
      selected = null;
    });
    final small = MediaQuery.sizeOf(ctx).width < 650;
    final body = Row(
      children: [
        if (!small)
          Container(
            width: narrow ? 74 : 220,
            color: Colors.white.withAlpha(184),
            child: ListView(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 24),
              children: [
                Image.asset('assets/logo.png', height: 50),
                if (!narrow) Center(child: title('Sodiq Maxsum')),
                const SizedBox(height: 16),
                if (narrow)
                  IconButton(tooltip: 'Bosh sahifa', icon: const Icon(Icons.dashboard_outlined), onPressed: () => run(() => browser('home')))
                else
                  ListTile(title: const Text('Bosh sahifa'), leading: const Icon(Icons.dashboard_outlined), onTap: () => run(() => browser('home'))),
                for (int i = 0; i < tabs.length; i++)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: narrow
                        ? IconButton(
                            tooltip: tabs[i],
                            onPressed: () => go(i),
                            icon: Icon(
                              icons[i],
                              color: page == i ? brand : Colors.grey,
                            ),
                          )
                        : ListTile(
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(16),
                            ),
                            selected: page == i,
                            selectedTileColor: brand.withAlpha(26),
                            leading: Icon(icons[i]),
                            title: Text(tabs[i]),
                            onTap: () => go(i),
                          ),
                  ),
                const Divider(),
                IconButton(
                  tooltip: web,
                  onPressed: () => run(() async {
                    await browser();
                  }),
                  icon: const Icon(Icons.open_in_browser),
                ),
                IconButton(
                  tooltip: t('Chiqish', 'Выйти', 'Sign out'),
                  onPressed: () => run(() async {
                    try {
                      await c.logout();
                    } finally {
                      reset();
                    }
                  }),
                  icon: const Icon(Icons.logout),
                ),
              ],
            ),
          ),
        Expanded(
          child: Center(
            child: ConstrainedBox(
              constraints: BoxConstraints(
                maxWidth: c.prefs['width'] == 'wide' ? double.infinity : 1180,
              ),
              child: Padding(
                padding: EdgeInsets.all(narrow ? 12 : 26),
                child: Column(
                  children: [
                    Row(
                      children: [
                        if (small && patient == null)
                          Padding(
                            padding: const EdgeInsets.only(right: 8),
                            child: Image.asset('assets/logo.png', width: 32),
                          ),
                        if (patient != null)
                          IconButton(
                            onPressed: () => go(page),
                            icon: const Icon(Icons.arrow_back),
                          ),
                        Expanded(
                          child: Text(
                            '${c.user['username']}   /   ${remote ? c.base.origin : serverUrl ?? "Lokal"}',
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        IconButton(
                          tooltip: t('Yangilash', 'Обновить', 'Refresh'),
                          onPressed: () => run(c.refresh),
                          icon: const Icon(Icons.refresh),
                        ),
                        if (small)
                          IconButton(
                            onPressed: () => run(() async {
                              try {
                                await c.logout();
                              } finally {
                                reset();
                              }
                            }),
                            tooltip: t('Chiqish', 'Выйти', 'Sign out'),
                            icon: const Icon(Icons.logout),
                          ),
                      ],
                    ),
                    if (busy) const LinearProgressIndicator(value: 1),
                    Expanded(
                      child: AnimatedSwitcher(
                        duration: const Duration(milliseconds: 230),
                        child: KeyedSubtree(
                          key: ValueKey('$page-$selected'),
                          child: patient != null
                              ? profile(ctx, patient)
                              : page == 0
                              ? registry(ctx)
                              : page == 1
                              ? calendar(ctx)
                              : page == 3
                              ? receipts(ctx)
                              : preferences(ctx),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ],
    );
    if (!small) return body;
    return PopScope(
      canPop: patient == null && page == 0,
      onPopInvokedWithResult: (popped, _) {
        if (!popped) go(patient == null ? 0 : page);
      },
      child: Column(
        children: [
          Expanded(child: body),
          if (MediaQuery.viewInsetsOf(ctx).bottom == 0)
            NavigationBar(
              height: 68,
              selectedIndex: page,
              onDestinationSelected: go,
              labelBehavior:
                  NavigationDestinationLabelBehavior.onlyShowSelected,
              destinations: [
                for (int i = 0; i < tabs.length; i++)
                  NavigationDestination(icon: Icon(icons[i]), label: tabs[i]),
              ],
            ),
        ],
      ),
    );
  }

  void open(RowData p) => setState(() {
    tooth = null;
    selected = p['id'];
  });
  Widget registry(BuildContext ctx) {
    final dues = <dynamic, int>{};
    for (final r in c.rows('records')) {
      dues.update(r['patient'], (v) => v + debt(r), ifAbsent: () => debt(r));
    }
    final list =
        c
            .rows('patients')
            .where(
              (p) =>
                  (!onlyDebt || (dues[p['id']] ?? 0) > 0) &&
                  (matches41(p, query) || ['phone', 'address', 'year'].any(
                    (k) => '${p[k] ?? ""}'.toLowerCase().contains(
                      query.toLowerCase(),
                    ),
                  )),
            )
            .toList()
          ..sort(
            (a, b) =>
                amount(b['patientNumber'])
                    .compareTo(amount(a['patientNumber'])),
          );
    return ListView.builder(
      itemCount: list.length + 1,
      itemBuilder: (_, i) {
        if (i == 0)
          return panel(
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 14,
              children: [
                Wrap(
                  spacing: 16,
                  runSpacing: 8,
                  children: [
                    title('$patients  ·  ${list.length}'),
                    button(
                      Icons.person_add_alt,
                      newPatient,
                      () => editPatient(ctx),
                    ),
                    if (!c.doctor)
                      FilterChip(
                        selected: onlyDebt,
                        label: Text(t('Qarzi borlar', 'Должники', 'Debtors')),
                        onSelected: (v) => setState(() => onlyDebt = v),
                      ),
                  ],
                ),
                Tooltip(message: 'Ism, familiya, ID, manzil, yil yoki telefonni kiriting.', child: TextFormField(
                  initialValue: query,
                  onChanged: (v) => setState(() => query = v.trim()),
                  decoration: InputDecoration(
                    prefixIcon: const Icon(Icons.search),
                    hintText: 'ID, $name, $phone, $year, $address',
                  ),
                )),
                if (list.isEmpty) Text(empty),
              ],
            ),
          );
        final p = list[i - 1], due = dues[p['id']] ?? 0;
        return panel(
          InkWell(
            onTap: () => open(p),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '#${p['patientNumber']}     ${p['name']}',
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 17,
                        ),
                      ),
                      Text(
                        [
                          p['year'],
                          p['phone'],
                          p['address'],
                        ].where((x) => x != null && x != '').join('    ·    '),
                      ),
                      if (due > 0 && !c.doctor)
                        Text(
                          '${money(due)} UZS',
                          style: const TextStyle(color: Colors.deepOrange),
                        ),
                    ],
                  ),
                ),
                const Icon(Icons.chevron_right),
              ],
            ),
          ),
        );
      },
    );
  }

  Map<String, String> get doctors => {
    for (final d in c.doctors) d['username']: d['name'] ?? d['username'],
  };
  Future<RowData?> form(
    BuildContext ctx,
    String heading,
    Map<String, String> labels, {
    RowData? initial,
    Map<String, Map<String, String>> choices = const {},
    Set<String> requiredKeys = const {},
  }) async {
    final output = <String, dynamic>{
      for (final k in labels.keys) k: '${initial?[k] ?? ""}',
    };
    final key = GlobalKey<FormState>();
    return showDialog<RowData>(
      context: ctx,
      builder: (d) => AlertDialog(
        title: Text(heading),
        scrollable: true,
        content: SizedBox(
          width: 480,
          child: Form(
            key: key,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              spacing: 12,
              children: [
                for (final k in labels.keys)
                  if (k == 'tooth')
                    FormField<String>(
                      initialValue: k == 'date'
                          ? displayDate(output[k])
                          : output[k],
                      validator: (v) => v == null || v.isEmpty ? invalid : null,
                      builder: (f) => Column(
                        children: [
                          Text("${labels[k]} · ${f.value ?? ''}"),
                          Teeth(
                            treated: const {},
                            selected: f.value,
                            onPick: (v) {
                              output[k] = v;
                              f.didChange(v);
                            },
                          ),
                          if (f.hasError)
                            Text(
                              invalid,
                              style: const TextStyle(color: Colors.red),
                            ),
                        ],
                      ),
                    )
                  else if (choices.containsKey(k))
                    DropdownButtonFormField<String>(
                      isExpanded: true,
                      initialValue: choices[k]!.containsKey(output[k])
                          ? output[k]
                          : null,
                      decoration: InputDecoration(labelText: labels[k]),
                      items: choices[k]!.entries
                          .map(
                            (e) => DropdownMenuItem(
                              value: e.key,
                              child: Text(
                                e.value,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                          )
                          .toList(),
                      onChanged: (v) => output[k] = v,
                      validator: (v) => v == null && requiredKeys.contains(k)
                          ? invalid
                          : null,
                    )
                  else
                    Tooltip(message: 'Ma’lumotni kiriting.', child: TextFormField(
                      initialValue: k == 'date'
                          ? displayDate(output[k])
                          : output[k],
                      obscureText: k == 'password' || k == 'token',
                      decoration: InputDecoration(labelText: labels[k]),
                      maxLines:
                          [
                            'note',
                            'complaint',
                            'address',
                            'allergy',
                            'conditions',
                            'medications',
                          ].contains(k)
                          ? 3
                          : 1,
                      onChanged: (v) =>
                          output[k] = k == 'password' ? v : v.trim(),
                      validator: (v) {
                        final x = v!.trim();
                        if (x.isEmpty)
                          return requiredKeys.contains(k) ? invalid : null;
                        if (k == 'year' &&
                            (amount(x) < 1900 ||
                                amount(x) > DateTime.now().year ||
                                !RegExp(r'^\d{4}$').hasMatch(x)))
                          return invalid;
                        if (k == 'phone' &&
                            !RegExp(r'^\+998\d{9}$')
                                .hasMatch(x.replaceAll(RegExp(r'[ ()-]'), '')))
                          return '+998 90 123 45 67';
                        if (k == 'date') {
                          final value = displayDate(x.replaceAll('.', '-'))
                              .replaceAll('.', '-');
                          if (!RegExp(r'^\d{2}\.\d{2}\.\d{4}$').hasMatch(x) ||
                              DateTime.tryParse(value) == null ||
                              iso(DateTime.parse(value)) != value)
                            return 'dd.mm.yyyy';
                          output[k] = value;
                        }
                        if (k == 'time' &&
                            !RegExp(r'^([01]\d|2[0-3]):[0-5]\d$').hasMatch(x))
                          return 'HH:mm';
                        if (k == 'discount' && !RegExp(r'^\d{1,12}$').hasMatch(x)) return invalid;
                        if (k == 'amount' &&
                            (!RegExp(r'^\d{1,12}$').hasMatch(x) ||
                                amount(x) < 1))
                          return invalid;
                        if (k == 'tooth' &&
                            !RegExp(r'^[1-4][1-8]$').hasMatch(x))
                          return '11–18, 21–28, 31–38, 41–48';
                        return null;
                      },
                    )),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(d), child: Text(cancel)),
          FilledButton(
            onPressed: () {
              if (key.currentState!.validate()) Navigator.pop(d, output);
            },
            child: Text(save),
          ),
        ],
      ),
    );
  }

  void editPatient(BuildContext ctx, [RowData? p]) => run(() async {
    final v = await form(
      ctx,
      p == null ? newPatient : name,
      {
        'name': name,
        'year': year,
        'phone': phone,
        'passport': t('Pasport', 'Паспорт', 'Passport'),
        'address': address,
        if (!c.doctor) 'registeredDoctor': doctor,
      },
      initial: p,
      choices: {'registeredDoctor': doctors},
      requiredKeys: {
        'name',
        if (!c.doctor && (remote || serverUrl != null)) 'registeredDoctor',
      },
    );
    if (v == null) return;
    final s = c.copy();
    if (p == null) {
      final n =
          c
              .rows('patients')
              .fold<int>(
                amount(s['lastPatientNumber']),
                (a, b) => amount(b['patientNumber']) > a
                    ? amount(b['patientNumber'])
                    : a,
              ) +
          1;
      s['lastPatientNumber'] = n;
      s['patients'].add({...v, 'id': id(), 'date': today, 'patientNumber': n});
    } else {
      s['patients'].firstWhere((x) => x['id'] == p['id']).addAll(v);
    }
    await c.save(s);
  });
  void book(BuildContext ctx, RowData p) => run(() async {
    final v = await form(
      ctx,
      addVisit,
      {'doctor': doctor, 'date': 'dd.mm.yyyy', 'time': 'HH:mm', 'note': note},
      initial: {'date': iso(day), 'doctor': p['registeredDoctor']},
      choices: {'doctor': doctors},
      requiredKeys: {'date', 'time', 'doctor'},
    );
    if (v == null) return;
    final s = c.copy();
    if (c
        .rows('bookings')
        .any(
          (b) =>
              b['doctor'] == v['doctor'] &&
              b['date'] == v['date'] &&
              b['time'] == v['time'],
        ))
      throw Problem(t('Bu vaqt band', 'Время занято', 'Time occupied'));
    s['bookings'].add({...v, 'patient': p['id'], 'id': id()});
    await c.save(s);
    day = DateTime.parse(v['date']);
    page = 1;
    selected = null;
  });
  Future<void> findPatient41(BuildContext ctx, bool booking) async {
    String filter = '';
    final person = await showDialog<RowData>(
      context: ctx,
      builder: (d) => StatefulBuilder(builder: (ctx, update) {
        final rows = c.rows('patients').where((p) => matches41(p, filter)).toList();
        return AlertDialog(
          title: Text(booking ? addVisit : 'Davolash'),
          content: SizedBox(width: 440, height: 350, child: Column(children: [
            Tooltip(message: 'Bemorning ismi, familiyasi yoki ID raqamini kiriting.',
              child: TextField(autofocus: true,
                decoration: const InputDecoration(labelText: 'Ism, familiya yoki ID'),
                onChanged: (v) => update(() => filter = v))),
            if (rows.isEmpty) Text('Bemor topilmadi'),
            Expanded(child: ListView.builder(itemCount: rows.length,
              itemBuilder: (_, i) => ListTile(
                title: Text("${rows[i]['name']} · ID ${rows[i]['patientNumber']}"),
                onTap: () => Navigator.pop(d, rows[i]))))
          ])),
          actions: [TextButton(onPressed: () => Navigator.pop(d), child: Text(cancel))],
        );
      }),
    );
    if (person == null || !ctx.mounted) return;
    if (booking) { book(ctx, person); return; }
    final kind = await pick40(ctx, person['name'], {for (final k in kinds40) k:k});
    if (kind != null && ctx.mounted) treatment(ctx, person, kind);
  }
  Widget calendar(BuildContext ctx) {
    final all =
        [
            ...c.rows('bookings'),
          ].where((b) => b['date'] == iso(day)).toList()
          ..sort((a, b) => '${a['time']}'.compareTo('${b['time']}'));
    final people = {for (final p in c.rows('patients')) p['id']: p};
    return ListView(
      children: [
        panel(
          Wrap(
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 10,
            children: [
              title(visits),
              if (!c.doctor) button(Icons.event_available, addVisit, () => findPatient41(ctx, true)),
              if (c.admin || c.doctor) button(Icons.search, 'Davolash', () => findPatient41(ctx, false)),
              IconButton(
                onPressed: () =>
                    setState(() => day = day.subtract(const Duration(days: 1))),
                icon: const Icon(Icons.chevron_left),
              ),
              TextButton(
                onPressed: () async {
                  final date = await showDatePicker(
                    context: ctx,
                    initialDate: day,
                    firstDate: DateTime(1),
                    lastDate: DateTime(9999, 12, 31),
                  );
                  if (date != null && mounted) setState(() => day = date);
                },
                child: Text(displayDate(iso(day))),
              ),
              IconButton(
                onPressed: () =>
                    setState(() => day = day.add(const Duration(days: 1))),
                icon: const Icon(Icons.chevron_right),
              ),
              TextButton(
                onPressed: () => setState(() => day = DateTime.now()),
                child: Text(t('Bugun', 'Сегодня', 'Today')),
              ),
            ],
          ),
        ),
        if (all.isEmpty) panel(Text(empty)),
        for (final b in all)
          panel(
            ListTile(
              onTap: people[b['patient']] == null
                  ? null
                  : () => open(people[b['patient']]!),
              title: Text(
                "${b['time']}    ${people[b['patient']]?['name'] ?? '—'}",
              ),
              subtitle: Text(
                "${doctors[b['doctor']] ?? b['doctor'] ?? ''}    ${b['note'] ?? ''}   ${b['status'] ?? ''}",
              ),
            ),
          ),
      ],
    );
  }

  Widget receipts(BuildContext ctx) {
    final people = {for (final p in c.rows('patients')) p['id']: p};
    final list = <RowData>[];
    for (final r in c.rows('records')) {
      for (final item in [
        if (amount(r['paid']) > 0)
          {'date': r['paymentDate'], 'amount': r['paid']},
        ...?r['payments'] as List?,
      ]) {
        if (item['date'] == iso(day))
          list.add({
            'patient': r['patient'],
            'kind': r['kind'],
            'amount': amount(item['amount']),
            'discount': amount(item['discount']),
            'visit': r,
          });
      }
    }
    final sum = list.fold<int>(0, (s, x) => s + amount(x['amount']));
    return ListView(
      children: [
        panel(
          Wrap(
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 12,
            children: [
              title('$payment · ${money(sum)} UZS'),
              IconButton(
                onPressed: () =>
                    setState(() => day = day.subtract(const Duration(days: 1))),
                icon: const Icon(Icons.chevron_left),
              ),
              TextButton(
                onPressed: () async {
                  final v = await showDatePicker(
                    context: ctx,
                    initialDate: day,
                    firstDate: DateTime(1),
                    lastDate: DateTime(9999, 12, 31),
                  );
                  if (v != null && mounted) setState(() => day = v);
                },
                child: Text(displayDate(iso(day))),
              ),
              IconButton(
                onPressed: () =>
                    setState(() => day = day.add(const Duration(days: 1))),
                icon: const Icon(Icons.chevron_right),
              ),
            ],
          ),
        ),
        if (list.isEmpty && !c.rows('records').any((r) => debt(r)>0 && r['date']==iso(day))) panel(Text(empty)),
        for (final r in c.rows('records'))
          if (debt(r) > 0 && r['date'] == iso(day) && !list.any((x) => x['visit']['id'] == r['id']))
            panel(ListTile(dense: true, minVerticalPadding: 2,
              title: Text(people[r['patient']]?['name'] ?? '—'),
              subtitle: Text("${r['kind']} · Qarz ${money(debt(r))} UZS"),
              trailing: IconButton(tooltip: 'To‘lov qo‘shish', icon: const Icon(Icons.add, size: 20),
                onPressed: () => receipt(ctx, r)),
            )),
        for (final x in list)
          panel(
            ListTile(dense: true, minVerticalPadding: 2,
              title: Text(people[x['patient']]?['name'] ?? '—'),
              subtitle: Text("${x['kind']} · ${money(x['amount'])} UZS · Chegirma ${money(x['discount'])} UZS"),
              trailing: IconButton(
                tooltip: 'To‘lov qo‘shish',
                icon: const Icon(Icons.add, size: 20),
                onPressed: debt(x['visit']) == 0 ? null : () => receipt(ctx, x['visit']),
              ),
              onTap: people[x['patient']] == null
                  ? null
                  : () => open(people[x['patient']]!),
            ),
          ),
      ],
    );
  }

  static const bridge40 = MethodChannel('sm/card');
  static const kinds40 = [
    'Terapiya',
    'Xirurgiya',
    'Ortopediya',
    'Implantatsiya',
  ];
  String get plans40 => t('Davo rejalari', 'Планы лечения', 'Treatment plans');
  String get chart40 => t('Bemor kartasi', 'Карта пациента', 'Patient chart');
  Future<List<RowData>> items40() async {
    final result = await c.call('/api/staff/catalog');
    if (result['version'] != null && result['version'] != c.version)
      await c.refresh();
    return (result['items'] as List? ?? []).cast<RowData>();
  }

  Future<String?> pick40(
    BuildContext ctx,
    String heading,
    Map<String, String> labels,
  ) => showDialog<String>(
    context: ctx,
    builder: (d) => SimpleDialog(
      title: Text(heading),
      children: [
        for (final entry in labels.entries)
          SimpleDialogOption(
            onPressed: () => Navigator.pop(d, entry.key),
            child: Text(entry.value),
          ),
        SimpleDialogOption(
          onPressed: () => Navigator.pop(d),
          child: Text(cancel),
        ),
      ],
    ),
  );
  void catalog40(BuildContext ctx) => run(() async {
    final items = await items40();
    if (!ctx.mounted) return;
    items.sort((a,b) => a['name'].toString().compareTo(b['name'].toString()));
    final k = await showDialog<String>(context: ctx, builder: (d) => SimpleDialog(
      title: Text(plans40), children: [
        SimpleDialogOption(onPressed: () => Navigator.pop(d, 'new'), child: Text('+ Yangi davo rejasi')),
        for (final group in kinds40) ...[
          Padding(padding: const EdgeInsets.all(12), child: title(group)),
          for (final x in items.where((item) => item['kind'] == group))
            SimpleDialogOption(onPressed: () => Navigator.pop(d, x['id']),
              child: Text("${x['active'] ? '' : '○ '}${x['name']} · ${money(amount(x['price']))} UZS")),
        ],
      ],
    ));
    if (k == null || !ctx.mounted) return;
    final old = items.where((e) => e['id'] == k).firstOrNull;
    final data = await form(
      ctx,
      plans40,
      {
        if (old == null) 'kind': 'Bo‘lim',
        'name': 'Reja nomi',
        'price': 'Narx (so‘m)',
        'enabled': 'Holat',
      },
      initial: {...?old, 'enabled': old?['active'] == false ? 'off' : 'on'},
      choices: {
        'kind': {for (final name in kinds40) name: name},
        'enabled': {'on': 'Faol', 'off': 'Nofaol'},
      },
      requiredKeys: {'kind', 'name', 'price', 'enabled'},
    );
    if (data == null) return;
    if (!RegExp(r'^\d{1,12}$').hasMatch(data['price'])) throw Problem(invalid);
    await c.call(
      '/api/staff/catalog',
      method: 'POST',
      body: {
        'version': c.version,
        'id': old?['id'],
        'kind': old?['kind'] ?? data['kind'],
        'name': data['name'],
        'price': int.parse(data['price']),
        'active': data['enabled'] == 'on',
      },
    );
    await c.refresh();
    key.currentState?.showSnackBar(
      const SnackBar(content: Text('Davo rejasi saqlandi')),
    );
  });
  Future<void> view40(
    BuildContext context,
    String heading,
    List<Widget> rows,
  ) => showDialog<void>(
    context: context,
    builder: (d) => AlertDialog(
      scrollable: true,
      title: Text(heading),
      content: SizedBox(
        width: 480,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 10,
          children: rows.isEmpty ? [Text(empty)] : rows,
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(d),
          child: const Text('Yopish'),
        ),
      ],
    ),
  );
  void details40(BuildContext ctx, RowData p, [String? selected]) => run(() async {
    final path = '/api/staff/card?patient=${Uri.encodeQueryComponent(p['id'])}';
    final clinical = c.admin || c.doctor;
    final digits = '${p['phone'] ?? ''}'.replaceAll(RegExp(r'\D'), '');
    final num = digits.length == 9 ? '998$digits' : digits;
    final options = {
      'next': 'Keyingi qabul',
      if (clinical) ...{
        'medical': 'Anamnez',
        'gallery': 'Fotogalereya',
        'xray': 'Rentgen arxivi',
        'docs': 'Hujjatlar',
        'log': 'O‘zgarishlar tarixi',
      },
      if (!c.doctor) 'money': 'Moliyaviy hisobot',
      if (num.length >= 7) ...{'dial': 'Qo‘ng‘iroq', 'tg': 'Telegram'},
    };
    final response = await c.call(path);
    if (response['version'] != c.version) {
      await c.refresh();
      throw Problem('Ma’lumot yangilandi. Kartani qayta oching.');
    }
    final r = response['card'] as RowData;
    Future<void> write(String op, RowData body) async {
      await c.call(
        '/api/staff/card',
        method: 'POST',
        body: {
          'patient': p['id'],
          'version': response['version'],
          'op': op,
          ...body,
        },
      );
      await c.refresh();
      key.currentState?.showSnackBar(const SnackBar(content: Text('Saqlandi')));
    }

    if (!ctx.mounted) return;
    final op = selected ?? await pick40(ctx, "${p['name']}", options);
    if (op == null || !ctx.mounted) return;
    final heading = options[op]!;
    switch (op) {
      case 'dial':
      case 'tg':
        final link = op == 'dial' ? 'tel:+$num' : 'https://t.me/+$num';
        if (mobile) {
          if (op == 'dial') {
            await bridge40.invokeMethod('dial', num);
          } else {
            await device.invokeMethod('web', link);
          }
        } else {
          await Process.start('rundll32.exe', [
            'url.dll,FileProtocolHandler',
            link,
          ]);
        }
        return;
      case 'medical':
        final v = await form(ctx, heading, {
          'allergy': 'Allergiyalar',
          'conditions': 'Surunkali kasalliklar',
          'medications': 'Dorilar',
        }, initial: r);
        if (v != null) await write(op, v);
        return;
      case 'next':
        final bookings =
            c
                .rows('bookings')
                .where(
                  (b) =>
                      b['patient'] == p['id'] &&
                      b['date'].toString().compareTo(today) >= 0,
                )
                .toList()
              ..sort(
                (a, b) => "${a['date']}${a['time']}".compareTo(
                  "${b['date']}${b['time']}",
                ),
              );
        await view40(ctx, heading, [
          for (final b in bookings)
            Text("${displayDate(b['date'])}   ${b['time']} · ${b['doctor']}"),
        ]);
        return;
      case 'log':
        await view40(ctx, heading, [
          for (final x in r['log'])
            Text(
              "${displayDate(iso(DateTime.parse(x['at']).toLocal()))} ${DateTime.parse(x['at']).toLocal().toString().substring(11, 16)} · ${x['by']} · ${x['action']}",
            ),
        ]);
        return;
      case 'money':
        final records = c.rows('records').where((v) => v['patient'] == p['id']);
        final sum = records.fold<int>(0, (a, b) => a + amount(b['cost'])),
            received = records.fold<int>(0, (a, b) => a + paid(b)),
            due = records.fold<int>(0, (a, b) => a + debt(b));
        await view40(ctx, heading, [
          title('${money(sum)} UZS'),
          Text('To‘langan · ${money(received)} UZS'),
          Text('Qarz · ${money(due)} UZS'),
          for (final row in records)
            Text(
              "${displayDate(row['date'])} · ${row['kind']} · ${money(paid(row))} UZS",
            ),
        ]);
        return;
      default:
        final types = op == 'gallery'
            ? ['Oldin', 'Keyin']
            : op == 'xray'
            ? ['Rentgen']
            : ['Shartnoma', 'Rozilik', 'Hujjat'];
        final files =
            (r['files'] as List)
                .where((f) => types.contains(f['type']))
                .toList()
              ..sort((a, b) => b['date'].compareTo(a['date']));
        final result = await pick40(ctx, heading, {
          if (mobile) 'new': '+ Fayl tanlash',
          if (mobile && op != 'docs') 'camera': '+ Kamera',
          if (!mobile) 'web': web,
          if (op == 'xray') 'filter': 'Sana yoki tish bo‘yicha izlash',
          for (final f in files)
            f['id']: "${f['type']} · ${displayDate(f['date'])} · ${f['tooth']}",
        });
        if (result == null || !ctx.mounted) return;
        if (result == 'web') {
          await browser();
          return;
        }
        if (result == 'new' || result == 'camera') {
          final v = await form(
            ctx,
            heading,
            {
              'type': 'Tur',
              'date': 'dd.mm.yyyy',
              'number40': 'Tish (ixtiyoriy)',
            },
            initial: {'type': types.first, 'date': today, 'number40': tooth},
            choices: {
              'type': {for (final x in types) x: x},
            },
            requiredKeys: {'type', 'date'},
          );
          if (v == null) return;
          final bytes = result == 'camera'
              ? await device.invokeMethod<Uint8List>('camera')
              : await bridge40.invokeMethod<Uint8List>('pick');
          if (bytes == null) return;
          if (bytes.length > 5242880) throw Problem('Fayl 5 MB dan oshmasin');
          final b = base64Encode(bytes);
          final mime = b.startsWith('/9j/')
              ? 'image/jpeg'
              : b.startsWith('iVBORw0KGgo')
              ? 'image/png'
              : b.startsWith('JVBERi0') && op != 'gallery'
              ? 'application/pdf'
              : '';
          if (mime.isEmpty) throw Problem('JPEG, PNG yoki PDF tanlang');
          await write('file', {
            ...v,
            'tooth': v['number40'],
            'data': 'data:$mime;base64,$b',
          });
          return;
        }
        String? id = result;
        if (result == 'filter') {
          final search = await form(ctx, heading, {
            'q': 'Tish yoki dd.mm.yyyy',
          });
          if (search == null || !ctx.mounted) return;
          id = await pick40(ctx, heading, {
            for (final f in files)
              if ("${f['tooth']} ${displayDate(f['date'])}".contains(
                search['q'],
              ))
                f['id']: "${f['tooth']} · ${displayDate(f['date'])}",
          });
        }
        if (id == null) return;
        final f = files.firstWhere((x) => x['id'] == id);
        final payload = await c.call('$path&file=$id');
        final bytes = base64Decode(payload['data'].split(',').last);
        if (!ctx.mounted) return;
        if (f['mime'] == 'application/pdf') {
          if (mobile) {
            await bridge40.invokeMethod('export', {
              'mime': f['mime'],
              'bytes': bytes,
            });
          } else {
            await browser();
          }
        } else {
          await view40(ctx, heading, [
            InteractiveViewer(maxScale: 6, child: Image.memory(bytes)),
          ]);
        }
    }
  });
  static final arches421 = [
    '18 17 16 15 14 13 12 11 21 22 23 24 25 26 27 28'.split(' '),
    '48 47 46 45 44 43 42 41 31 32 33 34 35 36 37 38'.split(' '),
  ];
  List<String> span421(String first, String last) {
    if (last.isEmpty) return [first];
    for (final arch in arches421) {
      final i = arch.indexOf(first), j = arch.indexOf(last);
      if (i < 0 || j < 0 || i == j) continue;
      return i < j ? arch.sublist(i, j + 1) : arch.sublist(j, i + 1).reversed.toList();
    }
    throw Problem('Bitta jag‘dagi ikki xil tishni tanlang.');
  }
  String group421(RowData r, String t) {
    for (final g in r['bridges'] ?? const []) {
      if (g.contains(t)) return g.join('-');
    }
    return t;
  }
  String formula421(RowData r) => "${r['tooth'] ?? ''}".split(' ')
      .map((t) => group421(r, t)).toSet().join(' · ');
  void treatment(BuildContext ctx, RowData p, String kind) => run(() async {
    final items = await items40();
    if (!ctx.mounted) return;
    final ortho = kind == 'Ortopediya', implant = kind == 'Implantatsiya';
    final prices = <String, int>{
      for (final x in items)
        if (x['kind'] == kind && x['active']) x['name']: amount(x['price']),
    };
    final plans = prices.keys;
    final v = await form(
      ctx,
      kind,
      {
        'date': 'dd.mm.yyyy',
        if (c.admin) 'doctor': doctor,
        'tooth': t('Tish', 'Зуб', 'Tooth'),
        if (ortho) 'bridgeEnd': 'Mostning oxirgi tishi',
        'complaint': t('Shikoyat', 'Жалоба', 'Complaint'),
        if (implant)
          'brand': t('Implant brendi', 'Марка импланта', 'Implant brand'),
        'plan': implant
            ? t('Implant o‘lchami', 'Размер импланта', 'Implant size')
            : ortho
            ? t('Konstruksiya', 'Конструкция', 'Restoration')
            : t('Muolaja', 'Процедура', 'Procedure'),
        'note': note,
      },
      choices: {
        'doctor': doctors,
        if (ortho) 'bridgeEnd': {
          '': 'Alohida tish',
          for (final t in arches421.expand((row) => row)) t: t,
        },
        (implant ? 'brand' : 'plan'): {
          for (final x in plans) x: '$x · ${money(prices[x]!)} UZS',
        },
      },
      initial: {'date': today, 'doctor': p['registeredDoctor'], 'tooth': tooth},
      requiredKeys: {
        'date',
        'tooth',
        'plan',
        if (implant) 'brand',
        if (c.admin) 'doctor',
      },
    );
    if (v == null) return;
    final span = ortho ? span421(v['tooth'], v.remove('bridgeEnd') ?? '') : <String>[];
    final s = c.copy();
    s['records'].insert(0, {
      ...v,
      if (ortho) ...{
        'impression': v['date'],
        'cost': prices[v['plan']]! * span.length,
        'tooth': span.join(' '),
        if (span.length > 1) 'bridges': [span],
        'constructions': {for (final t in span) t: v['plan']},
      } else if (implant) ...{
        'cost': prices[v['brand']],
        'implantSizes': {v['tooth']: v['plan']},
      } else
        'toothDetails': {
          v['tooth']: {'complaint': v['complaint'], 'plan': v['plan']},
        },
      'kind': kind,
      'id': id(),
      'patient': p['id'],
      'paid': 0,
      'payments': [],
    });
    await c.save(s);
  });
  void receipt(BuildContext ctx, RowData r) => run(() async {
    final v = await form(
      ctx,
      "To‘lov qo‘shish · ${r['kind']} · ${displayDate(r['date'])} · Qarz ${money(debt(r))} UZS",
      {'amount': 'Summa (so‘m)', 'discount': 'Chegirma (so‘m)', 'date': 'dd.mm.yyyy'},
      initial: {'date': today, 'amount': debt(r)},
      requiredKeys: {'date', 'amount'},
    );
    if (v == null) return;
    if (amount(v['amount']) + amount(v['discount']) > debt(r))
      throw Problem(
        t(
          'Summa qarzdan katta',
          'Сумма превышает долг',
          'Amount exceeds balance',
        ),
      );
    final s = c.copy();
    final rec = s['records'].firstWhere((x) => x['id'] == r['id']);
    (rec['payments'] ??= []).add({...v, 'amount': amount(v['amount']), 'discount': amount(v['discount'])});
    await c.save(s);
  });
  void revise(BuildContext ctx, RowData r) => run(() async {
    final v = await form(
      ctx,
      history,
      {
        'date': 'dd.mm.yyyy',
        if (r['toothDetails'] is Map)
          for (final x in (r['toothDetails'] as Map).keys)
            'complaint$x': "${t('Shikoyat', 'Жалоба', 'Complaint')} · $x"
        else
          'complaint': t('Shikoyat', 'Жалоба', 'Complaint'),
        'note': note,
      },
      initial: {
        ...r,
        if (r['toothDetails'] is Map)
          for (final x in (r['toothDetails'] as Map).keys)
            'complaint$x': r['toothDetails'][x]['complaint'],
      },
      requiredKeys: {'date'},
    );
    if (v == null) return;
    if (r['toothDetails'] is Map) {
      final details = <String, dynamic>{};
      for (final e in (r['toothDetails'] as Map).entries) {
        details[e.key] = {
          ...e.value,
          'complaint': v.remove('complaint${e.key}'),
        };
      }
      v['toothDetails'] = details;
      if (details.length == 1)
        v['complaint'] = details.values.first['complaint'];
    }
    await c.revise(r, v);
  });
  void remove(BuildContext ctx, RowData r) => run(() async {
    final sure = await showDialog<bool>(
      context: ctx,
      builder: (d) => AlertDialog(
        title: Text(
          t(
            'Yozuv va to‘lovlari o‘chirilsinmi?',
            'Удалить запись с платежами?',
            'Delete record and payments?',
          ),
        ),
        content: Text(
          "${r['kind']} · ${displayDate(r['date'])} · ${formula421(r)}",
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(d, false),
            child: Text(t('Yo‘q', 'Нет', 'No')),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Colors.red.shade800),
            onPressed: () => Navigator.pop(d, true),
            child: Text(t('Ha', 'Да', 'Yes')),
          ),
        ],
      ),
    );
    if (sure == true) await c.revise(r, null);
  });
  Widget profile(BuildContext ctx, RowData p) {
    final records = c
        .rows('records')
        .where((r) => r['patient'] == p['id'])
        .toList();
    return ListView(
      children: [
        panel(
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 10,
            children: [
              Text("#${p['patientNumber']}   ${p['name']}", style: TextStyle(color: brand, fontWeight: FontWeight.bold)),
              SelectableText(
                [
                  p['year'],
                  p['phone'],
                  p['address'],
                  p['passport'],
                  doctors[p['registeredDoctor']],
                ].where((x) => x != null && x != '').join('  •  '),
              ),
              Wrap(
                spacing: 10,
                runSpacing: 8,
                children: [
                  button(
                    Icons.folder_shared_outlined,
                    chart40,
                    () => details40(ctx, p),
                  ),
                  button(Icons.person_outline, 'Umumiy', () => view40(ctx,'Umumiy',[
                    for (final key in ['name','year','phone','address','passport'])
                      if ((p[key] ?? '').toString().isNotEmpty) Text(p[key].toString()),
                  ])),
                  if ("${p['phone'] ?? ''}".replaceAll(RegExp(r'\D'), '').length >= 7) ...[
                    button(Icons.phone_outlined, 'Qo‘ng‘iroq', () => details40(ctx,p,'dial')),
                    button(Icons.send_outlined, 'Telegram', () => details40(ctx,p,'tg')),
                  ],
                  if (c.admin || c.doctor) ...[
                    button(Icons.assignment_outlined, 'Anamnez', () => details40(ctx,p,'medical')),
                    button(Icons.history, 'Tish tarixi', () => view40(ctx,'Tish tarixi',[
                      for (final r in records)
                        if (tooth == null || "${r['tooth']}".split(' ').contains(tooth))
                          Text("${displayDate(r['date'])} · ${formula421(r)} · ${r['kind']} · ${r['plan'] ?? r['constructions']?.values.toSet().join(', ') ?? r['toothDetails']?.values.map((v)=>v['plan']).join(', ') ?? ''}"),
                    ])),
                    button(Icons.photo_library_outlined, 'Fotogalereya', () => details40(ctx,p,'gallery')),
                    button(Icons.image_outlined, 'Rentgen', () => details40(ctx,p,'xray')),
                    button(Icons.folder_outlined, 'Hujjatlar', () => details40(ctx,p,'docs')),
                    button(Icons.restore, 'O‘zgarishlar', () => details40(ctx,p,'log')),
                  ],
                  if (!c.doctor) button(Icons.payments_outlined, 'Moliya', () => details40(ctx,p,'money')),
                  if (c.admin)
                    IconButton(
                      onPressed: () => editPatient(ctx, p),
                      icon: const Icon(Icons.edit_outlined),
                    ),
                  if (!c.doctor)
                    button(Icons.event_available, addVisit, () => book(ctx, p)),
                  if (c.admin || c.doctor)
                    for (final kind in [
                      'Terapiya',
                      'Xirurgiya',
                      'Ortopediya',
                      'Implantatsiya',
                    ])
                      button(Icons.add, kind, () => treatment(ctx, p, kind)),
                ],
              ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(vertical: 12),
          child: title(history),
        ),
        if (c.admin || c.doctor)
          panel(
            Column(
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        t('Tish formulasi', 'Зубная формула', 'Dental chart'),
                      ),
                    ),
                    if (tooth != null)
                      TextButton(
                        onPressed: () => setState(() => tooth = null),
                        child: Text('$tooth ×'),
                      ),
                  ],
                ),
                Teeth(
                  selected: tooth,
                  treated: records
                      .expand((r) => "${r['tooth'] ?? ''}".split(' '))
                      .toSet(),
                  onPick: (v) => setState(() => tooth = v == tooth ? null : v),
                ),
              ],
            ),
          ),
        if (!records.any(
          (r) => tooth == null || "${r['tooth']}".split(' ').contains(tooth),
        ))
          panel(Text(empty)),
        for (final r in records)
          if (tooth == null || "${r['tooth']}".split(' ').contains(tooth))
            panel(
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 8,
                children: [
                  Text(
                    "${displayDate(r['date'])}    ${r['kind']}    ${formula421(r)}    ${r['doctor'] ?? ''}",
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                  if (c.admin || c.doctor) ...[
                    if (r['toothDetails'] is Map)
                      for (final e in (r['toothDetails'] as Map).entries)
                        Text(
                          "${e.key}   ${e.value['complaint']}   ·   ${e.value['plan']}",
                        )
                    else
                      Text(
                        "${r['complaint'] ?? ''}   ${r['plan'] ?? r['work'] ?? ''}",
                      ),
                    if (r['brand'] != null) Text(r['brand']),
                    for (final field in ['constructions', 'implantSizes'])
                      if (r[field] is Map)
                        for (final e in (r[field] as Map).entries)
                          if (group421(r,e.key).split('-').first == e.key)
                            Text("${group421(r,e.key)} · ${e.value}"),
                    Text(r['note'] ?? ''),
                    media(ctx, r),
                  ],
                  if (!c.doctor)
                    Text(
                      "$payment   ${money(paid(r))} / ${money(amount(r['cost']))} UZS · Chegirma ${money(discount41(r))} UZS   ·   ${t('Qarz', 'Долг', 'Debt')}   ${money(debt(r))} UZS",
                    )
                  else
                    Text("${r['paymentStatus'] ?? ''}"),
                  Wrap(
                    spacing: 8,
                    children: [
                      if (c.admin || (c.doctor && r['doctor'] == (c.user['staff_key'] ?? c.user['username'])))
                        IconButton(
                          tooltip: 'Tavsiya va retsept',
                          icon: const Icon(Icons.medical_services_outlined),
                          onPressed: () => run(() => browser("rx/${Uri.encodeComponent(r['id'])}")),
                        ),
                      if ((c.admin || c.doctor) && r['kind'] == 'Ortopediya')
                        IconButton(
                          tooltip: 'Ortopediya ish kartasi',
                          icon: const Icon(Icons.assignment_outlined),
                          onPressed: () => view40(ctx,'Ortopediya ish kartasi',[
                            Text(formula421(r)),
                            for (final e in (r['constructions'] ?? {}).entries)
                              if (group421(r,e.key).split('-').first == e.key)
                                Text("${group421(r,e.key)} · ${e.value}"),
                            for (final k in ['work','shade','lab','technical'])
                              if ((r[k] ?? '').toString().isNotEmpty) Text(r[k].toString()),
                            if (r['impression'] != null) Text("Qolip · ${displayDate(r['impression'])}"),
                          ]),
                        ),
                      if (!c.doctor)
                        IconButton(
                          tooltip: 'To‘lov qo‘shish',
                          icon: const Icon(Icons.add_card_outlined),
                          onPressed: debt(r)>0 ? () => receipt(ctx,r) : null,
                        ),
                      if (c.admin || c.doctor)
                        IconButton(
                          tooltip: 'Tahrirlash',
                          onPressed: () => revise(ctx, r),
                          icon: const Icon(Icons.edit_outlined),
                        ),
                      if (c.admin)
                        IconButton(
                          tooltip: 'Davolash yozuvini o‘chirish',
                          onPressed: () => remove(ctx, r),
                          icon: const Icon(
                            Icons.delete_outline,
                            color: Colors.red,
                          ),
                        ),
                    ],
                  ),
                ],
              ),
            ),
      ],
    );
  }

  void change(String k, dynamic v) => setState(() => c.prefs[k] = v);
  String get staff => t('Xodimlar', 'Сотрудники', 'Staff');
  void accounts(BuildContext ctx) => run(() async {
    final users = (await c.call('/api/staff/accounts'))['users'] as List;
    if (!ctx.mounted) return;
    final roles = {
      'admin': 'Admin',
      'doctor': doctor,
      'technician': 'Texnik',
      'registrar': t('Registrator', 'Регистратор', 'Registrar'),
    };
    final old = await showDialog<RowData>(
      context: ctx,
      builder: (d) => SimpleDialog(
        title: Text(staff),
        children: [
          SimpleDialogOption(
            onPressed: () => Navigator.pop(d, <String, dynamic>{}),
            child: Text(
              t('+ Xodim qo‘shish', '+ Добавить сотрудника', '+ Add staff'),
            ),
          ),
          for (final u in users)
            SimpleDialogOption(
              onPressed: () => Navigator.pop(d, u),
              child: Text("${u['username']}   ·   ${roles[u['role']]}"),
            ),
        ],
      ),
    );
    if (old == null || !ctx.mounted) return;
    final v = await form(
      ctx,
      staff,
      {
        'username': 'Login',
        'role': t('Lavozim', 'Роль', 'Role'),
        'password': t(
          'Yangi parol (12–128)',
          'Новый пароль (12–128)',
          'New password (12–128)',
        ),
      },
      initial: old,
      choices: {'role': roles},
      requiredKeys: {'username', 'role', if (old.isEmpty) 'password'},
    );
    if (v == null) return;
    final result = await c.call(
      '/api/staff/accounts',
      method: 'POST',
      body: {...v, if (old.isNotEmpty) 'originalUsername': old['username']},
    );
    if (result['relogin'] == true) {
      reset();
    } else {
      await c.refresh();
    }
  });
  void bot(BuildContext ctx, String kind) => run(() async {
    const path = '/api/staff/settings/bots';
    final data = (await c.call(path))['bots'][kind];
    if (!ctx.mounted) return;
    final v = await form(ctx, '@${data['username']}', {
      'token': t(
        'Yangi token (ixtiyoriy)',
        'Новый токен (необязательно)',
        'New token (optional)',
      ),
      'chat': 'Chat ID',
      if (kind == 'lab')
        'extraChat': 'Texnik 2 Chat ID'
      else
        'miniApp': 'Mini App HTTPS',
    }, initial: data);
    if (v != null) await c.call(path, method: 'PUT', body: {...v, 'bot': kind});
  });
  Widget preferences(BuildContext ctx) => ListView(
    children: [
      panel(
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 16,
          children: [
            title(settings),
            if (c.admin)
              button(Icons.playlist_add, plans40, () => catalog40(ctx)),
            if (c.admin)
              button(Icons.medical_services_outlined, 'Tavsiya va retsept', () => run(() => browser('settings/rx'))),
            if (mobile) ...[
              SwitchListTile(
                value: protect,
                title: Text(t('Biometrik qulf', 'Биометрия', 'Biometric lock')),
                subtitle: Text(
                  t('Ilovaga qaytganda', 'При возврате', 'On return'),
                ),
                onChanged: (v) => run(() async {
                  if (v) {
                    await biometric();
                  } else {
                    protect = false;
                  }
                }),
              ),
              SwitchListTile(
                value: alarms,
                title: Text(
                  t('Qabul eslatmasi', 'Напоминания', 'Visit reminders'),
                ),
                subtitle: Text(
                  t('15 daqiqa oldin', 'За 15 минут', '15 minutes before'),
                ),
                onChanged: (v) => run(() => syncAlarms(v)),
              ),
            ],
            Wrap(
              spacing: 8,
              children: [
                for (final entry in {
                  'uz': 'O‘zbekcha',
                  'ru': 'Русский',
                  'en': 'English',
                }.entries)
                  ChoiceChip(
                    label: Text(entry.value),
                    selected: lang == entry.key,
                    onSelected: (_) {
                      change('language', entry.key);
                      lang = entry.key;
                    },
                  ),
              ],
            ),
            Text(
              "${t('Shrift', 'Шрифт', 'Font')}    ${c.prefs['fontSize']} px",
            ),
            Slider(
              value: amount(c.prefs['fontSize']).toDouble(),
              min: 12,
              max: 32,
              divisions: 20,
              onChanged: (v) => change('fontSize', v.round()),
            ),
            Wrap(
              spacing: 10,
              children: [
                for (final e in {
                  'blue': 0xff065eb5,
                  'teal': 0xff007b76,
                  'violet': 0xff6044ba,
                  'contrast': 0xff071631,
                }.entries)
                  IconButton.filled(
                    style: IconButton.styleFrom(
                      backgroundColor: Color(e.value),
                    ),
                    onPressed: () => change('theme', e.key),
                    icon: Icon(
                      c.prefs['theme'] == e.key
                          ? Icons.check
                          : Icons.circle_outlined,
                    ),
                  ),
              ],
            ),
            SwitchListTile(
              title: Text(t('Keng ekran', 'Широкий экран', 'Wide layout')),
              value: c.prefs['width'] == 'wide',
              onChanged: (v) => change('width', v ? 'wide' : 'normal'),
            ),
            DropdownButtonFormField<String>(
              initialValue: c.prefs['density'] ?? 'comfortable',
              decoration: const InputDecoration(labelText: 'Oraliqlar'),
              items: const [
                DropdownMenuItem(value: 'comfortable', child: Text('Odatiy')),
                DropdownMenuItem(value: 'compact', child: Text('Ixcham')),
                DropdownMenuItem(value: 'dense', child: Text('Juda ixcham')),
              ],
              onChanged: (v) { if(v != null) change('density', v); },
            ),
            button(
              Icons.check,
              save,
              () => run(() async {
                await c.call(
                  '/api/staff/settings/appearance',
                  method: 'PUT',
                  body: c.prefs,
                );
                key.currentState?.showSnackBar(
                  SnackBar(content: Text(t('Saqlandi', 'Сохранено', 'Saved'))),
                );
              }),
            ),
          ],
        ),
      ),
      panel(
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 12,
          children: [
            if (c.admin)
              Wrap(
                spacing: 10,
                runSpacing: 8,
                children: [
                  button(Icons.manage_accounts, staff, () => accounts(ctx)),
                  button(
                    Icons.send,
                    'Telegram · ' + patients,
                    () => bot(ctx, 'patient'),
                  ),
                  button(Icons.send, 'Telegram · Lab', () => bot(ctx, 'lab')),
                ],
              ),
            Text(
              t(
                'PDF, suratlar va ko‘p tishli shakllar uchun brauzerda qayta kiring.',
                'Для PDF, фотографий и нескольких зубов войдите в браузере.',
                'Sign in separately in the browser for PDF, images and multi-tooth forms.',
              ),
            ),
            button(
              Icons.open_in_new,
              web,
              () => run(() async {
                await browser();
              }),
            ),
          ],
        ),
      ),
    ],
  );
}
