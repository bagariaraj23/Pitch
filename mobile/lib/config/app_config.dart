class AppConfig {
  static const apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://127.0.0.1:3847',
  );

  /// Web OAuth client id. Empty hides the Google button. Pass it with
  /// --dart-define=GOOGLE_CLIENT_ID=... and never put a client secret here.
  static const googleClientId = String.fromEnvironment('GOOGLE_CLIENT_ID');
}
