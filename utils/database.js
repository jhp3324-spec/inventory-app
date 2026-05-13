import * as SQLite from 'expo-sqlite';

let db;

export async function getDatabase() {
  if (!db) {
    db = await SQLite.openDatabaseAsync('inventory.db');
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS inventory (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        item_name TEXT NOT NULL,
        quantity TEXT,
        unit TEXT,
        notes TEXT,
        raw_text TEXT,
        photo_uri TEXT,
        created_at TEXT DEFAULT (datetime('now', 'localtime'))
      );
    `);
  }
  return db;
}

export async function getAllItems(searchQuery = '') {
  const database = await getDatabase();
  if (searchQuery) {
    return await database.getAllAsync(
      `SELECT * FROM inventory WHERE item_name LIKE ? OR notes LIKE ? ORDER BY created_at DESC`,
      [`%${searchQuery}%`, `%${searchQuery}%`]
    );
  }
  return await database.getAllAsync('SELECT * FROM inventory ORDER BY created_at DESC');
}

export async function getItemById(id) {
  const database = await getDatabase();
  return await database.getFirstAsync('SELECT * FROM inventory WHERE id = ?', [id]);
}

export async function insertItem(item) {
  const database = await getDatabase();
  const result = await database.runAsync(
    `INSERT INTO inventory (item_name, quantity, unit, notes, raw_text, photo_uri) VALUES (?, ?, ?, ?, ?, ?)`,
    [item.item_name, item.quantity, item.unit, item.notes, item.raw_text, item.photo_uri]
  );
  return result.lastInsertRowId;
}

export async function updateItem(id, item) {
  const database = await getDatabase();
  await database.runAsync(
    `UPDATE inventory SET item_name=?, quantity=?, unit=?, notes=? WHERE id=?`,
    [item.item_name, item.quantity, item.unit, item.notes, id]
  );
}

export async function deleteItem(id) {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM inventory WHERE id = ?', [id]);
}
