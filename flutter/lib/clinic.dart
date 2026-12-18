import 'dart:io';

import 'package:crypto/crypto.dart';

import 'dart:convert';
import 'dart:async';
import 'dart:math';

typedef RowData = Map<String, dynamic>;
String id() {
  final r = Random.secure();
  return List.generate(
    16,
    (_) => r.nextInt(256).toRadixString(16).padLeft(2, '0'),
  ).join();
}

String iso(DateTime date) => date.toIso8601String().substring(0, 10);
String displayDate(dynamic date) =>
    (date ?? '').toString().split('-').reversed.join('.');
int amount(dynamic val) => num.tryParse('$val')?.round() ?? 0;
int paid(RowData r) =>
    amount(r['paid']) +
    (r['payments'] as List? ?? []).fold<int>(
      0,
      (sum, p) => sum + amount(p['amount']),
    );
int discount41(RowData r) => (r['payments'] as List? ?? []).fold<int>(
  0, (sum, p) => sum + amount(p['discount']),
);
int debt(RowData r) => max(0, amount(r['cost']) - paid(r) - discount41(r));
bool matches41(RowData p, String text) {
  String clean(String s) => s.toLowerCase().replaceAll(RegExp("[‘’'ʻʼ]"), '');
  final value = clean("${p['name']} ${p['patientNumber']}");
  return clean(text.trim()).split(RegExp(r'\s+')).every((word) => value.contains(word));
}
String money(int n) =>
    n.toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ' ');

class Problem implements Exception {
  final String message;
  final int status;
  Problem(this.message, [this.status = 0]);
  @override
  String toString() => message;
}

class Clinic {
  HttpClient client = HttpClient()
    ..connectionTimeout = const Duration(seconds: 8);
  Process? server;
  Uri? local;
  late Uri base;
  String? cookie;
  RowData user = {}, data = {}, prefs = {};
  List<RowData> doctors = [];
  String? version;
  bool get setup => base.path.startsWith('/_desktop/setup/');
  bool get admin => user['role'] == 'admin';
  bool get doctor => user['role'] == 'doctor';
  List<RowData> rows(String key) => (data[key] as List? ?? []).cast<RowData>();
  void remote(String url, {String fingerprint = ''}) {
    final u = Uri.tryParse(url.trim());
    if (u == null ||
        u.scheme != 'https' ||
        u.host.isEmpty ||
        u.userInfo.isNotEmpty ||
        !['', '/'].contains(u.path) ||
        u.hasQuery ||
        u.hasFragment)
      throw Problem('HTTPS manzilini tekshiring');
    final hash = fingerprint.replaceAll(RegExp(r'[ :\s]'), '').toLowerCase();
    if (hash.isNotEmpty && !RegExp(r'^[0-9a-f]{64}$').hasMatch(hash))
      throw Problem('SHA-256 kodi 64 belgidan iborat');
    client.close(force: true);
    client = HttpClient()..connectionTimeout = const Duration(seconds: 8);
    if (hash.isNotEmpty) {
      client.badCertificateCallback = (cert, host, port) =>
          host == u.host &&
          port == u.port &&
          cert.startValidity.isBefore(DateTime.now()) &&
          cert.endValidity.isAfter(DateTime.now()) &&
          sha256.convert(cert.der).toString() == hash;
    }
    base = u;
  }

