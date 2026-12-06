import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../config/app_config.dart';
import '../format.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';

class OccasionScreen extends StatefulWidget {
  const OccasionScreen({super.key, required this.code, this.claim});

  final String code;
  final String? claim;

  @override
  State<OccasionScreen> createState() => _OccasionScreenState();
}

class _OccasionScreenState extends State<OccasionScreen> {
  Map<String, dynamic>? _view;
  String _error = '';
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final claim = widget.claim;
      final path = claim == null
          ? '/api/occasions/${widget.code}'
          : '/api/occasions/${widget.code}?claim=${Uri.encodeQueryComponent(claim)}';
      final data = await context.read<ApiService>().getJson(path);
      setState(() {
        _view = data;
        _loading = false;
        _error = '';
      });
    } catch (error) {
      setState(() {
        _error = context.read<ApiService>().messageOf(error);
        _loading = false;
      });
    }
  }

  Future<void> _act(Future<void> Function() task) async {
    try {
      await task();
      await _load();
    } catch (error) {
      if (!mounted) return;
      setState(() => _error = context.read<ApiService>().messageOf(error));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    if (_view == null) {
      return Scaffold(appBar: AppBar(), body: Center(child: Text(_error.isEmpty ? 'That link has gone quiet.' : _error)));
    }
    final view = _view!;
    final occasion = Map<String, dynamic>.from(view['occasion'] as Map);
    final privacy = Map<String, dynamic>.from(view['privacy'] as Map);
    final pot = Map<String, dynamic>.from(view['pot'] as Map);
    final items = (view['items'] as List).map((row) => Map<String, dynamic>.from(row as Map)).toList();
    final anonymous = occasion['potPrivacy'] == 'ANONYMOUS';
    final isHonoree = view['isHonoree'] == true;
    final isOrganizer = view['isOrganizer'] == true;
    final signedIn = context.watch<AuthProvider>().signedIn;
    final gifts = items.where((item) => item['kind'] != 'GOAL').toList();
    final goals = items.where((item) => item['kind'] == 'GOAL').toList();
    final breakdown = view['breakdown'] as List?;
    final mine = (view['myContributions'] as List?) ?? const [];

    return Scaffold(
      appBar: AppBar(title: Text(occasion['honoreeName'] as String)),
      body: SafeArea(
        top: false,
        child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 28),
        children: [
          Text(occasion['title'] as String, style: Theme.of(context).textTheme.headlineLarge),
          const SizedBox(height: 8),
          Text('For ${occasion['honoreeName']}'),
          if ((occasion['note'] as String?)?.isNotEmpty == true) Padding(padding: const EdgeInsets.only(top: 8), child: Text(occasion['note'] as String)),
          const SizedBox(height: 16),
          _Banner(
            anonymous: anonymous,
            title: privacy['title'] as String,
            body: privacy['body'] as String,
            extra: isOrganizer
                ? privacy['organizerLine'] as String
                : (!isHonoree && signedIn ? privacy['gifterLine'] as String : null),
          ),
          const SizedBox(height: 20),
          Text(inr(pot['totalPaise'] as num), style: Theme.of(context).textTheme.headlineMedium),
          Text('${pot['chipInCount']} chip-ins · names stay off this total'),
          const SizedBox(height: 12),
          if (view['canClaimHonoree'] == true)
            OutlinedButton(
              onPressed: () => _act(() => context.read<ApiService>().postJson(
                    '/api/occasions/${widget.code}/claim-honoree',
                    {'token': view['receiverClaimToken']},
                  )),
              child: const Text('This list is mine'),
            ),
          if (view['invitePending'] == true)
            const Padding(
              padding: EdgeInsets.only(top: 8),
              child: Text('They have not joined yet. Make a new private link from the web list if they missed the first one. After they join, signing in is enough.'),
            ),
          if (isHonoree && !isOrganizer)
            const Padding(
              padding: EdgeInsets.only(top: 8),
              child: Text('This list is yours. You see what is taken, not who is bringing it.'),
            ),
          if (isOrganizer && isHonoree)
            const Padding(
              padding: EdgeInsets.only(top: 8),
              child: Text('This is your list. Add what you want. You will not see who claims each gift.'),
            ),
          if (isOrganizer && !isHonoree)
            const Padding(
              padding: EdgeInsets.only(top: 8),
              child: Text('You organized this. You can see who is bringing each gift. They cannot.'),
            ),
          if (!isHonoree)
            FilledButton(
              onPressed: () {
                if (!signedIn) {
                  context.push('/login');
                  return;
                }
                _chip(occasion, goals, anonymous, privacy);
              },
              child: const Text('Chip in'),
            ),
          const SizedBox(height: 18),
          for (final item in gifts) _gift(item, isHonoree, isOrganizer, signedIn, occasion['status'] == 'OPEN'),
          if (goals.isNotEmpty) ...[
            const SizedBox(height: 12),
            Text('Give together', style: Theme.of(context).textTheme.headlineMedium),
            for (final goal in goals)
              ListTile(
                contentPadding: EdgeInsets.zero,
                title: Text(goal['title'] as String),
                subtitle: Text('${inr(goal['fundedPaise'] as num)} of ${inr(goal['amountPaise'] as num)}'),
              ),
          ],
          if (breakdown != null) ...[
            const SizedBox(height: 20),
            Text('Who gave', style: Theme.of(context).textTheme.headlineMedium),
            const Text('Only you can see this.'),
            for (final row in breakdown)
              ListTile(
                contentPadding: EdgeInsets.zero,
                title: Text((row as Map)['contributor']['displayName'] as String),
                subtitle: Text(inr(row['amountPaise'] as num)),
              ),
          ],
          if (isHonoree && anonymous)
            const Padding(
              padding: EdgeInsets.only(top: 16),
              child: _Banner(
                anonymous: true,
                title: 'Hidden from you too',
                body: 'This pot is anonymous. You can see the total, not who paid.',
              ),
            ),
          if (mine.isNotEmpty) ...[
            const SizedBox(height: 16),
            const Text('Your chip-ins'),
            for (final row in mine)
              Text(inr((row as Map)['amountPaise'] as num)),
            Text(
              anonymous
                  ? 'These stay on your screen. The receiver and organizer do not see them.'
                  : 'Other gifters cannot see this. The receiver can.',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
          if (_error.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 12), child: Text(_error)),
        ],
        ),
      ),
    );
  }

  Widget _gift(Map<String, dynamic> item, bool isHonoree, bool isOrganizer, bool signedIn, bool open) {
    final selected = item['status'] == 'SELECTED';
    final you = item['youSelected'] == true;
    final claimer = item['claimer'] as Map?;
    final label = you
        ? 'You are bringing this'
        : claimer != null
            ? 'Being brought by ${claimer['displayName']}'
            : 'Taken';
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if ((item['imageUrl'] as String?)?.isNotEmpty == true)
            Padding(
              padding: const EdgeInsets.only(right: 12),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(8),
                child: Image.network(
                  apiMediaUrl(AppConfig.apiBaseUrl, item['imageUrl'] as String),
                  width: 64,
                  height: 64,
                  fit: BoxFit.cover,
                  errorBuilder: (context, error, stackTrace) => const SizedBox(width: 64, height: 64),
                ),
              ),
            ),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(item['title'] as String, style: const TextStyle(fontWeight: FontWeight.w600)),
                if ((item['merchant'] as String?)?.isNotEmpty == true)
                  Text(item['merchant'] as String, style: Theme.of(context).textTheme.bodySmall),
                Text(inr(item['amountPaise'] as num)),
                if (selected)
                  TweenAnimationBuilder<double>(
                    tween: Tween(begin: MediaQuery.disableAnimationsOf(context) ? 1 : 0.86, end: 1),
                    duration: Duration(milliseconds: MediaQuery.disableAnimationsOf(context) ? 0 : 420),
                    curve: Curves.easeOutBack,
                    builder: (context, scale, child) => Transform.scale(scale: scale, alignment: Alignment.centerLeft, child: child),
                    child: Container(
                      margin: const EdgeInsets.only(top: 6),
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(color: const Color(0xFFDCEADF), borderRadius: BorderRadius.circular(20)),
                      child: Text(label, style: const TextStyle(fontSize: 12)),
                    ),
                  ),
              ],
            ),
          ),
          if (open && !isHonoree)
            selected
                ? (you || isOrganizer
                    ? TextButton(
                        onPressed: () => _act(() => context.read<ApiService>().postJson('/api/items/${item['id']}/release', {})),
                        child: const Text('Put back'),
                      )
                    : const SizedBox.shrink())
                : OutlinedButton(
                    onPressed: () {
                      if (!signedIn) {
                        context.push('/login');
                        return;
                      }
                      _act(() => context.read<ApiService>().postJson('/api/items/${item['id']}/claim', {}));
                    },
                    child: const Text("I'll take this"),
                  ),
        ],
      ),
    );
  }

  Future<void> _chip(Map occasion, List<Map<String, dynamic>> goals, bool anonymous, Map privacy) async {
    final amount = TextEditingController(text: '500');
    final note = TextEditingController();
    final ok = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder: (context) {
        return Padding(
          padding: EdgeInsets.fromLTRB(20, 16, 20, 20 + MediaQuery.of(context).viewInsets.bottom),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Chip in', style: Theme.of(context).textTheme.headlineMedium),
              const SizedBox(height: 8),
              _Banner(
                anonymous: anonymous,
                title: anonymous ? 'Anonymous pot' : 'Visible to the receiver',
                body: anonymous
                    ? 'Pay whatever you like. Nobody sees that it was you.'
                    : privacy['gifterLine'] as String,
              ),
              TextField(controller: amount, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Rupees')),
              TextField(controller: note, decoration: const InputDecoration(labelText: 'Note, optional')),
              const SizedBox(height: 8),
              FilledButton(
                onPressed: () => Navigator.pop(context, true),
                child: const Text('Pay'),
              ),
            ],
          ),
        );
      },
    );
    if (ok != true || !mounted) return;
    final rupees = num.tryParse(amount.text);
    if (rupees == null) return;
    final api = context.read<ApiService>();
    await _act(() async {
      final started = await api.postJson('/api/contributions', {
        'code': occasion['code'],
        'amountRupees': rupees,
        'note': note.text,
      });
      if (started['orderId'] == null) {
        throw StateError('Payments are not connected yet.');
      }
      throw StateError('Razorpay has the payment. Finish it on the website, then pull to refresh.');
    });
  }
}

class _Banner extends StatelessWidget {
  const _Banner({required this.anonymous, required this.title, required this.body, this.extra});

  final bool anonymous;
  final String title;
  final String body;
  final String? extra;

  @override
  Widget build(BuildContext context) {
    final ink = anonymous ? const Color(0xFFF6F1E8) : const Color(0xFF24382F);
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: anonymous ? const Color(0xFF2C3154) : const Color(0xFFDCEADF),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title.toUpperCase(), style: TextStyle(color: ink, fontSize: 11, letterSpacing: 1.2)),
          const SizedBox(height: 4),
          Text(body, style: TextStyle(color: ink, height: 1.4)),
          if (extra != null) ...[
            const SizedBox(height: 6),
            Text(extra!, style: TextStyle(color: ink, height: 1.4)),
          ],
        ],
      ),
    );
  }
}
