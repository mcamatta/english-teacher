import { open, Database } from 'sqlite';
import sqlite3 from 'sqlite3';
import { mkdir } from 'fs/promises';
import path from 'path';

export async function openDatabase(dbPath: string): Promise<Database> {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    await mkdir(dir, { recursive: true });
  }

  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });

  await db.run('PRAGMA journal_mode=WAL');
  await db.run('PRAGMA foreign_keys=ON');

  return db;
}
