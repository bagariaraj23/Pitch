import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../providers/auth_provider.dart';
import '../services/api_service.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  late final TextEditingController _likes;
  late final TextEditingController _dislikes;
  late final TextEditingController _city;
  String _message = '';

  @override
  void initState() {
    super.initState();
    final user = context.read<AuthProvider>().user ?? {};
    _likes = TextEditingController(text: user['likes'] as String? ?? '');
    _dislikes = TextEditingController(text: user['dislikes'] as String? ?? '');
    _city = TextEditingController(text: user['city'] as String? ?? '');
  }

  @override
  void dispose() {
    _likes.dispose();
    _dislikes.dispose();
    _city.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final user = auth.user;
    if (user == null) {
      return Scaffold(body: Center(child: TextButton(onPressed: () => context.go('/login'), child: const Text('Sign in'))));
    }
    return Scaffold(
      appBar: AppBar(title: Text(user['displayName'] as String)),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text('@${user['handle']}', style: Theme.of(context).textTheme.bodySmall),
          TextField(controller: _city, decoration: const InputDecoration(labelText: 'City')),
          TextField(controller: _likes, decoration: const InputDecoration(labelText: 'Likes'), maxLines: 2),
          TextField(controller: _dislikes, decoration: const InputDecoration(labelText: 'Please don’t get me'), maxLines: 2),
          if (_message.isNotEmpty) Text(_message),
          const SizedBox(height: 12),
          FilledButton(
            onPressed: () async {
              await context.read<ApiService>().dio.patch('/api/users/me', data: {
                'likes': _likes.text,
                'dislikes': _dislikes.text,
                'city': _city.text,
              });
              setState(() => _message = 'Saved.');
            },
            child: const Text('Save'),
          ),
          TextButton(
            onPressed: () async {
              await auth.logout();
              if (context.mounted) context.go('/');
            },
            child: const Text('Sign out'),
          ),
        ],
      ),
    );
  }
}
