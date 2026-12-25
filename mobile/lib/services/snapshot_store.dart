import 'dart:convert';
import 'package:path/path.dart' as p;
import 'package:sqflite/sqflite.dart';

/// Recovery-only copy. The WebView store remains the source of truth.
class SnapshotStore {
  static const maxBytes = 48 * 1024 * 1024;
  Future<Database>? _database;
  Future<Database> get database => _database ??= _open();
  Future<Database> _open() async => openDatabase(
    p.join(await getDatabasesPath(), 'nadi_recovery.db'),
    version: 1,
    onCreate: (db, _) => db.execute(
      'CREATE TABLE snapshot(id INTEGER PRIMARY KEY CHECK(id=1), state TEXT NOT NULL, saved_at TEXT NOT NULL)'),
  );
  Future<void> _tail = Future.value();
  Future<void> save(String state) {
    if (utf8.encode(state).length > maxBytes) {
      return Future<void>.error(StateError('On-device data snapshot exceeds 48 MB.'));
    }
    final parsed = jsonDecode(state);
    if (parsed is! Map || !parsed.containsKey('prefs')) return Future.value();
    // Preserve submission order even when the previous write fails.
    _tail = _tail.catchError((Object _) {}).then((_) async {
      await (await database).insert('snapshot', {
        'id': 1, 'state': state, 'saved_at': DateTime.now().toUtc().toIso8601String(),
      }, conflictAlgorithm: ConflictAlgorithm.replace);
    });
    return _tail;
  }
  Future<Map<String, String>?> read() async {
    await _tail.catchError((Object _) {});
    final rows = await (await database).query('snapshot', where: 'id = 1');
    if (rows.isEmpty) return null;
    return {
      'state': rows.first['state'] as String,
      'saved_at': rows.first['saved_at'] as String,
    };
  }
}
