import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const mobileDirectory = path.resolve(scriptDirectory, '..');
const projectDirectory = path.resolve(mobileDirectory, '..');
const outputDirectory = path.join(mobileDirectory, 'web-assets');
const sourceFiles = [
  'index.html',
  'i18n.js',
  'content-az.js',
  'app.js',
  'course.js',
  'learn.js',
  'styles.css',
  'styles-map.css',
  'styles-labs.css',
  'styles-figma.css',
  'labs/deadlock.js',
  'labs/paging.js',
  'labs/sched.js',
];

async function collectFiles(directory, relativeDirectory = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const relativePath = path.posix.join(relativeDirectory, entry.name);
    const absolutePath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await collectFiles(absolutePath, relativePath)));
    } else if (entry.isFile() && path.extname(entry.name) !== '.md') {
      files.push(relativePath);
    }
  }

  return files;
}

const assetFiles = await collectFiles(path.join(projectDirectory, 'assets'), 'assets');
const files = [...sourceFiles, ...assetFiles].sort();
const hash = createHash('sha256');
let totalBytes = 0;

await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });

for (const relativePath of files) {
  const source = path.join(projectDirectory, ...relativePath.split('/'));
  const targetRelativePath = `${relativePath}.txt`;
  const target = path.join(outputDirectory, ...targetRelativePath.split('/'));
  const contents = await readFile(source);

  hash.update(relativePath);
  hash.update(contents);
  totalBytes += contents.byteLength;
  await mkdir(path.dirname(target), { recursive: true });
  await copyFile(source, target);
}

const manifest = files
  .map((relativePath) => {
    const modulePath = `./web-assets/${relativePath}.txt`
      .split('/')
      .map((segment) => segment.replaceAll("'", "\\'"))
      .join('/');
    return `  { path: ${JSON.stringify(relativePath)}, module: require('${modulePath}') },`;
  })
  .join('\n');

const generatedModule = `export const WEB_BUNDLE_VERSION = '${hash.digest('hex').slice(0, 20)}';\n\nexport const WEB_ASSETS = [\n${manifest}\n];\n`;
await writeFile(path.join(mobileDirectory, 'webAssets.js'), generatedModule);

console.log(`Staged ${files.length} web files (${(totalBytes / 1024 / 1024).toFixed(2)} MB).`);
