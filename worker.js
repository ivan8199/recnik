// Holds the word list and searches it off the main thread, so typing stays smooth.

let words = []; // ordered by length, then alphabetically
let matches = [];

async function load() {
  const response = await fetch('data/words.txt');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  // words.txt is already alphabetical (build-words.js sorts it), so grouping by
  // length while keeping file order gives "length first, then alphabet".
  const byLength = [];
  for (const word of (await response.text()).split(/\r?\n/)) {
    if (word) (byLength[word.length] ||= []).push(word);
  }
  words = byLength.flat();
  postMessage({ type: 'ready', total: words.length });
}

const ready = load().catch(() => postMessage({ type: 'error' }));

onmessage = async ({ data }) => {
  await ready;

  if (data.type === 'search') {
    matches = words.filter((word) => data.endings.some((ending) => word.endsWith(ending)));
    const used = data.endings.filter((ending) => matches.some((word) => word.endsWith(ending)));
    const counts = {};
    for (const word of matches) counts[word.length] = (counts[word.length] || 0) + 1;
    postMessage({ type: 'results', id: data.id, total: matches.length, counts, used, words: matches.slice(0, data.limit) });
  } else if (data.type === 'more' && data.id !== undefined) {
    postMessage({ type: 'more', id: data.id, words: matches.slice(data.offset, data.offset + data.limit) });
  }
};
