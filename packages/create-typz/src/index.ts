import process from 'node:process';
import { generateProject } from './project.js';

const args = process.argv.slice(2);

if (args.includes('-h') || args.includes('--help')) {
  console.log(`
Usage:
  $ npm create typz [project-name]
  $ npx create-typz [project-name]

Examples:
  $ npm create typz           Scaffold in the current directory
  $ npm create typz .         Scaffold in the current directory
  $ npm create typz my-app    Scaffold in ./my-app

Options:
  -f, --force    Scaffold even if the target directory is not empty
  -h, --help     Display this message
  -v, --version  Display version number
`);
  process.exit(0);
}

if (args.includes('-v') || args.includes('--version')) {
  console.log('create-typz/0.1.1');
  process.exit(0);
}

const force = args.includes('-f') || args.includes('--force');
const positionalArgs = args.filter((arg) => !arg.startsWith('-'));
const projectName = positionalArgs[0] || '.';

try {
  generateProject(projectName, { force });
} catch (err: any) {
  console.error(`\x1b[31m\n❌ ${err?.message || err}\n\x1b[0m`);
  process.exit(1);
}
