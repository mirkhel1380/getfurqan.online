import { promises as fs } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const mobile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

// A quotation font, not a substitute for the reader's three font/script sets.
export async function installCoreFont(out, { cache = path.join(mobile, '.cache/installed-fonts'), fetch: request = globalThis.fetch } = {}) {
  const raw = await fs.readFile(path.join(mobile, 'installed-font-lock.json'));
  const lock = JSON.parse(raw);
  const valid = bytes => bytes?.length === lock.bytes && digest(bytes) === lock.sha256;
  await fs.mkdir(cache, { recursive: true });
  const cached = path.join(cache, lock.file);
  const stat = await fs.lstat(cached).catch(() => null);
  if (stat && !stat.isFile()) throw Error('Invalid cached quotation font');
  let bytes = stat ? await fs.readFile(cached) : null;
  if (!valid(bytes)) {
    const response = await request(lock.url, { signal: AbortSignal.timeout(30000), credentials: 'omit', redirect: 'error' });
    if (!response.ok || Number(response.headers.get('content-length')) > lock.bytes) throw Error('Quotation font source unavailable');
    const reader = response.body.getReader(), chunks = [];
    let length = 0;
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        length += value.length;
        if (length > lock.bytes) throw Error('Oversized quotation font');
        chunks.push(value);
      }
    } catch (error) { await reader.cancel(); throw error; }
    bytes = Buffer.concat(chunks);
    if (!valid(bytes)) throw Error('Quotation font differs from the existing exact font');
    await fs.writeFile(cached, bytes);
  }
  const target = path.join(out, 'installed-fonts');
  await fs.mkdir(target, { recursive: true });
  await fs.writeFile(path.join(target, lock.file), bytes);
  await fs.copyFile(path.join(mobile, 'notices/kfgqpc-hafs18.txt'), path.join(target, lock.notice));
  await fs.writeFile(path.join(target, 'manifest.json'), raw);
  console.log('Included exact quotation font (87,760 bytes); reader font sets remain unchanged.');
  return lock;
}
