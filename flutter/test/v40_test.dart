import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sm_v42/main.dart';
import 'package:sm_v42/clinic.dart';

import 'ui_test.dart' show FakeClinic;

class Demo extends FakeClinic {
  Demo() : super(16);
  RowData? written;
  @override
  Future<RowData> call(
    String path, {
    String method = 'GET',
    RowData? body,
    String? form,
  }) async {
    if (method == 'POST') {
      written = body;
      return {};
    }
    if (path.contains('catalog'))
      return {
        'items': [
          {
            'id': 'test',
            'active': true,
            'name': 'Demo 40',
            'kind': 'Terapiya',
            'price': 24000,
          },
        ],
      };
    if (path.contains('card'))
      return {
        'card': {'status': 'Faol', 'plans': [], 'log': [], 'files': []},
      };
    return {};
  }

  @override
  Future<void> refresh() async {}
}

void main() {
  testWidgets('v40 catalog, patient plan and status on phone', (tester) async {
    await tester.binding.setSurfaceSize(const Size(390, 850));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    final server = Demo();
    await tester.pumpWidget(SM(handset: true, clinic: server));
    Future<void> tap(Finder target) async {
      await tester.ensureVisible(target.first);
      await tester.tap(target.first);
      await tester.pumpAndSettle();
    }

    await tester.enterText(find.byType(TextField).first, 'https://example.org');
    await tap(find.text('Kirish'));
    await tap(find.textContaining('Test Patient'));
    await tap(find.text('Bemor kartasi'));
    await tap(find.text('Bemor holati'));
    await tap(find.text('Davolanmoqda'));
    expect(server.written?['status'], 'Davolanmoqda');
    await tap(find.text('Bemor kartasi'));
    await tap(find.text('Davo rejalari'));
    await tap(find.text('+ Yangi reja'));
    await tap(
      find.descendant(of: find.byType(AlertDialog), matching: find.text('21')),
    );
    await tap(find.byType(DropdownButtonFormField<String>));
    await tap(find.textContaining('Demo 40').last);
    await tap(
      find.descendant(
        of: find.byType(AlertDialog),
        matching: find.text('Saqlash'),
      ),
    );
    expect(server.written?['tooth'], '21');
    expect(server.written?['item'], 'test');
    await tap(find.byIcon(Icons.tune));
    await tap(find.text('Davo rejalari'));
    await tap(find.textContaining('Demo 40'));
    await tester.enterText(find.byType(TextFormField).last, '50000');
    await tap(
      find.descendant(
        of: find.byType(AlertDialog),
        matching: find.text('Saqlash'),
      ),
    );
    expect(server.written?['price'], 50000);
    await tester.pumpWidget(const SizedBox());
  });
}
