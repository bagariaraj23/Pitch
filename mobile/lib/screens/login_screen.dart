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
  bool _obscure = true;
  bool _ofAge = false;
  String _error = '';

  void _switchMode() {
    _name.clear();
    _email.clear();
    _password.clear();
    setState(() {
      _signup = !_signup;
      _error = '';
      _obscure = true;
      _ofAge = false;
    });
  }

  void _clearError() {
    if (_error.isNotEmpty) setState(() => _error = '');
  }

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
      appBar: AppBar(
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Uphaar', style: TextStyle(fontSize: 20, height: 1.1)),
            Text('Gifting, sorted', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w400)),
          ],
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(_signup ? 'Create an account' : 'Sign in', style: Theme.of(context).textTheme.headlineMedium),
          const SizedBox(height: 8),
          Text(_signup
              ? 'Same account as the website. Use 8 or more characters, with upper and lower case and a number.'
              : 'Use your email, or the name on the account. A missing account is not a wrong password.'),
          const SizedBox(height: 16),
          CheckboxListTile(
            contentPadding: EdgeInsets.zero,
            value: _ofAge,
            onChanged: _busy ? null : (value) => setState(() => _ofAge = value ?? false),
            title: const Text('I am 16 or older.'),
            subtitle: const Text('Needed for a new account, including Google. Uphaar does not ask for a birth year.'),
            controlAffinity: ListTileControlAffinity.leading,
          ),
          OutlinedButton.icon(
            onPressed: _busy || !_ofAge
                ? null
                : () async {
                    setState(() {
                      _busy = true;
                      _error = '';
                    });
                    try {
                      final joined = await auth.signInWithGoogle(ofAge: true);
                      if (!joined || !mounted) return;
                      final ready = context.read<AuthProvider>().user?['accountReady'] != false;
                      context.go(ready ? '/' : '/welcome');
                    } catch (error) {
                      if (mounted) setState(() => _error = context.read<ApiService>().messageOf(error));
                    } finally {
                      if (mounted) setState(() => _busy = false);
                    }
                  },
            icon: const Icon(Icons.account_circle_outlined),
            label: const Text('Continue with Google'),
          ),
          const SizedBox(height: 12),
          const Center(child: Text('or use email')),
          const SizedBox(height: 8),
          if (_signup)
            TextField(
              controller: _name,
              decoration: const InputDecoration(labelText: 'Your name'),
              onChanged: (_) => _clearError(),
              textCapitalization: TextCapitalization.words,
            ),
          TextField(
            key: ValueKey(_signup ? 'signup-email' : 'login-email'),
            controller: _email,
            decoration: InputDecoration(labelText: _signup ? 'Email' : 'Email or name'),
            keyboardType: _signup ? TextInputType.emailAddress : TextInputType.text,
            autocorrect: false,
            onChanged: (_) => _clearError(),
          ),
          TextField(
            key: ValueKey(_signup ? 'signup-password' : 'login-password'),
            controller: _password,
            decoration: InputDecoration(
              labelText: 'Password',
              suffixIcon: IconButton(
                onPressed: () => setState(() => _obscure = !_obscure),
                icon: Icon(_obscure ? Icons.visibility_outlined : Icons.visibility_off_outlined),
              ),
            ),
            obscureText: _obscure,
            onChanged: (_) => _clearError(),
          ),
          if (_error.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: Text(_error, style: const TextStyle(color: Color(0xFF9A4632)))),
                  IconButton(onPressed: () => setState(() => _error = ''), icon: const Icon(Icons.close, size: 18)),
                ],
              ),
            ),
          const SizedBox(height: 12),
          FilledButton(
            onPressed: _busy || (_signup && !_ofAge)
                ? null
                : () => _run(() => _signup
                    ? auth.signup(_name.text.trim(), _email.text.trim(), _password.text)
                    : auth.login(_email.text.trim(), _password.text)),
            child: Text(_signup ? 'Create account' : 'Sign in'),
          ),
          TextButton(onPressed: _switchMode, child: Text(_signup ? 'I already have an account' : 'I need a new account')),
        ],
      ),
    );
  }
}
