This project's versioning tracks Roosevelt's versioning. When some version numbers are skipped, it's because the generator was not updated for that version of Roosevelt.

## 0.34.5

- Added `--type` / `-t` to choose the type of app at the command line.
- Fixed the app name prompt hanging on names starting with a dash.
- Fixed extra app names and unknown options being silently ignored.
- Fixed piped answers after the first one being lost.
- Fixed `engines` allowing Node versions that the dependencies do not support.
- Updated dependencies.

## 0.34.4

- Added `--help` / `-h` and `--version` / `-v`.
- Fixed app names containing spaces being cut off at the first space.
- Fixed an older `generator-roosevelt` installed globally or in the current directory being run instead of the bundled one.
- Fixed ending the input (ctrl+d) before the questions are answered exiting successfully without making an app.
- Fixed app names starting with a dash starting the generator's interactive wizard instead of being refused.
- Fixed an invalid app type choice silently making an MPA instead of asking again.
- Fixed errors printing a raw stack trace instead of a short message.
- Updated dependencies.

## 0.30.0

- Added option to select which type of sample app to make.
- Updated dependencies.

## 0.2.3

- Dropped support for Node <16 and various other maintenance updates.
- Various dependencies updated.

## 0.2.2

- Now always uses latest version of generator-roosevelt.
- Various dependencies updated.

## 0.2.1

- Fixed npx issue.
- Various dependencies updated.

## 0.2.0

- Brought this project back from the dead. Now uses Yeoman-based `generator-roosevelt` under the hood to generate apps.

## 0.1.55 and below

[Here be dragons](https://en.wikipedia.org/wiki/Here_be_dragons)...
