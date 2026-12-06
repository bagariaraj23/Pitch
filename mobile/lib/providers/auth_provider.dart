import 'package:flutter/foundation.dart';

import '../services/api_service.dart';
import '../services/google_sign_in_service.dart';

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
      'ofAge': true,
    });
    await _keep(data);
  }

  /// Returns false when the person closes the Google account picker.
  Future<bool> signInWithGoogle({required bool ofAge}) async {
    final result = await GoogleSignInService().signInWithAccountPicker();
    if (result is GoogleSignInNativeCancelled) return false;
    if (result is! GoogleSignInNativeSuccess) {
      final message = result is GoogleSignInNativeFailure ? result.message : 'Google sign-in failed.';
      throw Exception(message);
    }
    final data = await api.postJson('/api/auth/google', {
      'idToken': result.idToken,
      if (ofAge) 'ofAge': true,
    });
    await _keep(data);
    return true;
  }

  Future<void> completeAccount({
    required String displayName,
    required String handle,
    required String password,
  }) async {
    final data = await api.postJson('/api/auth/complete-account', {
      'displayName': displayName,
      'handle': handle,
      'password': password,
    });
    await _keep(data);
  }

  Future<void> linkGoogle() async {
    final result = await GoogleSignInService().signInWithAccountPicker();
    if (result is GoogleSignInNativeCancelled) return;
    if (result is! GoogleSignInNativeSuccess) {
      final message = result is GoogleSignInNativeFailure ? result.message : 'Google sign-in failed.';
      throw Exception(message);
    }
    await api.postJson('/api/auth/link-google', {'idToken': result.idToken});
    user = {...?user, 'googleLinked': true};
    notifyListeners();
  }

  Future<void> unlinkGoogle() async {
    await api.postJson('/api/auth/unlink-google', {});
    user = {...?user, 'googleLinked': false};
    notifyListeners();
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
