import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readdir,readFile} from 'node:fs/promises';
test('build produces only public frontend assets',async()=>{
 execFileSync(process.execPath,['tools/build.mjs']);
 assert.deepEqual((await readdir('dist')).sort(),['favicon.svg','index.html','social-preview.jpg','src','styles']);
 const html=await readFile('dist/index.html','utf8');assert.match(html,/src="\/src\/app.js"/);
 assert.match(html,/property="og:image" content="https:\/\/viewport-preview\.vercel\.app\/social-preview\.jpg"/);
 assert.deepEqual(await readFile("dist/social-preview.jpg"),await readFile("social-preview.jpg"));
 const config=await readFile('dist/src/config.js','utf8');assert.match(config,/export const defaultCaptureEndpoint = /);
});
