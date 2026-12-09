import { mkdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { databaseFile, uploadsDir } from '../config.js'
import { migrate } from './migrations.js'

mkdirSync(uploadsDir, { recursive: true })
export const db = new DatabaseSync(databaseFile)
db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')

export function transaction(operation) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = operation()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

migrate(db, transaction)
