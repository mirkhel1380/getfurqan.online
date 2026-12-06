import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { installCoreFont } from './install-core-font.mjs';

const mobile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(mobile, 'dist');
const exists = name => fs.access(path.join(out, name)).then(() => true).catch(() => false);
if (!await exists('app-installed-content.json')) {
  assert.equal(await exists('installed-fonts'), false);
  console.log('Android base is absent from the shared bundle.');
  process.exit(0);
}
const report = JSON.parse(await fs.readFile(path.join(out, 'app-installed-content.json')));
assert.equal(report.platform, 'android');
assert.equal(report.hadithEditions, 64);
assert.equal(report.quranReadingOffline, false, 'Do not advertise an incomplete Quran bundle as offline');
assert.equal(report.bundledRecitationFiles, 0);
assert.equal(report.recitationDelivery, 'user-selected-surah-downloads');
assert.equal(report.downloadQuotaBytes, 200 * 1024 * 1024);
assert.equal(await exists('installed-quranenc/manifest.json'), report.studyArchives);
const lockBytes = await fs.readFile(path.join(mobile, 'installed-font-lock.json'));
const lock = JSON.parse(lockBytes);
assert.deepEqual(await fs.readFile(path.join(out, 'installed-fonts/manifest.json')), lockBytes);
const font = await fs.readFile(path.join(out, 'installed-fonts', lock.file));
assert.equal(font.length, lock.bytes);
assert.equal(createHash('sha256').update(font).digest('hex'), lock.sha256);
assert.deepEqual(await fs.readFile(path.join(out, 'installed-fonts', lock.notice)), await fs.readFile(path.join(mobile, 'notices/kfgqpc-hafs18.txt')));
for (const entry of await fs.readdir(out, { recursive: true })) {
  assert.ok(!/\.(?:mp3|m4a|ogg|wav|aac|flac)$/i.test(entry), 'No recordings may be preloaded: ' + entry);
}
// A clean cache downloads only the reviewed font. Subsequent builds need no
// network. Invalid/corrupt source bytes must never become an installed font.
const temporary = await fs.mkdtemp(path.join(os.tmpdir(), 'furqan-core-font-'));
try {
  let calls = 0;
  const cache = path.join(temporary, 'cache');
  const target = path.join(temporary, 'out');
  await installCoreFont(target, { cache, fetch: async (url, init) => {
    calls++;
    assert.equal(url, lock.url);
    assert.equal(init.redirect, 'error');
    assert.equal(init.credentials, 'omit');
    return new Response(font);
  } });
  assert.equal(calls, 1);
  await installCoreFont(target, { cache, fetch: async () => { throw Error('Network disabled'); } });
  await fs.writeFile(path.join(cache, lock.file), 'corrupt cache');
  await assert.rejects(installCoreFont(target, { cache, fetch: async () => new Response('wrong font') }), /differs/);
  await fs.rm(path.join(cache, lock.file));
  await assert.rejects(installCoreFont(target, { cache, fetch: async () => new Response('', { status: 403 }) }), /unavailable/);
  await assert.rejects(installCoreFont(target, { cache, fetch: async () => new Response(new Uint8Array(lock.bytes + 1)) }), /Oversized/);
  await fs.symlink(path.join(out, 'installed-fonts', lock.file), path.join(cache, lock.file));
  await assert.rejects(installCoreFont(target, { cache }), /Invalid cached/);
} finally { await fs.rm(temporary, { recursive: true, force: true }); }
console.log('PASS: Android base includes the exact quotation font and notice, no recordings, and no mandatory study archive. Cached build works with network disabled; changed/oversized sources fail.');
