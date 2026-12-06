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
  late final TextEditingController _bio;
  late final TextEditingController _giftNote;
  String _message = '';

  @override
  void initState() {
    super.initState();
    final user = context.read<AuthProvider>().user ?? {};
    _likes = TextEditingController(text: user['likes'] as String? ?? '');
    _dislikes = TextEditingController(text: user['dislikes'] as String? ?? '');
    _city = TextEditingController(text: user['city'] as String? ?? '');
    _bio = TextEditingController(text: user['bio'] as String? ?? '');
    _giftNote = TextEditingController(text: user['giftNote'] as String? ?? '');
  }

  @override
  void dispose() {
    _likes.dispose();
    _dislikes.dispose();
    _city.dispose();
    _bio.dispose();
    _giftNote.dispose();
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
          Text(user['email'] as String? ?? ''),
          Text(user['hasPassword'] == true ? 'A password is set for this email.' : 'No password yet.'),
          if (user['googleLinked'] == true)
            OutlinedButton(
              onPressed: user['hasPassword'] == true
                  ? () async {
                      await auth.unlinkGoogle();
                      setState(() => _message = 'Google was removed.');
                    }
                  : null,
              child: Text(user['hasPassword'] == true ? 'Remove Google' : 'Google is linked'),
            )
          else
            OutlinedButton(
              onPressed: () async {
                try {
                  await auth.linkGoogle();
                  setState(() => _message = 'Google is linked.');
                } catch (error) {
                  setState(() => _message = context.read<ApiService>().messageOf(error));
                }
              },
              child: const Text('Link Google'),
            ),
          const Text('This page is you. It is not a list.'),
          TextField(controller: _bio, decoration: const InputDecoration(labelText: 'A little about you'), maxLines: 2),
          TextField(controller: _city, decoration: const InputDecoration(labelText: 'City')),
          TextField(controller: _likes, decoration: const InputDecoration(labelText: 'Likes'), maxLines: 2),
          TextField(controller: _dislikes, decoration: const InputDecoration(labelText: 'Please don’t get me'), maxLines: 2),
          TextField(controller: _giftNote, decoration: const InputDecoration(labelText: 'What a good gift looks like'), maxLines: 2),
          if (_message.isNotEmpty) Text(_message),
          const SizedBox(height: 12),
          FilledButton(
            onPressed: () async {
              await context.read<ApiService>().dio.patch('/api/users/me', data: {
                'bio': _bio.text,
                'likes': _likes.text,
                'dislikes': _dislikes.text,
                'city': _city.text,
                'giftNote': _giftNote.text,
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
