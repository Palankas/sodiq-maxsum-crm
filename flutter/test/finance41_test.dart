import 'package:flutter_test/flutter_test.dart';
import 'package:sm_v42/clinic.dart';

void main() {
  test('Old receipts and discounts stay separate from cash', () {
    final visit = <String,dynamic>{'cost': 100000, 'paid': 10000, 'payments': [
      {'amount': 20000}, {'amount': 50000, 'discount': 20000},
    ]};
    expect(debt(visit), 0);
    expect(paid(visit), 80000);
    expect(discount41(visit), 20000);
  });
  test('Patient word order and apostrophes', () {
    final person = <String,dynamic>{'name':'Demo O‘g‘li','patientNumber':42};
    expect(matches41(person, "o'g'li DEM"), isTrue);
    expect(matches41(person, "42"), isTrue);
    expect(matches41(person, "43"), isFalse);
  });
}
