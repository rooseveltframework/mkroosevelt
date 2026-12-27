const { describe, it, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert')
const { spawn } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const script = path.join(__dirname, '..', 'mkroosevelt.js')
const { version } = require('../package.json')

// the temporary directory each test generates into
let cwd

// answers the prompts in order as they appear, or sends all of the input at once, and resolves with the exit code and output
function generate (args, replies = [], { input } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], { cwd, timeout: 30000 }) // stops a run that is still waiting on a prompt after 30 seconds
    let remaining = [...replies]
    let stdout = ''
    let stderr = ''

    child.stdout.on('data', data => {
      stdout += data
      if (!remaining.length) return
      if (data.toString().includes(remaining[0].when)) {
        const [{ answer }] = remaining
        remaining = remaining.slice(1)
        child.stdin.write(answer)
      }
    })
    child.stderr.on('data', data => { stderr += data })
    if (input !== undefined) child.stdin.end(input)

    child.on('error', reject)
    child.on('close', code => resolve({ code, stdout, stderr }))
  })
}

const nameQuestion = (answer = '\n') => ({ when: 'What would you like to name your Roosevelt app', answer })
const typeQuestion = answer => ({ when: 'Which type of app do you want?', answer })

function assertSucceeded (result) {
  assert.strictEqual(result.code, 0, `mkroosevelt exited with code ${result.code}:\n${result.stdout}${result.stderr}`)
}

function assertRefused (result, message) {
  assert.strictEqual(result.code, 1)
  assert.match(result.stderr, message)
  assert.deepStrictEqual(fs.readdirSync(cwd), [])
}

function assertGenerated (dir, files) {
  for (const file of files) {
    assert.ok(fs.existsSync(path.join(cwd, dir, file)), `${path.join(dir, file)} should have been generated`)
  }
}

describe('Create Roosevelt app', () => {
  beforeEach(() => {
    cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'mkroosevelt-test-'))
  })

  afterEach(() => {
    fs.rmSync(cwd, { recursive: true, force: true })
  })

  it('should answer prompts and select MPA', async () => {
    assertSucceeded(await generate([], [nameQuestion(), typeQuestion('\n')]))

    assertGenerated('my-roosevelt-sample-app', ['.gitignore', 'app.js', 'mvc'])
  })

  it('should answer prompts and select static site', async () => {
    assertSucceeded(await generate([], [nameQuestion(), typeQuestion('2\n')]))

    assertGenerated('my-roosevelt-sample-app', ['statics/pages/index.js'])
  })

  it('should answer prompts and select SPA', async () => {
    assertSucceeded(await generate([], [nameQuestion(), typeQuestion('3\n')]))

    assertGenerated('my-roosevelt-sample-app', ['mvc/models/getRandomNumber.js'])
  })

  it('should ask again when the app type choice is not valid', async () => {
    const result = await generate([], [nameQuestion(), typeQuestion('4\n'), { when: 'is not a valid choice', answer: '3\n' }])

    assertSucceeded(result)
    assert.match(result.stdout, /"4" is not a valid choice/)
    assertGenerated('my-roosevelt-sample-app', ['mvc/models/getRandomNumber.js'])
  })

  it('should ask again when a name typed at the prompt starts with a dash', async () => {
    const result = await generate([], [nameQuestion('-foo\n'), { when: 'cannot start with a dash', answer: 'blah\n' }, typeQuestion('\n')])

    assertSucceeded(result)
    assert.match(result.stdout, /"-foo" is not a valid app name/)
    assert.deepStrictEqual(fs.readdirSync(cwd), ['blah'])
  })

  it('should accept answers that are all sent at once', async () => {
    assertSucceeded(await generate([], [], { input: 'blah\n2\n' }))

    assertGenerated('blah', ['statics/pages/index.js'])
  })

  it('should keep a name typed at the prompt whole when it contains spaces', async () => {
    assertSucceeded(await generate([], [nameQuestion('My Cool App\n'), typeQuestion('\n')]))

    assertGenerated('My Cool App', ['.gitignore', 'app.js', 'mvc'])
  })

  it('should not prompt when given a directory name at the command line', async () => {
    assertSucceeded(await generate(['blah']))

    assertGenerated('blah', ['.gitignore', 'app.js', 'mvc'])
  })

  it('should keep a name given at the command line whole when it contains spaces', async () => {
    assertSucceeded(await generate(['My Cool App']))

    assertGenerated('My Cool App', ['.gitignore', 'app.js', 'mvc'])
    const pkg = JSON.parse(fs.readFileSync(path.join(cwd, 'My Cool App', 'package.json')))
    assert.strictEqual(pkg.name, 'my-cool-app')
  })

  it('should make the type of app given with --type and -t', async () => {
    assertSucceeded(await generate(['mpa-app', '--type', 'mpa']))
    assertSucceeded(await generate(['static-app', '--type=static']))
    assertSucceeded(await generate(['-t', 'SPA', 'spa-app']))

    assertGenerated('mpa-app', ['app.js', 'mvc'])
    assertGenerated('static-app', ['statics/pages/index.js'])
    assertGenerated('spa-app', ['mvc/models/getRandomNumber.js'])
  })

  it('should only ask for a name when given --type without one', async () => {
    const result = await generate(['--type', 'static'], [nameQuestion('blah\n')])

    assertSucceeded(result)
    assert.doesNotMatch(result.stdout, /Which type of app do you want/)
    assertGenerated('blah', ['statics/pages/index.js'])
  })

  it('should refuse an app type that does not exist', async () => {
    assertRefused(await generate(['blah', '--type', 'foo']), /"foo" is not a valid app type/)
    assertRefused(await generate(['blah', '--type']), /argument missing/)
  })

  it('should refuse more than one app name', async () => {
    assertRefused(await generate(['My', 'Cool', 'App']), /needs quotes around it: "My Cool App"/)
  })

  it('should refuse an unknown option', async () => {
    assertRefused(await generate(['blah', '--spa']), /Unknown option '--spa'\n/)
  })

  it('should print usage for --help and -h without generating anything', async () => {
    for (const flag of ['--help', '-h']) {
      const result = await generate([flag])

      assertSucceeded(result)
      assert.match(result.stdout, /Usage: mkroosevelt/)
      assert.deepStrictEqual(fs.readdirSync(cwd), [])
    }
  })

  it('should print the version for --version and -v without generating anything', async () => {
    for (const flag of ['--version', '-v']) {
      const result = await generate([flag])

      assertSucceeded(result)
      assert.strictEqual(result.stdout.trim(), version)
      assert.deepStrictEqual(fs.readdirSync(cwd), [])
    }
  })

  it('should refuse an app name that starts with a dash', async () => {
    assertRefused(await generate(['--', '--foo']), /cannot start with a dash/)
  })

  it('should exit with an error when the input ends before the questions are answered', async () => {
    assertRefused(await generate([], [], { input: '' }), /Cancelled: no app was created/)
    assertRefused(await generate([], [], { input: 'blah\n' }), /Cancelled: no app was created/)
  })
})
