#!/usr/bin/env node
const appTypes = [
  { label: 'MPA — multi-page app (recommended for most apps)', install: '--standard-mpa-install' },
  { label: 'Static site generator (easiest to use, but fewer features available)', install: '--standard-static-install' },
  { label: 'SPA — single page app (advanced users only)', install: '--standard-spa-install' }
]
const defaultName = 'my-roosevelt-sample-app'

const usage = `Usage: mkroosevelt [app-name]

Creates a new Roosevelt app in a directory called app-name.
With no app-name, asks for a name and the type of app to make.

Options:
  -h, --help     show this message
  -v, --version  show the mkroosevelt version`

// refuses names starting with a dash, which the generator would read as options
function checkName (name) {
  if (name.startsWith('-')) throw new Error(`"${name}" is not a valid app name: it cannot start with a dash.\n\n${usage}`)
}

async function main () {
  const args = process.argv.slice(2)

  if (args.includes('-h') || args.includes('--help')) {
    console.log(usage)
    return
  }
  if (args.includes('-v') || args.includes('--version')) {
    console.log(require('./package.json').version)
    return
  }

  let chosenDirectoryName = args[0]
  let chosenAppType = appTypes[0]

  // skips the questions when a directory name is given at the command line
  if (chosenDirectoryName) {
    checkName(chosenDirectoryName)
  } else {
    // asks for the app name and type
    const readline = require('node:readline/promises')
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout })

    // exits with an error if the input ends (ctrl+d) before the questions are answered
    let finished = false
    rl.on('close', () => {
      if (finished) return
      console.error('\nCancelled: no app was created.')
      process.exit(1)
    })

    const name = await rl.question(`What would you like to name your Roosevelt app? (${defaultName}) `)
    chosenDirectoryName = name.trim() || defaultName
    checkName(chosenDirectoryName)

    console.log('\nWhich type of app do you want?')
    for (const [index, type] of appTypes.entries()) console.log(`  ${index + 1}) ${type.label}`)
    chosenAppType = undefined
    while (!chosenAppType) {
      const choice = (await rl.question(`Enter a number from 1 to ${appTypes.length} (1): `)).trim()
      if (!choice) chosenAppType = appTypes[0]
      else if (/^\d+$/.test(choice)) chosenAppType = appTypes[Number(choice) - 1]
      if (!chosenAppType) console.log(`"${choice}" is not a valid choice.`)
    }

    finished = true
    rl.close()
  }

  const { default: YeomanEnvironment } = await import('yeoman-environment')
  const env = new YeomanEnvironment()

  // uses the bundled generator-roosevelt, never a copy installed globally or in the current directory
  env.register(require.resolve('generator-roosevelt/generators/app'), { namespace: 'roosevelt' })

  // passes an array so yeoman keeps names containing spaces whole
  await env.run(['roosevelt', chosenAppType.install, chosenDirectoryName])
}

main().catch(err => {
  console.error(err.message)
  process.exitCode = 1
})
