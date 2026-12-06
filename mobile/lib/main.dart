import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import 'providers/auth_provider.dart';
import 'shell.dart';
import 'screens/complete_account_screen.dart';
import 'screens/create_screen.dart';
import 'screens/home_screen.dart';
import 'screens/login_screen.dart';
import 'screens/occasion_screen.dart';
import 'screens/profile_screen.dart';
import 'services/api_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final api = ApiService(TokenStore());
  final auth = AuthProvider(api);
  await auth.boot();
  runApp(UphaarApp(api: api, auth: auth));
}

class UphaarApp extends StatefulWidget {
  const UphaarApp({super.key, required this.api, required this.auth});

  final ApiService api;
  final AuthProvider auth;

  @override
  State<UphaarApp> createState() => _UphaarAppState();
}

class _UphaarAppState extends State<UphaarApp> {
  late final GoRouter _router = GoRouter(
    initialLocation: '/',
    refreshListenable: widget.auth,
    redirect: (context, state) {
      final auth = widget.auth;
      if (!auth.ready || !auth.signedIn) return null;
      final finishing = auth.user?['accountReady'] == false;
      final loc = state.matchedLocation;
      if (finishing && loc != '/welcome') return '/welcome';
      if (!finishing && loc == '/welcome') return '/';
      return null;
    },
    routes: [
      ShellRoute(
        builder: (_, _, child) => AppShell(child: child),
        routes: [
          GoRoute(path: '/', builder: (_, _) => const HomeScreen()),
          GoRoute(path: '/new', builder: (_, _) => const CreateScreen()),
          GoRoute(path: '/me', builder: (_, _) => const ProfileScreen()),
        ],
      ),
      GoRoute(path: '/login', builder: (_, _) => const LoginScreen()),
      GoRoute(path: '/welcome', builder: (_, _) => const CompleteAccountScreen()),
      GoRoute(
        path: '/o/:code',
        builder: (_, state) => OccasionScreen(
          code: state.pathParameters['code']!,
          claim: state.uri.queryParameters['claim'],
        ),
      ),
    ],
  );

  @override
  Widget build(BuildContext context) {
    final scheme = ColorScheme.fromSeed(
      seedColor: const Color(0xFF9A4632),
      brightness: Brightness.light,
    ).copyWith(
      surface: const Color(0xFFF7F3EC),
      primary: const Color(0xFF9A4632),
    );
    return MultiProvider(
      providers: [
        Provider.value(value: widget.api),
        ChangeNotifierProvider.value(value: widget.auth),
      ],
      child: MaterialApp.router(
        title: 'Uphaar — Gifting, sorted',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          useMaterial3: true,
          colorScheme: scheme,
          scaffoldBackgroundColor: const Color(0xFFF7F3EC),
          visualDensity: VisualDensity.standard,
          pageTransitionsTheme: const PageTransitionsTheme(
            builders: {
              TargetPlatform.android: FadeUpwardsPageTransitionsBuilder(),
              TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
            },
          ),
          appBarTheme: AppBarTheme(
            centerTitle: defaultTargetPlatform == TargetPlatform.iOS,
            backgroundColor: const Color(0xFFF7F3EC),
            surfaceTintColor: Colors.transparent,
            elevation: 0,
          ),
          navigationBarTheme: NavigationBarThemeData(
            backgroundColor: const Color(0xFFF7F3EC),
            indicatorColor: const Color(0x299A4632),
            labelTextStyle: WidgetStateProperty.all(const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
          ),
          inputDecorationTheme: const InputDecorationTheme(
            filled: true,
            fillColor: Color(0xFFFFFBF6),
            border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(12)), borderSide: BorderSide.none),
          ),
          textTheme: const TextTheme(
            headlineLarge: TextStyle(fontSize: 40, fontWeight: FontWeight.w500, height: 1.02, letterSpacing: -0.8),
            headlineMedium: TextStyle(fontSize: 30, fontWeight: FontWeight.w500, letterSpacing: -0.4),
          ),
          filledButtonTheme: FilledButtonThemeData(
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFF9A4632),
              foregroundColor: const Color(0xFFFFF8F2),
              padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
            ),
          ),
        ),
        routerConfig: _router,
      ),
    );
  }
}
