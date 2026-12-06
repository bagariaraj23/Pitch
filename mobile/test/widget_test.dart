import 'package:flutter_test/flutter_test.dart';
import 'package:uphaar/format.dart';

void main() {
  test('formats rupees in Indian grouping', () {
    expect(inr(150000), '₹1,500');
    expect(inr(45000), '₹450');
  });
}
