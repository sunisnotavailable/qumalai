import { readFile, writeFile, mkdir, rm, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import vm from 'node:vm';

// Run with Node 22+. No npm packages, credentials, network or Git operations.
const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
assert(args.length === 0 || (args.length === 2 && args[0] === '--source-root'),
  'Usage: node build-publish.mjs [--source-root /path/to/project]');
const sourceRoot = path.resolve(args[1] || path.join(here, '../..'));
const dist = path.join(sourceRoot, 'website-demo/dist');
const sceneRoot = path.join(dist, 'pasture-cloud');
const publish = path.join(here, 'publish');
const checks = path.join(here, 'checks');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const sourceRelative = file => path.relative(sourceRoot, file).split(path.sep).join('/');
const publishRelative = file => path.relative(dist, file).split(path.sep).join('/');
const allowed = /^(?:pasture-cloud\/(?:[^/]+\.(?:html|css|js|txt)|assets\/[^/]+\.(?:png|jpg|json))|assets-(?:trial|wave2|wave3)-20261102\/assets\/[^/]+\.png)$/;
function insideDist(file) {
  const rel = publishRelative(file);
  assert(allowed.test(rel), `File is outside the runtime whitelist: ${rel}`);
  return file;
}
const content = new Map();
async function include(file) {
  file = insideDist(path.resolve(file));
  if (content.has(file)) return;
  const data = await readFile(file);
  content.set(file, data);
  if (file.endsWith('.js')) {
    for (const m of data.toString().matchAll(/\b(?:import|export)\s+(?:[^'";]*?\s+from\s*)?['"]([^'"]+)['"]/g)) {
      assert(m[1].startsWith('./') || m[1].startsWith('../'), `Unexpected package or remote import: ${m[1]}`);
      await include(path.resolve(path.dirname(file), m[1]));
    }
  }
}
const htmlPath = path.join(sceneRoot, 'index.html');
const html = await readFile(htmlPath, 'utf8');
await include(htmlPath);
for (const m of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)=["']([^"']+)["']/g)) {
  await include(path.resolve(sceneRoot, m[1]));
}
const sceneCode = await readFile(path.join(sceneRoot, 'scene.js'), 'utf8');
const cultureCode = await readFile(path.join(sceneRoot, 'culture-timeline.js'), 'utf8');
function quotedProperties(code, pattern) {
  const match = code.match(pattern);
  assert(match, 'Runtime asset mapping changed; review the build parser before publishing.');
  return Object.fromEntries([...match[1].matchAll(/(\w+)\s*:\s*['"]([^'"]+)['"]/g)].map(m => [m[1], m[2]]));
}
const baseImages = quotedProperties(sceneCode, /const imgNames\s*=\s*\{([\s\S]*?)\};/);
const cultureImages = quotedProperties(cultureCode, /export const CULTURE_ASSETS\s*=\s*Object\.freeze\(\{([\s\S]*?)\}\);/);
const runtimeImages = Object.entries({...baseImages, ...cultureImages}).map(([key, name]) =>
  path.resolve(sceneRoot, cultureImages[key] || `assets/${name}`));
const assetManifest = JSON.parse(await readFile(path.join(sceneRoot, 'assets-manifest.json'), 'utf8'));
const documentedImages = assetManifest.assets.map(a => path.resolve(sceneRoot, a.file));
assert.deepEqual([...runtimeImages].sort(), [...documentedImages].sort(), 'Runtime images and source manifest differ.');
for (const file of runtimeImages) await include(file);
for (const record of assetManifest.assets) {
  const bytes = content.get(path.resolve(sceneRoot, record.file));
  assert.equal(bytes.length, record.bytes, `Source image size differs from its manifest: ${record.file}`);
  assert.equal(sha(bytes), record.sha256, `Source image SHA differs from its manifest: ${record.file}`);
}
for (const m of sceneCode.matchAll(/fetch\(['"]([^'"]+)['"]\)/g)) await include(path.resolve(sceneRoot, m[1]));
const runtimeCount = content.size;
await include(path.join(sceneRoot, 'ONETAKE-LICENSE.txt'));

// Change only the public copy. The source story and local review links stay intact.
assert.equal((html.match(/href="\.\.\/design-review-v2\/"/g) || []).length, 2, 'Expected exactly two review links.');
const publicHtml = html
  .replace('href="../design-review-v2/" aria-label="返回视觉稿"', 'href="./" aria-label="返回故事开场"')
  .replace('<a href="../design-review-v2/">查看故事与视觉稿</a>', '<a href="./">回到故事开场</a>');
assert(!publicHtml.includes('../design-review-v2/'));
content.set(htmlPath, Buffer.from(publicHtml));
const rootHtml = `<!doctype html>
<html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>黄河从这里出发</title><meta name="description" content="青海曲麻莱文旅交互影像桌面版。"><script>location.replace('./pasture-cloud/' + location.search + location.hash);</script></head><body><p><a href="./pasture-cloud/">进入《黄河从这里出发》</a></p></body></html>
`;
const redirectCode=rootHtml.match(/<script>([\s\S]*?)<\/script>/)[1];
const redirectCases=[['',''],['?scene=pasturelens',''],['?scene=hoofreply','#story'],['?scene=snowfall',''],['?frame=234','']];
for(const [search,hash] of redirectCases) {
  let actual;
  vm.runInNewContext(redirectCode,{location:{search,hash,replace:value=>{actual=value;}}});
  assert.equal(actual,`./pasture-cloud/${search}${hash}`);
}
await mkdir(here, {recursive:true});
await rm(publish, {recursive:true, force:true});
await mkdir(publish, {recursive:true});
const records = [];
for (const [file, bytes] of content) {
  const relative = publishRelative(file);
  const destination = path.join(publish, relative);
  await mkdir(path.dirname(destination), {recursive:true});
  await writeFile(destination, bytes);
  const original = await readFile(file);
  records.push({file:relative, bytes:bytes.length, sha256:sha(bytes), source:sourceRelative(file), sourceSha256:sha(original),
    change:file === htmlPath ? 'Two review links point to story opening in public copy only.' : null});
}
await writeFile(path.join(publish, 'index.html'), rootHtml);
records.push({file:'index.html', bytes:Buffer.byteLength(rootHtml), sha256:sha(rootHtml), source:null, sourceSha256:null, change:'Root entry preserves query and hash.'});
records.sort((a,b)=>a.file.localeCompare(b.file, 'en'));
const published = new Set(records.map(r => r.file));
let referenceCount = 0;
function checkReference(relative, ref) {
  if (!ref || ref.startsWith('#') || /^(data:|mailto:)/.test(ref)) return;
  assert(!/^(?:https?:)?\/\//.test(ref), `Unexpected external runtime reference: ${ref}`);
  const target = new URL(ref, `https://static.invalid/${relative}`);
  let file = decodeURIComponent(target.pathname).replace(/^\//,'');
  if (file.endsWith('/')) file += 'index.html';
  assert(published.has(file), `Missing published dependency: ${relative} -> ${ref} (${file})`);
  referenceCount++;
}
for (const r of records) {
  const bytes = await readFile(path.join(publish, r.file));
  assert.equal(sha(bytes), r.sha256);
  if (/\.(?:html|css|js|json)$/.test(r.file)) {
    const text = bytes.toString();
    assert(!/\/Users\/|127\.0\.0\.1|localhost:|file:\/\/\/|plugin:\/\//.test(text), `Local-only path in ${r.file}`);
    if (r.file.endsWith('.html')) for (const m of text.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)) checkReference(r.file,m[1]);
    if (r.file.endsWith('.js')) {
      for (const m of text.matchAll(/\b(?:import|export)\s+(?:[^'";]*?\s+from\s*)?['"]([^'"]+)['"]/g)) checkReference(r.file,m[1]);
      for (const m of text.matchAll(/fetch\(['"]([^'"]+)['"]\)/g)) checkReference(r.file,m[1]);
    }
    if (r.file.endsWith('.css')) for (const m of text.matchAll(/url\(['"]?([^)'"\s]+)['"]?\)/g)) checkReference(r.file,m[1]);
  }
}
for (const file of runtimeImages) {
  checkReference('pasture-cloud/index.html', path.relative(sceneRoot,file).split(path.sep).join('/'));
}
async function listFiles(dir, base=dir) {
  const names=[];
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    const file=path.join(dir,entry.name);
    assert(!entry.isSymbolicLink(), `Symlink in publish tree: ${file}`);
    if(entry.isDirectory()) names.push(...await listFiles(file,base));
    else names.push(path.relative(base,file).split(path.sep).join('/'));
  }
  return names.sort();
}
assert.deepEqual(await listFiles(publish), [...published].sort(), 'Publish directory differs from the whitelist.');
assert(!records.some(r => /(?:README|qa\/|报告|\.pptx|\.docx|\.zip|\.git\/|assets-manifest)/i.test(r.file)));
for (const r of records.filter(r=>r.file.endsWith('.js'))) execFileSync(process.execPath,['--check',path.join(publish,r.file)],{stdio:'pipe'});

// Reuse existing meaningful project regressions against the published module bytes.
// QA stays outside publish/, including the historical audio comparison fixture.
await mkdir(checks, {recursive:true});
const testSpecs = [
  ['journey', 'website-demo/qa/three-interactions/journey-test.mjs'],
  ['audio', 'website-demo/qa/three-interactions/audio-test.mjs'],
  ['timeline', 'website-demo/qa/culture-integration/timeline-test.mjs'],
];
const regressions=[];
for (const [name,relative] of testSpecs) {
  const original = await readFile(path.join(sourceRoot,relative),'utf8');
  const priorPrefix = pathToFileURL(path.join(dist,'pasture-cloud-v3-finale/')).href;
  const test = original.replaceAll('../../dist/pasture-cloud/', '../publish/pasture-cloud/')
    .replaceAll('../../dist/pasture-cloud-v3-finale/',priorPrefix);
  const target=path.join(checks,`${name}.mjs`);
  await writeFile(target,test);
  const output=execFileSync(process.execPath,[target],{encoding:'utf8'});
  await writeFile(path.join(checks,`${name}.log`),output);
  regressions.push({name,status:'passed',checks:(output.match(/^PASS /gm)||[]).length});
}
const manifest={schemaVersion:1, entry:'index.html', storyEntry:'pasture-cloud/index.html', runtimeFileCount:runtimeCount,
  runtimeImageCount:runtimeImages.length, publishedFileCount:records.length, totalBytes:records.reduce((n,r)=>n+r.bytes,0),
  files:records};
const validation={status:'passed',runtimeDependencies:referenceCount,missingDependencies:0,externalRuntimeDependencies:0,
  publishWhitelistExact:true, javascriptSyntaxFiles:records.filter(r=>r.file.endsWith('.js')).length,
  imageManifestMatchesRuntime:true, originalSourceUnchanged:sha(await readFile(htmlPath))===sha(html),
  rootPreservesQueryAndHash:true,rootRedirectCases:redirectCases.length,regressions,
  verificationLimit:'Static integrity and existing logic/audio regressions; browser rendering and public network access require deployment checks.'};
const manifestText=JSON.stringify(manifest,null,2)+'\n';
await writeFile(path.join(here,'publish-manifest.json'),manifestText);
await writeFile(path.join(here,'validation.json'),JSON.stringify(validation,null,2)+'\n');
console.log(JSON.stringify({publishDirectory:publish,fileCount:records.length,totalBytes:manifest.totalBytes,manifestSha256:sha(manifestText),validation},null,2));