  Future<void> start({String? folder, String? runtime, String? node}) async {
    if (local != null) {
      base = local!;
      return;
    }
    final dir =
        runtime ?? '${File(Platform.resolvedExecutable).parent.path}/runtime';
    final child = await Process.start(
      node ?? '$dir/node.exe',
      ['local-server.mjs'],
      workingDirectory: '$dir/crm',
      environment: {
        'SM_DESKTOP_DATA_DIR':
            folder ??
            '${Platform.environment['LOCALAPPDATA']}/Sodiq Maxsum/data',
        'NODE_OPTIONS': '',
        'NODE_PATH': '',
      },
    );
    server = child;
    child.stderr.drain<void>();
    final ready = Completer<Uri>();
    child.stdout
        .transform(utf8.decoder)
        .transform(const LineSplitter())
        .listen(
          (line) {
            if (line.startsWith('SODIQ_READY ') && !ready.isCompleted)
              ready.complete(Uri.parse(line.substring(12)));
          },
          onDone: () {
            if (!ready.isCompleted)
              ready.completeError(
                Problem('Server ochilmadi. Port va bazani tekshiring.'),
              );
          },
        );
    try {
      base = await ready.future.timeout(const Duration(seconds: 20));
      local = base;
    } catch (_) {
      child.kill();
      rethrow;
    }
  }

  Future<RowData> call(
    String path, {
    String method = 'GET',
    RowData? body,
    String? form,
  }) async {
    final req = await client
        .openUrl(method, base.resolve(path))
        .timeout(const Duration(seconds: 12));
    req.followRedirects = false;
    req.headers.set('Origin', base.origin);
    if (cookie != null) req.headers.set('Cookie', 'sm_staff=$cookie');
    if (form != null || body != null) {
      req.headers.set(
        'Content-Type',
        form != null ? 'application/x-www-form-urlencoded' : 'application/json',
      );
      req.add(utf8.encode(form ?? jsonEncode(body)));
    }
    final res = await req.close().timeout(const Duration(seconds: 30));
    final raw = await utf8.decoder
        .bind(res)
        .join()
        .timeout(const Duration(seconds: 30));
    if (form != null) {
      if (res.statusCode != 303)
        throw Problem('Parol 12–128 belgidan iborat bo‘lsin');
      return {};
    }
    final result = jsonDecode(raw) as RowData;
    if (res.statusCode != 200 || result['ok'] == false)
      throw Problem(
        result['message'] ?? 'HTTP ${res.statusCode}',
        res.statusCode,
      );
    for (final c in res.cookies) {
      if (c.name == 'sm_staff') cookie = c.value;
    }
    return result;
  }

  Future<void> login(String name, String pass) async {
    cookie = null;
    if (setup) {
      await call(
        base.path,
        method: 'POST',
        form: Uri(queryParameters: {'password': pass, 'confirm': pass}).query,
      );
      base = base.resolve('/');
      local = base;
    }
    user = await call(
      '/api/staff/login',
      method: 'POST',
      body: {'username': name, 'password': pass},
    );
    try {
      prefs = (await call('/api/staff/settings/appearance'))['appearance'];
      await refresh();
      if (version == null && admin) await save(copy());
    } catch (_) {
      await logout();
      rethrow;
    }
  }

  void accept(RowData result) {
    data = result['state'];
    version = result['version'];
    if (result['doctors'] != null)
      doctors = (result['doctors'] as List).cast<RowData>();
  }

  Future<void> refresh() async => accept(await call('/api/staff/state'));
  RowData copy() => jsonDecode(jsonEncode(data));
  Future<void> save(RowData next) async => accept(
    await call(
      '/api/staff/state',
      method: 'PUT',
      body: {'state': next, 'version': version},
    ),
  );
  Future<void> revise(RowData record, RowData? changes) async => accept(
    await call(
      '/api/staff/treatment-history',
      method: changes == null ? 'DELETE' : 'PATCH',
      body: {
        'id': record['id'],
        'patient': record['patient'],
        'version': version,
        if (changes != null) 'changes': changes,
      },
    ),
  );
  Future<void> logout() async {
    try {
      await call('/api/staff/logout', method: 'POST');
    } finally {
      clear();
    }
  }

  void clear() {
    cookie = null;
    user = {};
    prefs = {};
    doctors = [];
    data = {};
    version = null;
  }

  Future<void> close() async {
    client.close(force: true);
    await server?.stdin.close();
  }
}
