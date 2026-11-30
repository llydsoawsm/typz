import fs from 'node:fs';
import path from 'node:path';
import {
  bootstrapAppTemplate,
  routesTemplate,
  baseControllerTemplate,
  databaseIndexTemplate,
  gitignoreTemplate,
  envExampleTemplate,
  readmeTemplate,
} from './starter-templates.js';

export interface ProjectOptions {
  template?: string;
  force?: boolean;
  cwd?: string;
}

const IGNORED_EXISTING_ENTRIES = new Set(['.git', '.DS_Store', 'Thumbs.db']);

const cyan = (text: string) => `\x1b[36m${text}\x1b[0m`;
const green = (text: string) => `\x1b[32m${text}\x1b[0m`;
const bold = (text: string) => `\x1b[1m${text}\x1b[0m`;

export function toValidPackageName(name: string): string {
  const sanitized = name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/^[._]+/, '')
    .replace(/[^a-z0-9-~_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return sanitized || 'typz-app';
}

export function generateProject(projectName?: string, options: ProjectOptions = {}) {
  const cwd = options.cwd ? path.resolve(options.cwd) : process.cwd();
  const rawName = projectName?.trim() || '.';
  const targetDir = path.resolve(cwd, rawName);
  const isCurrentDir = targetDir === cwd;
  const folderLabel = path.basename(targetDir);
  const packageName = toValidPackageName(folderLabel);

  if (fs.existsSync(targetDir) && !options.force) {
    const existingEntries = fs
      .readdirSync(targetDir)
      .filter((entry) => !IGNORED_EXISTING_ENTRIES.has(entry));

    if (existingEntries.length > 0) {
      const dirDesc = isCurrentDir ? 'Current directory' : `Directory "${rawName}"`;
      throw new Error(
        `Error: ${dirDesc} is not empty. Use --force to scaffold here anyway.`
      );
    }
  }

  console.log(cyan(`\n⚡ Scaffolding a new Typz application in ${bold(targetDir)}...\n`));

  const dirs = [
    path.join('app', 'Http', 'Controllers'),
    path.join('app', 'Http', 'Middleware'),
    path.join('app', 'Http', 'Requests'),
    'bootstrap',
    path.join('database', 'models'),
    'routes',
  ];

  for (const dir of dirs) {
    fs.mkdirSync(path.join(targetDir, dir), { recursive: true });
  }

  // Keep empty Laravel-style directories tracked in git
  const gitkeepDirs = [
    path.join('app', 'Http', 'Middleware'),
    path.join('app', 'Http', 'Requests'),
    path.join('database', 'models'),
  ];
  for (const dir of gitkeepDirs) {
    fs.writeFileSync(path.join(targetDir, dir, '.gitkeep'), '', 'utf-8');
  }

  // 1. package.json
  const packageJson = {
    name: packageName,
    version: '0.1.0',
    private: true,
    type: 'module',
    scripts: {
      dev: 'typz dev',
      routes: 'typz routes:list',
      build: 'tsc',
      start: 'node dist/bootstrap/app.js',
    },
    dependencies: {
      '@libsql/client': '^0.14.0',
      '@llydsoawsm/core': '^0.1.0',
      '@llydsoawsm/typz': '^0.1.1',
      'drizzle-orm': '^0.33.0',
      hono: '^4.5.8',
      zod: '^3.23.8',
    },
    devDependencies: {
      '@types/node': '^20.14.12',
      tsx: '^4.19.0',
      typescript: '^5.5.4',
    },
  };
  fs.writeFileSync(
    path.join(targetDir, 'package.json'),
    JSON.stringify(packageJson, null, 2) + '\n',
    'utf-8'
  );

  // 2. tsconfig.json
  const tsConfig = {
    compilerOptions: {
      target: 'ES2022',
      module: 'NodeNext',
      moduleResolution: 'NodeNext',
      esModuleInterop: true,
      strict: true,
      skipLibCheck: true,
      rootDir: '.',
      outDir: 'dist',
    },
    include: ['app/**/*', 'bootstrap/**/*', 'database/**/*', 'routes/**/*'],
  };
  fs.writeFileSync(
    path.join(targetDir, 'tsconfig.json'),
    JSON.stringify(tsConfig, null, 2) + '\n',
    'utf-8'
  );

  // 3. bootstrap/app.ts
  fs.writeFileSync(path.join(targetDir, 'bootstrap', 'app.ts'), bootstrapAppTemplate, 'utf-8');

  // 4. routes/api.ts
  fs.writeFileSync(path.join(targetDir, 'routes', 'api.ts'), routesTemplate, 'utf-8');

  // 5. app/Http/Controllers/Controller.ts
  fs.writeFileSync(
    path.join(targetDir, 'app', 'Http', 'Controllers', 'Controller.ts'),
    baseControllerTemplate,
    'utf-8'
  );

  // 6. database/index.ts
  fs.writeFileSync(path.join(targetDir, 'database', 'index.ts'), databaseIndexTemplate, 'utf-8');

  // 7. .gitignore
  fs.writeFileSync(path.join(targetDir, '.gitignore'), gitignoreTemplate, 'utf-8');

  // 8. .env & .env.example
  fs.writeFileSync(path.join(targetDir, '.env.example'), envExampleTemplate, 'utf-8');
  fs.writeFileSync(path.join(targetDir, '.env'), envExampleTemplate, 'utf-8');

  // 9. README.md
  fs.writeFileSync(path.join(targetDir, 'README.md'), readmeTemplate(folderLabel), 'utf-8');

  const locationDisplay = isCurrentDir ? 'current directory' : `${rawName}/`;
  console.log(green(`✔ Created Laravel-style directory structure in ${locationDisplay}`));
  console.log(green(`✔ Created configuration files (package.json, tsconfig.json, .env)`));
  console.log(green(`✔ Created application entry & routes (bootstrap/app.ts, routes/api.ts)`));
  console.log(green(`✔ Created base controller & database setup (app/Http/Controllers/Controller.ts, database/index.ts)`));
  console.log(bold(green('\n🎉 Typz application ready!\n')));
  console.log(bold('Next steps:'));
  if (!isCurrentDir) {
    console.log(cyan(`  cd ${rawName}`));
  }
  console.log(cyan(`  npm install   (or pnpm install)`));
  console.log(cyan(`  npm run dev   (or pnpm dev)\n`));
}
