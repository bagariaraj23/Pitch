import 'package:flutter/foundation.dart';

import '../services/api_service.dart';

class AuthProvider extends ChangeNotifier {
  AuthProvider(this.api);

  final ApiService api;
  Map<String, dynamic>? user;
  bool ready = false;

  bool get signedIn => user != null;

  Future<void> boot() async {
    final access = await api.tokens.readAccess();
    if (access == null) {
      ready = true;
      notifyListeners();
      return;
    }
    try {
      final me = await api.getJson('/api/users/me');
      user = Map<String, dynamic>.from(me['user'] as Map);
    } catch (_) {
      await api.tokens.clear();
      user = null;
    }
    ready = true;
    notifyListeners();
  }

  Future<void> login(String email, String password) async {
    final data = await api.postJson('/api/auth/login', {'email': email, 'password': password});
    await _keep(data);
  }

  Future<void> signup(String name, String email, String password) async {
    final data = await api.postJson('/api/auth/signup', {
      'displayName': name,
      'email': email,
      'password': password,
    });
    await _keep(data);
  }

  Future<void> logout() async {
    final refresh = await api.tokens.readRefresh();
    try {
      await api.postJson('/api/auth/logout', {'refreshToken': refresh ?? ''});
    } catch (_) {}
    await api.tokens.clear();
    user = null;
    notifyListeners();
  }

  Future<void> _keep(Map<String, dynamic> data) async {
    await api.tokens.save(data['accessToken'] as String, data['refreshToken'] as String);
    user = Map<String, dynamic>.from(data['user'] as Map);
    notifyListeners();
  }
}
