import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { MUSIC, musicFile, aacFrames } from '../public/js/video.js';

test('μουσική: κάθε κομμάτι υπάρχει σε κάθε διάρκεια και κρατά όσο λέει', async () => {
  for (const { id } of MUSIC) for (const seconds of [10, 15, 20]) {
    const frames = aacFrames(await readFile(new URL(`../public${musicFile(id, seconds)}`, import.meta.url)));
    assert.ok(Math.abs((frames.length * 1024) / 44100 - seconds) < 0.1, `${id} ${seconds}`);
  }
  assert.throws(() => aacFrames(new Uint8Array(20)));
});
