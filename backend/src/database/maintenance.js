import { access, cp, mkdir, readdir, rename, rmdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { backup, DatabaseSync } from 'node:sqlite'
import { dataDir, databaseFile, uploadsDir } from '../config.js'

function checkDatabase(filename) {
  const db = new DatabaseSync(filename, { readOnly: true })
  try {
    if (db.prepare('PRAGMA quick_check').get().quick_check !== 'ok' ||
        !db.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'orders'").get()) {
      throw new Error('Bản sao dữ liệu không hợp lệ.')
    }
  } finally { db.close() }
}

async function makeBackup(path) {
  const output = resolve(path ?? join(dataDir, 'backups', new Date().toISOString().replaceAll(':', '-')))
  await mkdir(dirname(output), { recursive: true })
  await mkdir(output, { mode: 0o700 })
  const snapshot = join(output, 'store.sqlite')
  const source = new DatabaseSync(databaseFile, { readOnly: true })
  try { await backup(source, snapshot) }
  finally { source.close() }
  const copy = new DatabaseSync(snapshot)
  try { copy.exec('DELETE FROM admin_sessions; PRAGMA journal_mode = DELETE;') }
  finally { copy.close() }
  checkDatabase(snapshot)
  await cp(uploadsDir, join(output, 'uploads'), { recursive: true, force: false, errorOnExist: true })
  await writeFile(join(output, '.complete'), '', { flag: 'wx' })
  console.log(output)
}

async function restoreBackup(path) {
  if (!path) throw new Error('Cần chỉ định thư mục chứa bản sao lưu.')
  const source = resolve(path)
  await access(join(source, '.complete'))
  const snapshot = join(source, 'store.sqlite')
  checkDatabase(snapshot)
  await mkdir(dataDir, { recursive: true })
  if ((await readdir(dataDir)).length) throw new Error('Chỉ khôi phục vào thư mục dữ liệu trống.')
  const staging = join(dataDir, '.restore')
  await mkdir(staging)
  await cp(join(source, 'uploads'), join(staging, 'uploads'), { recursive: true, force: false, errorOnExist: true })
  await cp(snapshot, join(staging, 'store.sqlite'), { force: false, errorOnExist: true })
  checkDatabase(join(staging, 'store.sqlite'))
  await rename(join(staging, 'uploads'), uploadsDir)
  await rename(join(staging, 'store.sqlite'), databaseFile)
  await rmdir(staging)
  console.log(dataDir)
}

const [operation, path] = process.argv.slice(2)
try {
  if (operation === 'backup') await makeBackup(path)
  else if (operation === 'restore') await restoreBackup(path)
  else throw new Error('Lệnh phải là backup hoặc restore.')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
