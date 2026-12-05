import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../format.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<Map<String, dynamic>> _rows = const [];
  String _error = '';
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final auth = context.read<AuthProvider>();
    if (!auth.signedIn) {
      setState(() {
        _rows = [
          {'code': 'raghav-farewell', 'title': "Raghav's farewell", 'honoreeName': 'Raghav', 'potPrivacy': 'NAMED', 'totalPaise': 150000},
          {'code': 'aanya-thailand', 'title': 'Pitch in for Thailand', 'honoreeName': 'Aanya', 'potPrivacy': 'ANONYMOUS', 'totalPaise': 350000},
        ];
        _loading = false;
      });
      return;
    }
    try {
      final data = await context.read<ApiService>().getJson('/api/occasions');
      final list = (data['occasions'] as List).map((row) => Map<String, dynamic>.from(row as Map)).toList();
      setState(() {
        _rows = list;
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

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Pitch'),
        actions: [
          TextButton(
            onPressed: () => auth.signedIn ? context.push('/me') : context.push('/login'),
            child: Text(auth.signedIn ? (auth.user?['displayName'] as String? ?? 'You').split(' ').first : 'Sign in'),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
                children: [
                  Text(auth.signedIn ? 'Yours' : 'Open a sample', style: Theme.of(context).textTheme.headlineMedium),
                  if (_error.isNotEmpty) Text(_error),
                  if (_rows.isEmpty) const Padding(padding: EdgeInsets.only(top: 16), child: Text('No occasions yet.')),
                  for (final row in _rows)
                    InkWell(
                      onTap: () => context.push('/o/${row['code']}'),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(row['title'] as String, style: Theme.of(context).textTheme.titleLarge),
                                  Text(
                                    'For ${row['honoreeName']} · ${row['potPrivacy'] == 'ANONYMOUS' ? 'Anonymous pot' : 'Visible to the receiver'}',
                                    style: Theme.of(context).textTheme.bodySmall,
                                  ),
                                ],
                              ),
                            ),
                            Text(inr((row['totalPaise'] as num?) ?? 0)),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
            ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => auth.signedIn ? context.push('/new') : context.push('/login'),
        label: const Text('New occasion'),
      ),
    );
  }
}
