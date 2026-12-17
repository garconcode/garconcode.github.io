import { $ } from 'bun';
import { resolve } from 'node:path';

const source = resolve(process.argv[2] ?? 'garcon');
const manual = resolve(source, 'docs/website');
process.chdir(import.meta.dir);
const sourceRef = (await $`git rev-parse HEAD`.cwd(source).text()).trim();
if (process.env.GARCON_DOCS_REF !== undefined && process.env.GARCON_DOCS_REF !== sourceRef) {
  throw new Error(`Expected Garcon ${process.env.GARCON_DOCS_REF}, checked out ${sourceRef}`);
}
await $`bun install --frozen-lockfile`.cwd(manual);
await $`bun run check`.cwd(manual);

await $`rm -rf dist && mkdir -p dist/product`;
await $`cp -R ${manual + '/dist'} dist/manual`;
await Bun.write('dist/manual/source.txt', sourceRef + '\n');

await $`cp ${source + '/install.sh'} dist/product/install.sh`;

const redirects = new Map([
  ['/guide', '/workspace/'],
  ['/commands', '/commands/'],
  ['/install', '/installation/'],
  ['/docs/quickstart', '/getting-started/'],
  ['/docs/find', '/'],
]);
for (const file of new Bun.Glob('**/index.html').scanSync('dist/manual')) {
  const path = '/' + file.slice(0, -'index.html'.length);
  redirects.set('/docs' + path.slice(0, -1), path);
}

for (const [from, to] of redirects) {
  if (!(await Bun.file(`dist/manual${to}index.html`).exists())) {
    throw new Error(`Missing redirect destination for ${from}: ${to}`);
  }
  const url = 'https://docs.garconcode.com' + to;
  const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Garcon Docs</title>
<link rel="canonical" href="${url}">
<script>location.replace("${url}" + location.search + location.hash)</script>
<noscript><meta http-equiv="refresh" content="0; url=${url}"></noscript>
<a href="${url}">Open Garcon Docs</a>
</html>
`;
  await Bun.write(`dist/product${from}/index.html`, html);
  await Bun.write(`dist/product${from}.html`, html);
}
await $`cp -R dist/product/docs dist/product/docs.html dist/product/install.sh dist/manual/`;
console.log(`Generated ${redirects.size} product redirects and their .html aliases.`);
