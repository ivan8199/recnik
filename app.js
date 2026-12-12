const PAGE = 500; // words added to the page at a time

const form = document.getElementById('form');
const input = document.getElementById('query');
const statusLine = document.getElementById('status');
const results = document.getElementById('results');
const more = document.getElementById('more');

const worker = new Worker('worker.js');
let searchId = 0;
let query = ''; // what was typed
let endings = []; // its Cyrillic readings
let total = 0;
let shown = 0;
let counts = {};
let loading = false;
let ready = false;
let timer;

// Singular in Macedonian for 1, 21, 31… but not 11.
const plural = (n, one, many) => (n % 10 === 1 && n % 100 !== 11 ? one : many);
// 9.017, as written in Macedonian.
const format = (n) => n.toLocaleString('de-DE');

function normalize(text) {
  return text.normalize('NFC').replace(/[̀́]/g, '').trim().toLowerCase().replace(/^-+/, '');
}

function clear() {
  results.replaceChildren();
  more.hidden = true;
  total = shown = 0;
}

function search() {
  clearTimeout(timer);
  query = normalize(input.value);
  searchId++;
  loading = false;
  more.hidden = true; // no paging until the new results arrive
  history.replaceState(null, '', query ? `?q=${encodeURIComponent(query)}` : location.pathname);

  if (!query) {
    clear();
    if (ready) statusLine.textContent = '';
    return;
  }
  endings = transliterate(query);
  statusLine.textContent = ready ? 'Се пребарува…' : 'Се вчитуваат зборовите…';
  worker.postMessage({ type: 'search', id: searchId, endings, limit: PAGE });
}

// Words arrive ordered by length, so each length gets one section.
function append(words) {
  let section = results.lastElementChild;
  for (const word of words) {
    if (!section || Number(section.dataset.length) !== word.length) {
      section = document.createElement('section');
      section.dataset.length = word.length;
      const heading = document.createElement('h2');
      const n = counts[word.length];
      heading.textContent =
        `${word.length} ${plural(word.length, 'буква', 'букви')} · ${format(n)} ${plural(n, 'збор', 'збора')}`;
      section.append(heading, document.createElement('ul'));
      results.append(section);
    }
    const item = document.createElement('li');
    const ending = document.createElement('mark');
    const length = endings.find((e) => word.endsWith(e)).length;
    ending.textContent = word.slice(-length);
    item.append(word.slice(0, -length), ending);
    section.lastElementChild.append(item);
  }
  shown += words.length;
  more.hidden = shown >= total;
}

function loadMore() {
  if (loading || more.hidden) return;
  loading = true;
  worker.postMessage({ type: 'more', id: searchId, offset: shown, limit: PAGE });
}

worker.onmessage = ({ data }) => {
  if (data.type === 'ready') {
    ready = true;
    if (!query) statusLine.textContent = `Подготвени се ${format(data.total)} зборови.`;
  } else if (data.type === 'error') {
    statusLine.textContent = 'Зборовите не можеа да се вчитаат. Освежете ја страницата.';
  } else if (data.id === searchId) {
    loading = false;
    if (data.type === 'results') {
      clear();
      total = data.total;
      counts = data.counts;
      // Name only the readings that found something.
      const names = (data.used.length ? data.used : endings.slice(0, 1)).map((e) => `„-${e}“`).join(' и ');
      statusLine.textContent = total
        ? `${format(total)} ${plural(total, 'збор', 'зборови')} на ${names}`
        : `Нема зборови што завршуваат на ${names}.`;
    }
    append(data.words);
  }
};

input.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(search, 250);
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  search();
});

more.addEventListener('click', loadMore);

// Load the next page automatically when the button scrolls near the screen.
new IntersectionObserver(([entry]) => entry.isIntersecting && loadMore(), { rootMargin: '400px' }).observe(more);

// A link such as ?q=ање opens with that search already done.
input.value = new URLSearchParams(location.search).get('q') || '';
if (input.value) search();
