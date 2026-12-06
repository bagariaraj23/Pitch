import 'package:flutter_test/flutter_test.dart';
import 'package:uphaar/format.dart';
import 'package:uphaar/config/app_config.dart';

void main() {
  test('formats rupees in Indian grouping', () {
    expect(inr(150000), '₹1,500');
    expect(inr(45000), '₹450');
  });

  test('stored photos use the API and shop photos stay remote', () {
    expect(apiMediaUrl('http://127.0.0.1:3847', '/api/items/1/image?code=list'), 'http://127.0.0.1:3847/api/items/1/image?code=list');
    expect(apiMediaUrl('http://127.0.0.1:3847/', '/api/items/1/image'), 'http://127.0.0.1:3847/api/items/1/image');
    expect(apiMediaUrl(AppConfig.apiBaseUrl, 'https://cdn.example/shirt.jpg'), 'https://cdn.example/shirt.jpg');
    expect(apiMediaUrl(AppConfig.apiBaseUrl, 'javascript:alert(1)'), '');
    expect(AppConfig.googleClientId, isEmpty);
  });
}
