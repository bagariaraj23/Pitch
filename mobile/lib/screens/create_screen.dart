import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../config/app_config.dart';
import '../services/api_service.dart';

class CreateScreen extends StatefulWidget {
  const CreateScreen({super.key});

  @override
  State<CreateScreen> createState() => _CreateScreenState();
}

class _CreateScreenState extends State<CreateScreen> {
  final _title = TextEditingController();
  final _who = TextEditingController();
  final _email = TextEditingController();
  final _note = TextEditingController();
  String _kind = 'GIFTS';
  String _celebration = 'BIRTHDAY';
  String _privacy = 'NAMED';
  bool _self = false;
  bool _busy = false;
  String _error = '';

  @override
  void dispose() {
    _title.dispose();
    _who.dispose();
    _email.dispose();
    _note.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('New list')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text('What are people giving?', style: Theme.of(context).textTheme.headlineMedium),
          const SizedBox(height: 8),
          const Text('A product list, a swap, or a fund. Paste shop links after the list exists.'),
          const SizedBox(height: 12),
          _KindTile(
            selected: _kind == 'GIFTS',
            title: 'Gifts for someone',
            body: 'They name the products. One person claims each one.',
            onTap: () => setState(() => _kind = 'GIFTS'),
          ),
          const SizedBox(height: 8),
          _KindTile(
            selected: _kind == 'SWAP',
            title: 'A swap',
            body: 'Everyone brings one thing. The list shows what is taken, not who took it.',
            onTap: () => setState(() => _kind = 'SWAP'),
          ),
          const SizedBox(height: 8),
          _KindTile(
            selected: _kind == 'FUND',
            title: 'A fund',
            body: 'Money toward one goal. Products are optional.',
            onTap: () => setState(() => _kind = 'FUND'),
          ),
          const SizedBox(height: 12),
          if (_kind == 'GIFTS')
            DropdownButtonFormField(
              initialValue: _celebration,
              decoration: const InputDecoration(labelText: 'Occasion'),
              items: const [
                DropdownMenuItem(value: 'BIRTHDAY', child: Text('Birthday')),
                DropdownMenuItem(value: 'WEDDING', child: Text('Wedding')),
                DropdownMenuItem(value: 'FAREWELL', child: Text('Farewell')),
                DropdownMenuItem(value: 'ANNIVERSARY', child: Text('Anniversary')),
                DropdownMenuItem(value: 'GRADUATION', child: Text('Graduation')),
                DropdownMenuItem(value: 'NEW_BABY', child: Text('New baby')),
                DropdownMenuItem(value: 'HOUSEWARMING', child: Text('Housewarming')),
                DropdownMenuItem(value: 'WISHLIST', child: Text('Just a list')),
              ],
              onChanged: (value) => setState(() => _celebration = value ?? _celebration),
            ),
          TextField(
            controller: _title,
            decoration: InputDecoration(labelText: _kind == 'FUND' ? 'What is the money for' : 'Name the list'),
          ),
          if (_kind == 'GIFTS')
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('This list is mine'),
              value: _self,
              onChanged: (value) => setState(() => _self = value),
            ),
          if (_kind != 'GIFTS' || !_self)
            TextField(
              controller: _who,
              decoration: InputDecoration(labelText: _kind == 'GIFTS' ? 'Who is it for' : _kind == 'FUND' ? 'Who receives it' : 'Group name, optional'),
            ),
          if (_kind == 'GIFTS' && !_self)
            TextField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              decoration: const InputDecoration(labelText: 'Their email', helperText: 'Only this account can claim the list. It is not shown publicly.'),
            ),
          TextField(controller: _note, decoration: const InputDecoration(labelText: 'A line for the group')),
          const SizedBox(height: 12),
          _PrivacyTile(
            selected: _privacy == 'NAMED',
            title: 'Visible to the receiver',
            body: 'They see who paid and how much. You and the other gifters only see the total.',
            anonymous: false,
            onTap: () => setState(() => _privacy = 'NAMED'),
          ),
          const SizedBox(height: 8),
          _PrivacyTile(
            selected: _privacy == 'ANONYMOUS',
            title: 'Anonymous pot',
            body: 'Anyone with the link can pay whatever they like. The receiver and the organizer cannot see who paid or how much.',
            anonymous: true,
            onTap: () => setState(() => _privacy = 'ANONYMOUS'),
          ),
          if (_error.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text(_error)),
          const SizedBox(height: 12),
          FilledButton(
            onPressed: _busy
                ? null
                : () async {
                    setState(() {
                      _busy = true;
                      _error = '';
                    });
                    try {
                      final gifts = _kind == 'GIFTS';
                      final result = await context.read<ApiService>().postJson('/api/occasions', {
                        'title': _title.text.trim(),
                        'honoreeName': gifts
                            ? (_self ? 'Me' : _who.text.trim())
                            : (_who.text.trim().isEmpty ? (_kind == 'SWAP' ? 'The group' : 'The fund') : _who.text.trim()),
                        if (gifts && !_self) 'honoreeEmail': _email.text.trim(),
                        'occasionType': gifts ? _celebration : (_kind == 'SWAP' ? 'SECRET_SANTA' : 'FUND'),
                        'setting': 'PERSONAL',
                        'note': _note.text,
                        'potPrivacy': _privacy,
                        'suggestedRupees': _kind == 'FUND' ? [500, 1000, 2000] : [500, 1500, 3000],
                        'selfHonoree': gifts && _self,
                      });
                      final token = result['receiverClaimToken'];
                      if (token is String && context.mounted) {
                        final link = '${AppConfig.apiBaseUrl}/o/${result['code']}?claim=$token';
                        await showDialog<void>(
                          context: context,
                          builder: (context) => AlertDialog(
                            title: const Text('Private receiver link'),
                            content: Text('Shown once. Send this only to the receiver.\n\n$link'),
                          ),
                        );
                      }
                      if (context.mounted) context.go('/o/${result['code']}');
                    } catch (error) {
                      setState(() => _error = context.read<ApiService>().messageOf(error));
                    } finally {
                      if (mounted) setState(() => _busy = false);
                    }
                  },
            child: const Text('Create the list'),
          ),
        ],
      ),
    );
  }
}

class _KindTile extends StatelessWidget {
  const _KindTile({required this.selected, required this.title, required this.body, required this.onTap});

  final bool selected;
  final String title;
  final String body;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? const Color(0xFFDCEADF) : const Color(0xFFFFFBF6),
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: const TextStyle(fontWeight: FontWeight.w600)),
              const SizedBox(height: 4),
              Text(body),
            ],
          ),
        ),
      ),
    );
  }
}

class _PrivacyTile extends StatelessWidget {
  const _PrivacyTile({
    required this.selected,
    required this.title,
    required this.body,
    required this.anonymous,
    required this.onTap,
  });

  final bool selected;
  final String title;
  final String body;
  final bool anonymous;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final anonymousOn = selected && anonymous;
    return Material(
      color: anonymousOn ? const Color(0xFF2C3154) : selected ? const Color(0xFFDCEADF) : const Color(0xFFFFFBF6),
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: TextStyle(fontWeight: FontWeight.w600, color: anonymousOn ? Colors.white : const Color(0xFF24312C))),
              const SizedBox(height: 4),
              Text(body, style: TextStyle(color: anonymousOn ? const Color(0xFFF4EFE6) : const Color(0xFF4E5A54))),
            ],
          ),
        ),
      ),
    );
  }
}
