/**
 * `npm run dev`: starts Accountable (RUN-1).
 *
 * It checks Node and uv, installs any missing packages, starts the backend and the frontend, waits
 * until both answer, and opens the browser. Ctrl+C stops both.
 *
 *   --no-open  don't open the browser
 *   --fresh    delete the database first, for the tests. Refused for the default database
 *
 * Settings: ACCOUNTABLE_WEB_PORT (5173), ACCOUNTABLE_API_PORT (8000), and those in backend/settings.py.
 *
 * Until the packages are installed there is no node_modules, so this file imports only Node's own
 * modules at the top.
 */

import { spawn, spawnSync } from 'node:child_process'
import { existsSync, rmSync, statSync, utimesSync } from 'node:fs'
import { connect } from 'node:net'
import { dirname, join, resolve } from 'node:path'
import { Writable } from 'node:stream'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const DEFAULT_DB = join(ROOT, 'data', 'accountable.db')
const WEB_PORT = Number(process.env.ACCOUNTABLE_WEB_PORT || 5173)
const API_PORT = Number(process.env.ACCOUNTABLE_API_PORT || 8000)
const SETUP = 'docs/STATUS.md says how to install what Accountable needs.'
const READY_WITHIN_MS = 60_000

const args = new Set(process.argv.slice(2))
process.chdir(ROOT)

function stop(message) {
  console.error(`\n${message}\n`)
  process.exit(1)
}

function checkTools() {
  if (Number(process.versions.node.split('.')[0]) < 24) {
    stop(`Accountable needs Node.js 24 or later, and this is ${process.versions.node}. Get it from nodejs.org.\n${SETUP}`)
  }
  if (spawnSync('uv', ['--version']).status !== 0) {
    const install =
      process.platform === 'win32'
        ? 'powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"'
        : 'curl -LsSf https://astral.sh/uv/install.sh | sh'
    stop(`Accountable needs uv, which runs its Python backend. Install it with:\n\n  ${install}\n\nThen open a new terminal. ${SETUP}`)
  }
}

/** Runs a command to its end, showing what it prints. */
function run(command, failure) {
  // A shell finds npm on Windows, where it is npm.cmd.
  if (spawnSync(command, { shell: true, stdio: 'inherit' }).status !== 0) stop(failure)
}

function install() {
  // npm writes this file at the end of every install.
  const installed = join('node_modules', '.package-lock.json')
  const changed = !existsSync(installed) || statSync(installed).mtimeMs < statSync('package-lock.json').mtimeMs
  if (changed) {
    console.log('Installing the npm packages...')
    run('npm install --no-audit --no-fund', "npm couldn't install the packages. Its message is above.")
    // npm leaves the file alone when there was nothing to install, which would repeat this every time.
    const now = new Date()
    utimesSync(installed, now, now)
  }
  const quiet = existsSync('.venv') ? ' --quiet' : ''
  if (!quiet) console.log('Installing Python and its packages...')
  run(`uv sync${quiet}`, "uv couldn't install the Python packages. Its message is above.")
}

function isBusy(port, host) {
  return new Promise((done) => {
    const socket = connect({ port, host, timeout: 1000 })
    const finish = (busy) => {
      socket.destroy()
      done(busy)
    }
    socket.once('connect', () => finish(true))
    socket.once('timeout', () => finish(false))
    socket.once('error', () => finish(false))
  })
}

async function checkPorts() {
  for (const [port, setting] of [
    [API_PORT, 'ACCOUNTABLE_API_PORT'],
    [WEB_PORT, 'ACCOUNTABLE_WEB_PORT'],
  ]) {
    if ((await isBusy(port, '127.0.0.1')) || (await isBusy(port, '::1'))) {
      stop(
        `Port ${port} is already in use. Accountable may be running in another window: close it there with Ctrl+C.\n` +
          `If another program uses the port, set ${setting} to a free one.`,
      )
    }
  }
}

function deleteDatabase() {
  const database = resolve(process.env.ACCOUNTABLE_DB || DEFAULT_DB)
  if (database.toLowerCase() === DEFAULT_DB.toLowerCase()) {
    stop('--fresh deletes the database, so it needs ACCOUNTABLE_DB set to another file than the default.')
  }
  for (const suffix of ['', '-journal', '-wal', '-shm']) rmSync(database + suffix, { force: true })
}

async function answers(url) {
  try {
    return (await fetch(url)).ok
  } catch {
    return false
  }
}

function openBrowser(url) {
  const [command, ...rest] =
    process.platform === 'win32'
      ? ['cmd', '/c', 'start', '', url]
      : [process.platform === 'darwin' ? 'open' : 'xdg-open', url]
  // With no browser to open, the address printed above is enough.
  spawn(command, rest, { stdio: 'ignore', detached: true }).on('error', () => {}).unref()
}

async function start() {
  const { concurrently } = await import('concurrently')

  let interrupted = false
  process.once('SIGINT', () => (interrupted = true))
  // After Ctrl+C the servers report that they were cut short, which reads like a failure.
  const outputStream = new Writable({
    write: (text, _encoding, done) => (interrupted ? done() : process.stdout.write(text, done)),
  })

  const { commands, result } = concurrently(
    [
      {
        name: 'backend',
        command: `uv run uvicorn backend.main:app --host 127.0.0.1 --port ${API_PORT} --log-level warning`,
      },
      { name: 'frontend', command: 'npm run dev --silent --workspace frontend -- --logLevel warn' },
    ],
    { killOthersOn: ['failure', 'success'], prefixColors: ['cyan', 'green'], cwd: ROOT, outputStream },
  )

  let running = true
  const ended = result
    .then(() => 0, () => 1)
    .finally(() => (running = false))

  const deadline = Date.now() + READY_WITHIN_MS
  const waitingFor = [`http://127.0.0.1:${API_PORT}/api/health`, `http://127.0.0.1:${WEB_PORT}/`]
  while (running && waitingFor.length > 0) {
    if (await answers(waitingFor[0])) {
      waitingFor.shift()
    } else if (Date.now() > deadline) {
      commands.forEach((command) => command.kill())
      await ended
      stop("Accountable didn't start within a minute. Its messages are above.")
    } else {
      await sleep(200)
    }
  }

  if (running) {
    const url = `http://localhost:${WEB_PORT}`
    console.log(`\nAccountable is running at ${url}\nPress Ctrl+C to stop it.\n`)
    if (!args.has('--no-open')) openBrowser(url)
  }

  // concurrently stops the other server when one ends, and both on Ctrl+C.
  const code = await ended
  if (interrupted) console.log('\nAccountable has stopped.')
  process.exit(interrupted ? 0 : code)
}

checkTools()
install()
await checkPorts()
if (args.has('--fresh')) deleteDatabase()
await start()
