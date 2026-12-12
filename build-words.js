// Builds the Macedonian word lists used for rhyme search.
// Usage: node build-words.js <kaikki.jsonl> <hunspell index.dic> <hunspell index.aff> <output folder>
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const [kaikkiFile, dicFile, affFile, outDir] = process.argv.slice(2);
if (!outDir) {
  console.error('Usage: node build-words.js <kaikki.jsonl> <index.dic> <index.aff> <output folder>');
  process.exit(1);
}

const L = 'абвгдѓежзѕијклљмнњопрстќуфхцчџшѐѝ';
const WORD = new RegExp(`^[${L}]+(-[${L}]+)*$`);

// Adds every Macedonian word found in a string (multiword forms are split).
function addWords(set, text) {
  // NFC keeps ѐ and ѝ as single letters; other stress marks are then removed.
  const clean = text.normalize('NFC').replace(/[\u0300\u0301]/g, '').toLowerCase();
  for (const token of clean.split(/[^\p{L}\p{M}-]+/u)) {
    if (WORD.test(token)) set.add(token);
  }
}

async function fromKaikki() {
  const words = new Set();
  const skip = ['romanization', 'table-tags', 'inflection-template'];
  const lines = readline.createInterface({ input: fs.createReadStream(kaikkiFile), crlfDelay: Infinity });
  for await (const line of lines) {
    if (!line) continue;
    const entry = JSON.parse(line);
    addWords(words, entry.word);
    for (const f of entry.forms || []) {
      if (!(f.tags || []).some((t) => skip.includes(t))) addWords(words, f.form);
    }
  }
  return words;
}

// Expands the Hunspell dictionary: each base word plus every suffix rule it is flagged with.
function fromHunspell() {
  const rules = new Map();
  for (const line of fs.readFileSync(affFile, 'utf8').split(/\r?\n/)) {
    const p = line.split(/\s+/);
    if (p[0] === 'PFX') throw new Error('Prefix rules are not supported');
    if (p[0] !== 'SFX' || p.length < 5) continue; // header lines have 4 fields
    const [, flag, strip, addRaw, condition] = p;
    const [add, next] = addRaw.split('/');
    if (!rules.has(flag)) rules.set(flag, []);
    rules.get(flag).push({
      strip: strip === '0' ? '' : strip,
      add: add === '0' ? '' : add,
      next: next ? next.split(',') : [],
      condition: condition === '.' ? null : new RegExp(condition + '$'),
    });
  }

  const words = new Set();
  function expand(word, flags, depth) {
    for (const flag of flags) {
      for (const r of rules.get(flag) || []) {
        if (!word.endsWith(r.strip) || (r.condition && !r.condition.test(word))) continue;
        const form = word.slice(0, word.length - r.strip.length) + r.add;
        addWords(words, form);
        if (depth < 1) expand(form, r.next, depth + 1);
      }
    }
  }
  for (const line of fs.readFileSync(dicFile, 'utf8').split(/\r?\n/).slice(1)) {
    const [word, flags] = line.trim().split('/');
    if (!word) continue;
    addWords(words, word);
    if (flags) expand(word, flags.split(','), 0);
  }
  return words;
}

function save(name, set) {
  const sorted = [...set].sort((a, b) => a.localeCompare(b, 'mk'));
  fs.writeFileSync(path.join(outDir, name), sorted.join('\n') + '\n', 'utf8');
  console.log(name, sorted.length);
}

(async () => {
  const kaikki = await fromKaikki();
  const hunspell = fromHunspell();
  save('words-kaikki.txt', kaikki);
  save('words-hunspell.txt', hunspell);
  save('words.txt', new Set([...kaikki, ...hunspell]));
  console.log('in both:', [...kaikki].filter((w) => hunspell.has(w)).length);
})();
