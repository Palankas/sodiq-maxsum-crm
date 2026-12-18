import 'package:sm_v42/mobile.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sm_v42/main.dart';
import 'package:sm_v42/clinic.dart';

class FakeClinic extends Clinic {
  final int font;
  FakeClinic(this.font);
  @override
  Future<void> start({String? folder, String? runtime, String? node}) async {
    base = Uri.parse('http://127.0.0.1:4433/');
  }

  @override
  Future<void> login(String name, String pass) async {
    user = {'role': 'admin', 'username': 'admin'};
    prefs = {'fontSize': font, 'language': 'uz', 'theme': 'blue'};
    data = {
      'patients': [
        {'name': 'Test Patient', 'id': 'p', 'patientNumber': 1},
      ],
      'bookings': [],
      'records': [
        {
          'id': 'r',
          'patient': 'p',
          'kind': 'Terapiya',
          'date': '2026-12-15',
          'cost': 150000,
        },
      ],
    };
  }

  @override
  Future<RowData> call(
    String path, {
    String method = 'GET',
    RowData? body,
    String? form,
  }) async => {};
}

void main() {
  mobileChecks();
  for (final size in [16, 32]) {
    testWidgets('SM desktop $size', (tester) async {
      await tester.binding.setSurfaceSize(Size(size == 16 ? 1280 : 800, 760));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      await tester.pumpWidget(SM(clinic: FakeClinic(size)));
      Future<void> tap(Finder f) async {
        await tester.tap(f.first);
        await tester.pumpAndSettle();
      }

      await tap(find.text('Lokal bazani ochish'));
      await tap(find.text('Kirish'));
      await tap(find.textContaining('Test Patient'));
      expect(find.text('Kasallik tarixi'), findsOneWidget);
      await tap(find.byIcon(Icons.event_available));
      expect(find.text('HH:mm'), findsOneWidget);
      await tap(find.text('Bekor qilish'));
      await tap(find.byIcon(Icons.tune));
      expect(find.byType(Slider), findsOneWidget);
      await tap(find.text('English'));
      expect(find.text('Settings'), findsWidgets);
      await tester.pumpWidget(const SizedBox());
    });
  }
}

void mobileChecks() {
  test('Reminders ordered, private and capped', () {
    final t = DateTime(2026, 12, 15, 11);
    expect(
      remindersFor([
        {'date': '2026-12-15', 'time': '12:00'},
        {'date': '2026-12-15', 'time': '10:30'},
        {'date': '2026-12-15', 'time': '12:00'},
      ], t),
      [DateTime(2026, 12, 15, 11, 45).millisecondsSinceEpoch],
    );
  });
  for (final width in [360.0, 430.0, 768.0]) {
    testWidgets('SM phone and tablet $width', (tester) async {
      await tester.binding.setSurfaceSize(Size(width, 850));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      final fake = FakeClinic(16);
      await tester.pumpWidget(SM(handset: true, clinic: fake));
      Future<void> tap(Finder f) async {
        await tester.ensureVisible(f.first);
        await tester.tap(f.first);
        await tester.pumpAndSettle();
      }

      expect(find.text('Lokal bazani ochish'), findsNothing);
      await tester.enterText(
        find.byType(TextField).first,
        'https://example.org',
      );
      await tap(find.text('Kirish'));
      await tap(find.textContaining('Test Patient'));
      await tap(find.text('21'));
      await tap(find.text('Terapiya').first);
      expect(find.textContaining('Tish · 21'), findsOneWidget);
      await tap(find.text('Bekor qilish'));
      await tap(find.byIcon(Icons.tune));
      expect(find.text('Biometrik qulf'), findsOneWidget);
      final calls = <String>[];
      tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(device, (
        call,
      ) async {
        calls.add(call.method);
        return true;
      });
      await tap(find.text('Biometrik qulf'));
      await tap(find.text('Qabul eslatmasi'));
      expect(calls, containsAll(['auth', 'reminders']));
      for (final state in [
        AppLifecycleState.inactive,
        AppLifecycleState.hidden,
        AppLifecycleState.paused,
        AppLifecycleState.hidden,
        AppLifecycleState.inactive,
      ]) {
        tester.binding.handleAppLifecycleStateChanged(state);
      }
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pumpAndSettle();
      expect(find.text('Qulfni ochish'), findsOneWidget);
      tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
        device,
        null,
      );
      await tester.pumpWidget(const SizedBox());
    });
  }
}
