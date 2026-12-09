import { execFile, spawn } from 'node:child_process'
import { once } from 'node:events'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const root = fileURLToPath(new URL('../', import.meta.url))
const exec = promisify(execFile)
const color = Boolean(process.stdout.isTTY && !process.env.NO_COLOR && process.env.TERM !== 'dumb')
const compose = ['compose', '--ansi', color ? 'auto' : 'never', '-f', 'compose.yaml']
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const engineArgs = ['info', '--format', '{{.OSType}} {{.ServerVersion}}']
const engineTimeout = 90_000
const healthTimeout = 16_000

const paint = (code, value) => color ? `\x1b[${code}m${value}\x1b[0m` : value
const step = (number, message) => console.log(`  ${paint('1;36', `[${number}/4]`)}  ${message}`)
const detail = message => console.log(`         ${message}`)

function heading(action) {
  console.log(`\n  ${paint('1;36', 'LÁ BEAUTY')}  ${paint('90', '│')}  ${action}\n`)
}

async function capture(docker, args, timeout = 8_000) {
  try {
    const { stdout } = await exec(docker, args, { cwd: root, timeout, windowsHide: true })
    return { ok: true, value: stdout.trim() }
  } catch (error) {
    return { ok: false, code: error.code, message: error.stderr?.trim() || error.message }
  }
}

async function run(docker, args, failure) {
  const child = spawn(docker, args, { cwd: root, stdio: 'inherit', windowsHide: true })
  const [code] = await once(child, 'close')
  if (code !== 0) throw new Error(failure)
}

async function findDocker() {
  const candidates = ['docker']
  if (process.platform === 'win32') {
    const { ProgramFiles, LOCALAPPDATA } = process.env
    if (ProgramFiles) candidates.push(join(ProgramFiles, 'Docker', 'Docker', 'resources', 'bin', 'docker.exe'))
    if (LOCALAPPDATA) candidates.push(join(LOCALAPPDATA, 'Programs', 'DockerDesktop', 'resources', 'bin', 'docker.exe'))
  }
  let failure
  for (const candidate of candidates) {
    const result = await capture(candidate, ['--version'])
    if (result.ok) return candidate
    if (result.code !== 'ENOENT') failure = result.message
  }
  throw new Error(failure
    ? 'Docker CLI chưa chạy được. ' + failure
    : 'Chưa tìm thấy Docker CLI. Hãy cài Docker Desktop hoặc đưa lệnh docker vào PATH.')
}

async function waitFor(check, timeout, interval) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const ready = await check()
    if (ready) return ready
    await sleep(Math.min(interval, Math.max(0, deadline - Date.now())))
  }
  return null
}

async function getEngine(docker, action) {
  let engine = await capture(docker, engineArgs)
  if (!engine.ok) {
    const supportsDesktop = process.platform === 'win32' || process.platform === 'darwin'
    if (action !== 'start' || !supportsDesktop) {
      throw new Error(`Docker Engine chưa phản hồi. Mở Docker rồi chạy lại.\n${engine.message}`)
    }
    detail('Đang mở Docker Desktop và chờ Docker Engine phản hồi…')
    const desktop = await capture(docker, ['desktop', 'start', '--detach'], 15_000)
    if (!desktop.ok) {
      throw new Error(`Chưa tự mở được Docker Desktop. Hãy mở ứng dụng rồi chạy lại.\n${desktop.message}`)
    }
    engine = await waitFor(async () => {
      const result = await capture(docker, engineArgs, 4_000)
      return result.ok ? result : null
    }, engineTimeout, 2_000)
    if (!engine) throw new Error('Docker Engine vẫn chưa sẵn sàng sau 90 giây. Mở Docker Desktop để xem trạng thái.')
  }
  const [os, version] = engine.value.split(/\s+/)
  if (os !== 'linux') throw new Error('Hãy chuyển Docker sang Linux containers để chạy image của Lá Beauty.')
  return version
}

async function storefrontUrl(docker) {
  const binding = await capture(docker, [...compose, 'port', 'frontend', '80'])
  if (!binding.ok) return null
  const address = binding.value.split(/\r?\n/)[0]
  const localAddress = address.replace(/^(?:0\.0\.0\.0|\[::\]|::):/, '127.0.0.1:')
  return new URL(`http://${localAddress}/`)
}

function showLinks(url) {
  console.log()
  for (const [label, path] of [['Cửa hàng', '/'], ['Quản trị', '/admin/'], ['API health', '/api/health']]) {
    console.log(`    ${label.padEnd(13)}  ${paint('36', new URL(path, url).href)}`)
  }
}

