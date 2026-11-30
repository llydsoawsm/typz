import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  controllerTemplate,
  formRequestTemplate,
  modelTemplate,
  middlewareTemplate,
} from '../src/generators/templates.js';
import {
  generateProject as cliGenerateProject,
  toValidPackageName,
} from '../src/generators/project.js';
import {
  generateProject as createTypzGenerateProject,
} from '../../create-typz/src/project.js';

const tempDirs: string[] = [];

function createTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function listFilesRecursive(dir: string, baseDir = dir): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(fullPath, baseDir));
    } else {
      results.push(path.relative(baseDir, fullPath).replace(/\\/g, '/'));
    }
  }
  return results.sort();
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('typz CLI Generators', () => {
  it('generates standard Controller template', () => {
    const code = controllerTemplate('UserController', false);
    expect(code).toContain('export class UserController extends Controller');
    expect(code).toContain('async index(req: TypzRequest)');
  });

  it('generates resource CRUD Controller template', () => {
    const code = controllerTemplate('TaskController', true);
    expect(code).toContain('export class TaskController extends Controller');
    expect(code).toContain('async index(req: TypzRequest)');
    expect(code).toContain('async store(req: TypzRequest)');
    expect(code).toContain('async show(req: TypzRequest)');
    expect(code).toContain('async update(req: TypzRequest)');
    expect(code).toContain('async destroy(req: TypzRequest)');
  });

  it('generates FormRequest template', () => {
    const code = formRequestTemplate('StoreUserRequest');
    expect(code).toContain('export class StoreUserRequest extends FormRequest');
    expect(code).toContain('authorize(): boolean');
    expect(code).toContain('rules(): z.ZodTypeAny');
  });

  it('generates Drizzle Model schema template', () => {
    const code = modelTemplate('Product');
    expect(code).toContain("sqliteTable('products'");
    expect(code).toContain('id: integer');
    expect(code).toContain('name: text');
  });

  it('generates Middleware template', () => {
    const code = middlewareTemplate('EnsureAuth');
    expect(code).toContain('export function EnsureAuth(): TypzMiddleware');
    expect(code).toContain('await next()');
  });
});

describe('Project Scaffolding (create-typz & typz new)', () => {
  const expectedFiles = [
    '.env',
    '.env.example',
    '.gitignore',
    'README.md',
    'app/Http/Controllers/Controller.ts',
    'app/Http/Middleware/.gitkeep',
    'app/Http/Requests/.gitkeep',
    'bootstrap/app.ts',
    'database/index.ts',
    'database/models/.gitkeep',
    'package.json',
    'routes/api.ts',
    'tsconfig.json',
  ];

  it('sanitizes folder names into valid npm package names', () => {
    expect(toValidPackageName('My Cool API')).toBe('my-cool-api');
    expect(toValidPackageName('...demo_app')).toBe('demo_app');
    expect(toValidPackageName('   ')).toBe('typz-app');
  });

  it('scaffolds a minimal Laravel-style structure without src/ in a named subfolder', () => {
    const root = createTempDir('typz-named-');
    createTypzGenerateProject('my-api', { cwd: root });

    const projectDir = path.join(root, 'my-api');
    const files = listFilesRecursive(projectDir);

    expect(files).toEqual(expectedFiles);
    expect(fs.existsSync(path.join(projectDir, 'src'))).toBe(false);
    expect(fs.existsSync(path.join(projectDir, 'node_modules'))).toBe(false);
    expect(fs.existsSync(path.join(projectDir, 'packages'))).toBe(false);

    const pkg = JSON.parse(fs.readFileSync(path.join(projectDir, 'package.json'), 'utf-8'));
    expect(pkg.name).toBe('my-api');
    expect(pkg.scripts.dev).toBe('typz dev');
    expect(pkg.scripts.start).toBe('node dist/bootstrap/app.js');

    const tsconfig = JSON.parse(fs.readFileSync(path.join(projectDir, 'tsconfig.json'), 'utf-8'));
    expect(tsconfig.include).not.toContain('src/**/*');
    expect(tsconfig.include).toContain('bootstrap/**/*');
  });

  it('scaffolds directly into the current directory when "." or no name is provided', () => {
    const parent = createTempDir('typz-cwd-');
    const currentFolder = path.join(parent, 'My Workspace App');
    fs.mkdirSync(currentFolder);
    // Simulate an initialized git repo in the current directory
    fs.mkdirSync(path.join(currentFolder, '.git'));

    createTypzGenerateProject('.', { cwd: currentFolder });

    const files = listFilesRecursive(currentFolder);
    expect(files).toEqual(expectedFiles);
    expect(fs.existsSync(path.join(currentFolder, 'src'))).toBe(false);

    const pkg = JSON.parse(fs.readFileSync(path.join(currentFolder, 'package.json'), 'utf-8'));
    expect(pkg.name).toBe('my-workspace-app');
  });

  it('defaults to current directory when projectName is omitted', () => {
    const currentFolder = createTempDir('typz-default-cwd-');
    cliGenerateProject(undefined, { cwd: currentFolder });

    const files = listFilesRecursive(currentFolder);
    expect(files).toEqual(expectedFiles);
  });

  it('rejects non-empty directories unless force is set', () => {
    const currentFolder = createTempDir('typz-nonempty-');
    fs.writeFileSync(path.join(currentFolder, 'existing.txt'), 'hello', 'utf-8');

    expect(() => createTypzGenerateProject('.', { cwd: currentFolder })).toThrow(
      /not empty/i
    );

    expect(() =>
      createTypzGenerateProject('.', { cwd: currentFolder, force: true })
    ).not.toThrow();
    expect(fs.existsSync(path.join(currentFolder, 'bootstrap', 'app.ts'))).toBe(true);
  });

  it('keeps create-typz and typz new outputs identical', () => {
    const rootA = createTempDir('typz-parity-a-');
    const rootB = createTempDir('typz-parity-b-');

    createTypzGenerateProject('demo-app', { cwd: rootA });
    cliGenerateProject('demo-app', { cwd: rootB });

    const dirA = path.join(rootA, 'demo-app');
    const dirB = path.join(rootB, 'demo-app');
    const filesA = listFilesRecursive(dirA);
    const filesB = listFilesRecursive(dirB);

    expect(filesA).toEqual(filesB);
    for (const relPath of filesA) {
      expect(fs.readFileSync(path.join(dirA, relPath), 'utf-8')).toBe(
        fs.readFileSync(path.join(dirB, relPath), 'utf-8')
      );
    }
  });
});
