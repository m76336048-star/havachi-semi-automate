import { build } from 'esbuild';
import { mkdirSync, copyFileSync, readdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const preview = process.argv.includes('--preview');
// The only executable app in this slice is the local preview. The reusable
// production module is inert until a subsequent slice supplies a real source.
const output = await build({
  entryPoints: [preview ? 'src/preview.ts' : 'src/ui/index.ts'],
  bundle: true,
  format: 'esm',
  charset: 'utf8',
  target: 'es2022',
  metafile: true,
  write: preview,
  outfile: preview ? 'dist-preview/app.js' : 'dist/ui.js',
});
if (preview) {
  mkdirSync('dist-preview', { recursive: true });
  copyFileSync('index.html', 'dist-preview/index.html');
  copyFileSync('src/style.css', 'dist-preview/style.css');
  copyFileSync('assets/landscape.png', 'dist-preview/landscape.png');
  copyFileSync(
    'node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-arabic-wght-normal.woff2',
    'dist-preview/vazirmatn.woff2',
  );
  copyFileSync('node_modules/@fontsource-variable/vazirmatn/LICENSE', 'dist-preview/LICENSE.txt');
} else {
  for (const path of Object.keys(output.metafile.inputs)) {
    assert.match(path, /^src\/(session|ui)\//, 'Unexpected production input: ' + path);
  }
  assert.equal(output.outputFiles.length, 1);
  mkdirSync('dist', { recursive: true });
  assert.ok(
    readdirSync('dist').every((name) => name === 'ui.js'),
    'Unexpected production file',
  );
  writeFileSync('dist/ui.js', output.outputFiles[0].contents);
}
console.log('Built', Object.keys(output.metafile.outputs).join(', '));
