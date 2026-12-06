import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:google_sign_in/google_sign_in.dart';

import '../config/app_config.dart';

sealed class GoogleSignInNativeResult {}

class GoogleSignInNativeSuccess extends GoogleSignInNativeResult {
  GoogleSignInNativeSuccess(this.idToken);
  final String idToken;
}

class GoogleSignInNativeCancelled extends GoogleSignInNativeResult {}

class GoogleSignInNativeFailure extends GoogleSignInNativeResult {
  GoogleSignInNativeFailure(this.message);
  final String message;
}

class GoogleSignInService {
  GoogleSignIn? _googleSignIn;

  GoogleSignIn? get _client {
    final clientId = AppConfig.googleClientId;
    if (clientId.isEmpty) return null;
    return _googleSignIn ??= GoogleSignIn(
      scopes: const ['email', 'profile'],
      clientId: kIsWeb ? clientId : null,
      serverClientId: kIsWeb ? null : clientId,
    );
  }

  /// Signs out the cached Google account first so the picker is shown.
  Future<GoogleSignInNativeResult> signInWithAccountPicker() async {
    if (_client == null) {
      return GoogleSignInNativeFailure('Google sign-in is not set up on this server yet.');
    }
    await signOut();
    try {
      final account = await _client?.signIn();
      if (account == null) return GoogleSignInNativeCancelled();
      final auth = await account.authentication;
      final idToken = auth.idToken;
      if (idToken == null || idToken.isEmpty) {
        return GoogleSignInNativeFailure('Google did not return a sign-in token.');
      }
      return GoogleSignInNativeSuccess(idToken);
    } on PlatformException catch (error) {
      final message = error.message ?? '';
      if (error.code == 'sign_in_failed' && message.contains('ApiException: 10')) {
        return GoogleSignInNativeFailure('Google sign-in is not set up for this app build.');
      }
      return GoogleSignInNativeFailure(message.isNotEmpty ? message : 'Google sign-in failed.');
    } catch (_) {
      return GoogleSignInNativeFailure('Google sign-in failed.');
    }
  }

  Future<void> signOut() async {
    try {
      await _client?.signOut();
    } catch (_) {}
    try {
      await _client?.disconnect();
    } catch (_) {}
  }
}
