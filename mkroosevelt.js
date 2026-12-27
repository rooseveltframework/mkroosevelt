#!/usr/bin/env node
const { parseArgs } = require('node:util')

const appTypes = [
  { name: 'mpa', label: 'MPA — multi-page app (recommended for most apps)', install: '--standard-mpa-install' },
  { name: 'static', label: 'Static site generator (easiest to use, but fewer features available)', install: '--standard-static-install' },
  { name: 'spa', label: 'SPA — single page app (advanced users only)', install: '--standard-spa-install' }
]
const defaultName = 'my-roosevelt-sample-app'

const usage = `Usage: mkroosevelt [app-name] [options]

Creates a new Roosevelt app in a directory called app-name.
With no app-name, asks for a name and the type of app to make.

Options:
  -t, --type <type>  type of app to make: mpa, static, or spa (default: mpa)
  -h, --help         show this message
  -v, --version      show the mkroosevelt version`

// creates an error that shows the usage after its message
function usageError (message) {
  return new Error(`${message}\n\n${usage}`)
}

// reads the app name and options given at the command line
function readCommandLine () {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        type: { type: 'string', short: 't' },
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' }
      }
    })
  } catch (err) {
    throw usageError(err.message.split('. ')[0]) // the first sentence says what is wrong
  }
}

// describes what is wrong with an app name, if anything. the generator reads names starting with a dash as options
function findNameProblem (name) {
  if (name.startsWith('-')) return `"${name}" is not a valid app name: it cannot start with a dash.`
}

// asks for the app name, and for the app type if it is not already chosen
async function askQuestions (chosenAppType) {
  const readline = require('node:readline')
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  const lines = rl[Symbol.asyncIterator]()

  // resolves with the next line of input, or fails if the input has ended (ctrl+d)
  async function ask (question) {
    rl.setPrompt(question)
    rl.prompt()
    const { value, done } = await lines.next()
    if (done) throw new Error('\nCancelled: no app was created.')
    return value.trim()
  }

  try {
    let chosenDirectoryName
    while (!chosenDirectoryName) {
      const name = await ask(`What would you like to name your Roosevelt app? (${defaultName}) `) || defaultName
      const problem = findNameProblem(name)
      if (problem) console.log(problem)
      else chosenDirectoryName = name
    }

    if (!chosenAppType) {
      console.log('\nWhich type of app do you want?')
      for (const [index, type] of appTypes.entries()) console.log(`  ${index + 1}) ${type.label}`)
    }
    while (!chosenAppType) {
      const choice = await ask(`Enter a number from 1 to ${appTypes.length} (1): `)
      if (!choice) chosenAppType = appTypes[0]
      else if (/^\d+$/.test(choice)) chosenAppType = appTypes[Number(choice) - 1]
      if (!chosenAppType) console.log(`"${choice}" is not a valid choice.`)
    }

    return { chosenDirectoryName, chosenAppType }
  } finally {
    rl.close()
  }
}

async function main () {
  const { values: options, positionals } = readCommandLine()

  if (options.help) {
    console.log(usage)
    return
  }
  if (options.version) {
    console.log(require('./package.json').version)
    return
  }

  if (positionals.length > 1) throw usageError(`Only one app name can be given. A name that contains spaces needs quotes around it: "${positionals.join(' ')}"`)

  let [chosenDirectoryName] = positionals
  let chosenAppType

  if (options.type !== undefined) {
    chosenAppType = appTypes.find(({ name }) => name === options.type.toLowerCase())
    if (!chosenAppType) throw usageError(`"${options.type}" is not a valid app type: it must be mpa, static, or spa.`)
  }

  // skips the questions when a directory name is given at the command line
  if (chosenDirectoryName) {
    const problem = findNameProblem(chosenDirectoryName)
    if (problem) throw usageError(problem)
    chosenAppType ??= appTypes[0]
  } else {
    ({ chosenDirectoryName, chosenAppType } = await askQuestions(chosenAppType))
  }

  const { default: YeomanEnvironment } = await import('yeoman-environment')
  const env = new YeomanEnvironment()

  // uses the bundled generator-roosevelt
  env.register(require.resolve('generator-roosevelt/generators/app'), { namespace: 'roosevelt' })

  // passes an array so yeoman keeps names containing spaces whole
  await env.run(['roosevelt', chosenAppType.install, chosenDirectoryName])
}

main().catch(err => {
  console.error(err.message)
  process.exitCode = 1
})