async function start(docker, startedAt, verbose) {
  step(2, 'Kiểm tra cấu hình Docker Compose')
  const config = await capture(docker, [...compose, 'config', '--quiet'])
  if (!config.ok) throw new Error(`Cấu hình Compose gặp lỗi.\n${config.message}`)

  step(3, 'Build và khởi động frontend, backend và SQLite')
  const up = [...compose, 'up', '--build', '-d', '--wait', '--wait-timeout', '120']
  if (!verbose) {
    detail('Lần đầu có thể mất vài phút để Docker tải image.')
    up.push('--quiet-build')
  }
  await run(docker, up,
    `Docker Compose khởi động chưa thành công. Xem chi tiết với ${npm} start -- --verbose. Nếu trùng cổng, kiểm tra WEB_PORT trong .env.`)

  step(4, 'Kiểm tra API qua địa chỉ đã mở trên máy')
  const url = await storefrontUrl(docker)
  if (!url) throw new Error(`Chưa xác định được cổng frontend. Xem trạng thái bằng ${npm} run status.`)
  const health = new URL('api/health', url)
  const ready = await waitFor(async () => {
    try {
      const response = await fetch(health, { signal: AbortSignal.timeout(2_000) })
      return response.ok && (await response.json()).status === 'ok'
    } catch { return false }
  }, healthTimeout, 1_000)
  if (!ready) {
    throw new Error(`Container đã chạy nhưng API chưa phản hồi tại ${health.href}. Xem log bằng ${npm} run logs.`)
  }

  const seconds = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format((performance.now() - startedAt) / 1_000)
  console.log(`\n  ${paint('1;32', 'SẴN SÀNG')}  ${paint('90', '│')}  Frontend, backend và SQLite · ${seconds} giây`)
  showLinks(url)
  console.log(`\n    ${npm} run status   Trạng thái\n    ${npm} run logs     Xem log\n    ${npm} stop         Dừng ứng dụng\n`)
}

async function main() {
  const [action = 'start', ...options] = process.argv.slice(2)
  const labels = { start: 'Khởi động bằng Docker', status: 'Trạng thái dịch vụ', logs: 'Log dịch vụ', stop: 'Dừng ứng dụng' }
  if (action === '--help' || options.includes('--help')) {
    heading('Lệnh terminal')
    console.log(`    ${npm} start                Khởi động\n    ${npm} start -- --verbose   Hiển thị log build chi tiết\n    ${npm} run status           Xem trạng thái\n    ${npm} run logs             Theo dõi log\n    ${npm} run logs -- --once   Xem log gần đây\n    ${npm} stop                 Dừng ứng dụng\n`)
    return
  }
  if (!Object.hasOwn(labels, action)) throw new Error(`Lệnh hợp lệ gồm ${Object.keys(labels).join(', ')}.`)
  const verbose = action === 'start' && options.length === 1 && options[0] === '--verbose'
  const recentLogs = action === 'logs' && options.length === 1 && options[0] === '--once'
  if (options.length && !recentLogs && !verbose) throw new Error(`Tham số chưa được hỗ trợ. Xem ${npm} start -- --help.`)
  const startedAt = performance.now()
  heading(labels[action])
  if (action === 'start') step(1, 'Kiểm tra Docker Engine')
  const docker = await findDocker()
  const engine = await getEngine(docker, action)
  if (action === 'start') {
    detail(`Docker Engine ${engine} · Linux containers`)
    await start(docker, startedAt, verbose)
  } else if (action === 'logs') {
    const args = [...compose, 'logs', '--tail', '80']
    if (!recentLogs) {
      console.log('  Theo dõi frontend và backend. Nhấn Ctrl+C để thoát chế độ xem log.\n')
      args.push('--follow')
    }
    await run(docker, args, 'Docker Compose chưa đọc được log.')
  } else if (action === 'stop') {
    await run(docker, [...compose, 'down'], 'Docker Compose chưa dừng được dự án.')
    console.log(`\n  ${paint('1;32', 'ĐÃ DỪNG')}  ${paint('90', '│')}  SQLite và ảnh nằm trong volume store-data.\n`)
  } else {
    await run(docker, [...compose, 'ps', '--all'], 'Docker Compose chưa đọc được trạng thái.')
    const url = await storefrontUrl(docker)
    if (url) showLinks(url)
    else console.log(`\n  Chạy ${npm} start để mở ứng dụng.`)
    console.log()
  }
}

main().catch(error => {
  console.error(`\n  ${paint('1;31', 'LỖI')}  ${error.message}\n`)
  process.exitCode = 1
})
