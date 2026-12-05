import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../providers/auth_provider.dart';
import '../services/api_service.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _signup = false;
  bool _busy = false;
  String _error = '';

  static const _samples = [
    ('Ananya', 'ananya@pitch.app', 'organizer'),
    ('Raghav', 'raghav@pitch.app', 'receiver'),
    ('Priya', 'priya@pitch.app', 'selected the shirt'),
    ('Aanya', 'aanya@pitch.app', 'anonymous trip'),
  ];

  Future<void> _run(Future<void> Function() task) async {
    setState(() {
      _busy = true;
      _error = '';
    });
    try {
      await task();
      if (mounted) context.go('/');
    } catch (error) {
      setState(() => _error = context.read<ApiService>().messageOf(error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.read<AuthProvider>();
    return Scaffold(
      appBar: AppBar(title: const Text('Pitch')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(_signup ? 'Make a page' : 'Come back in', style: Theme.of(context).textTheme.headlineMedium),
          const SizedBox(height: 8),
          const Text('Same account as the website. Sample password is pitchdemo.'),
          const SizedBox(height: 16),
          if (_signup) TextField(controller: _name, decoration: const InputDecoration(labelText: 'Your name')),
          TextField(controller: _email, decoration: const InputDecoration(labelText: 'Email'), keyboardType: TextInputType.emailAddress),
          TextField(controller: _password, decoration: const InputDecoration(labelText: 'Password'), obscureText: true),
          if (_error.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text(_error, style: const TextStyle(color: Color(0xFF9A4632)))),
          const SizedBox(height: 12),
          FilledButton(
            onPressed: _busy
                ? null
                : () => _run(() => _signup
                    ? auth.signup(_name.text.trim(), _email.text.trim(), _password.text)
                    : auth.login(_email.text.trim(), _password.text)),
            child: Text(_signup ? 'Create account' : 'Sign in'),
          ),
          TextButton(onPressed: () => setState(() => _signup = !_signup), child: Text(_signup ? 'I already have an account' : 'I need an account')),
          const SizedBox(height: 12),
          Text('SAMPLE STORY', style: Theme.of(context).textTheme.labelSmall?.copyWith(letterSpacing: 1.4)),
          for (final sample in _samples)
            ListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(sample.$1),
              subtitle: Text(sample.$3),
              trailing: OutlinedButton(
                onPressed: _busy ? null : () => _run(() => auth.login(sample.$2, 'pitchdemo')),
                child: const Text('Enter'),
              ),
            ),
        ],
      ),
    );
  }
}
