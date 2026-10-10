// Rebuild the bounded browser lexicon from the already verified offline bundle.
// No downloads and no user input/history are read by this tool.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const source = path.join(root, 'android-keyboard/build/SimeApp/require/Sime/save');
const expected = {
  'sime.dict': '0b39930231bfe0360d2c9024a2bd3051c5f1d6616edc12af25300c60d864945c',
  'sime.cnt': '0f8d5a5316bb208a14ea09cc17ee48b5b38e919b352744cf980ced7c5d0bec11'
};
const read = name => {
  const bytes = fs.readFileSync(path.join(source, name));
  if (crypto.createHash('sha256').update(bytes).digest('hex') !== expected[name]) {
    throw new Error('Pinned Sime data checksum mismatch: ' + name);
  }
  return bytes;
};
const dict = read('sime.dict');
const counts = read('sime.cnt');
const count = dict.readUInt32LE(0);
if (dict.readUInt32LE(16) !== dict.length) throw new Error('Unexpected dictionary size');
const tokens = [];
let offset = dict.readUInt32LE(4);
for (let i = 0; i < count; i++) {
  let word = '';
  for (;;) {
    const code = dict.readUInt32LE(offset); offset += 4;
    if (!code) break;
    word += String.fromCodePoint(code);
  }
  tokens.push(word);
}
// Sime compact counts: root, unigram and higher-order levels. Only the
// unigram negative-log probability is exported; no neural model or source code.
if (counts.readUInt32LE(0) !== 0x51434d53 || counts.readUInt32LE(4) !== 3) {
  throw new Error('Unexpected compact probability format');
}
const sizes = [0, 1, 2, 3].map(i => counts.readUInt32LE(8 + 4 * i));
const probabilities = new Map();
const probabilityTable = 24 + 65536 * 4 + 256 * 4;
offset = 24 + 3 * (65536 * 4 + 256 * 4) + 65536 * 4;
for (let level = 0; level < 2; level++) {
  const size = sizes[level];
  const ids = offset;
  const ranks = ids + size * 4;
  if (level === 1) {
    for (let i = 0; i < size - 1; i++) {
      const rank = counts.readUInt16LE(ranks + i * 2);
      const logProbability = counts.readFloatLE(probabilityTable + rank * 4);
      probabilities.set(counts.readUInt32LE(ids + i * 4), logProbability);
    }
  }
  offset = (ranks + size * 2 + 3) & ~3;
  offset = (offset + size + 3) & ~3;
  offset += size * 4;
}
const all = [];
offset = dict.readUInt32LE(8);
offset += 4 + dict.readUInt32LE(offset) * 12;
const entryCount = dict.readUInt32LE(offset); offset += 4;
const seen = new Set();
for (let i = 0; i < entryCount; i++) {
  const items = dict.readUInt16LE(offset); offset += 2;
  for (let j = 0; j < items; j++) {
    const id = dict.readUInt32LE(offset);
    const size = dict.readUInt16LE(offset + 4);
    const spelling = dict.toString('utf8', offset + 6, offset + 6 + size);
    offset += 7 + size;
    const word = tokens[id];
    const probability = probabilities.get(id);
    if (!word || !/^[\u3400-\u9fff]{1,8}$/.test(word) || !/^[a-zv]+(?:'[a-zv]+)*$/.test(spelling)) continue;
    if (!Number.isFinite(probability)) continue;
    const key = spelling + '\t' + word;
    if (seen.has(key)) continue;
    seen.add(key);
    all.push({ spelling, word, probability });
  }
}
all.sort((a, b) => a.probability - b.probability || a.spelling.localeCompare(b.spelling, 'en') || a.word.localeCompare(b.word, 'en'));
// All single characters remain available; the first 30k multi-character
// pronunciations keep download and initialization costs bounded on tablets.
const selected = all.filter(row => row.word.length === 1).concat(all.filter(row => row.word.length > 1).slice(0, 30000));
const rows = selected.map(row => row.spelling + '\t' + row.word + '\t' + Math.round(1000 - row.probability * 25));
const chunks = [];
for (let i = 0; i < rows.length; i += 200) chunks.push(JSON.stringify(rows.slice(i, i + 200).join('\n') + '\n'));
const literal = '  registerLexicon({ id: \'sime-common\', label: \'离线常用词库\', category: \'common\', version: \'a77d96b-30k\', rows: [\n    ' + chunks.join(',\n    ') + '\n  ].join(\'\') });';
const enginePath = path.join(root, 'assets/js/keyboard-engines.js');
const engine = fs.readFileSync(enginePath, 'utf8');
const start = '  // BEGIN GENERATED SIME LEXICON';
const end = '  // END GENERATED SIME LEXICON';
if (!engine.includes(start) || !engine.includes(end)) throw new Error('Missing generated section markers');
fs.writeFileSync(enginePath, engine.slice(0, engine.indexOf(start)) + start + '\n' + literal + '\n' + engine.slice(engine.indexOf(end)), 'utf8');
console.log(JSON.stringify({ entries: rows.length, characters: selected.filter(r => r.word.length === 1).length, phrases: selected.filter(r => r.word.length > 1).length, bytes: Buffer.byteLength(literal), sample: all.slice(0, 12) }));
