import 'dart:io';

import '../lib/clinic.dart';

Future<void> main() async {
  final tmp = await Directory.systemTemp.createTemp('sm38');
  final a = Clinic(), b = Clinic();
  try {
    await a.start(
      folder: tmp.path,
      runtime: Directory('runtime').absolute.path,
      node: Platform.isWindows
          ? File('runtime/node.exe').absolute.path
          : 'node',
    );
    final pass = id();
    await a.login('admin', pass);
    print('admin ready');
    await a.call(
      '/api/staff/accounts',
      method: 'POST',
      body: {'username': 'testdoc', 'password': pass, 'role': 'doctor'},
    );
    if (Platform.environment.containsKey('SM_TEST_PIN')) {
      final origin = Platform.environment['SM_HTTPS_ORIGIN']!;
      b.remote(origin, fingerprint: '0' * 64);
      try {
        await b.login('testdoc', pass);
        throw StateError('bad certificate');
      } on HandshakeException {}
      b.remote(origin, fingerprint: Platform.environment['SM_TEST_PIN']!);
    } else if (Platform.environment['SM_TEST_TLS'] == '1') {
      SecurityContext.defaultContext.setTrustedCertificates(
        Platform.environment['SM_HTTPS_CERT']!,
      );
      b.remote(Platform.environment['SM_HTTPS_ORIGIN']!);
    } else {
      b.base = a.base;
    }
    await b.login('testdoc', pass);
    final p = {
      'id': id(),
      'name': 'Test Patient',
      'year': '1990',
      'registeredDoctor': 'testdoc',
      'patientNumber': 1,
    };
    final s = a.copy();
    s['patients'].add(p);
    s['lastPatientNumber'] = 1;
    s['bookings'].add({
      'id': id(),
      'patient': p['id'],
      'doctor': 'testdoc',
      'date': '2026-12-15',
      'time': '12:00',
    });
    await a.save(s);
    try {
      await b.save(b.copy());
      throw StateError('stale write');
    } on Problem catch (e) {
      if (e.status != 409) rethrow;
    }
    await b.refresh();
    if (b.rows('patients').single['id'] != p['id']) throw StateError('sync');
    final r = {
      'id': id(),
      'patient': p['id'],
      'doctor': 'testdoc',
      'date': '2026-12-15',
      'kind': 'Terapiya',
      'tooth': '11',
      'toothDetails': {
        '11': {'complaint': 'test', 'plan': 'kp tiedent'},
      },
    };
    final st = b.copy();
    st['records'].add(r);
    await b.save(st);
    await b.revise(r, {'note': 'test2'});
    try {
      await b.revise(r, null);
      throw StateError('delete');
    } on Problem catch (e) {
      if (e.status != 403) rethrow;
    }
    await a.refresh();
    final v = a.copy();
    v['records'][0]['payments'] = [
      {'date': '2026-12-15', 'amount': 10000, 'discount': 2000},
    ];
    await a.save(v);
    if (debt(a.rows('records').single) != 138000) throw StateError('debt');
    await a.revise(r, null);
    await a.call(
      '/api/staff/settings/appearance',
      method: 'PUT',
      body: {...a.prefs, 'fontSize': 32},
    );
    await b.refresh();
    if (b.rows('records').isNotEmpty) throw StateError('delete sync');
    await a.logout();
    await b.logout();
    print('PASS clinic integration');
  } finally {
    await b.close();
    await a.close();
    await a.server?.exitCode;
    await tmp.delete(recursive: true);
  }
}
