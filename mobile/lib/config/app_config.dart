class AppConfig {
  static const apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://127.0.0.1:3847',
  );

  /// Web OAuth client id. The button stays visible when this is empty.
  /// Pass it with --dart-define=GOOGLE_CLIENT_ID=... and never put a client secret here.
  static const googleClientId = String.fromEnvironment('GOOGLE_CLIENT_ID');
}
