// Starter templates for a minimal, Laravel-style Typz application

export const bootstrapAppTemplate = `import { TypzApp, cors, logger } from '@llydsoawsm/core';
import '../routes/api.js';

const port = Number(process.env.PORT) || 3000;

export const app = new TypzApp({
  port,
  debug: process.env.NODE_ENV !== 'production',
});

app.use(cors());
app.use(logger({ format: 'dev' }));

app.listen(port, ({ port: listeningPort, host }) => {
  const displayHost = !host || host === '::' || host === '0.0.0.0' ? 'localhost' : host;
  console.log(\`\\n⚡ [typz] Server running at http://\${displayHost}:\${listeningPort}\\n\`);
});
`;

export const routesTemplate = `import { Route } from '@llydsoawsm/core';

Route.get('/', () => {
  return {
    name: 'typz',
    status: 'ok',
  };
}).name('home');

Route.get('/health', () => {
  return {
    status: 'healthy',
    timestamp: new Date().toISOString(),
  };
}).name('health');
`;

export const baseControllerTemplate = `import { Controller as BaseController } from '@llydsoawsm/core';

/**
 * Base Controller
 * All application controllers extend this class.
 */
export abstract class Controller extends BaseController {}
`;

export const databaseIndexTemplate = `import { createSqliteDb } from '@llydsoawsm/core';

export const { db, client } = createSqliteDb({
  url: process.env.DATABASE_URL || 'file:database/database.sqlite',
});
`;

export const gitignoreTemplate = `node_modules
dist
.env
*.log
.DS_Store
database/*.sqlite
database/*.sqlite-journal
`;

export const envExampleTemplate = `PORT=3000
NODE_ENV=development
DATABASE_URL=file:database/database.sqlite
`;

export function readmeTemplate(projectName: string): string {
  return `# ${projectName}

A minimalist, type-safe TypeScript backend built with **Typz**.

## Project Structure

\`\`\`text
.
├── app/
│   └── Http/
│       ├── Controllers/   # Application controllers
│       ├── Middleware/    # Route & global middleware
│       └── Requests/      # Zod-backed FormRequest classes
├── bootstrap/
│   └── app.ts             # Application entry point
├── database/
│   ├── index.ts           # Drizzle / SQLite database connection
│   └── models/            # Drizzle schema models
├── routes/
│   └── api.ts             # Route definitions
├── .env
├── package.json
└── tsconfig.json
\`\`\`

## Getting Started

\`\`\`bash
# Install dependencies
npm install

# Start development server with live reload
npm run dev

# List registered routes
npm run routes

# Compile TypeScript
npm run build
\`\`\`

## CLI Generators

\`\`\`bash
npx typz make:controller PostController --resource
npx typz make:request StorePostRequest
npx typz make:model Post
npx typz make:middleware EnsureAuth
\`\`\`
`;
}
