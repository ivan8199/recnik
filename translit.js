// Latin → Macedonian Cyrillic, for people typing without a Macedonian keyboard.
// A list means the letters can be read two ways (нј in „инјекција“, дз in „надзор“),
// so both are searched. The first reading is the usual one.
const LATIN = {
  dzh: 'џ',
  gj: 'ѓ', kj: 'ќ', zh: 'ж', ch: 'ч', sh: 'ш', dj: 'џ',
  lj: ['љ', 'лј'], nj: ['њ', 'нј'], dz: ['ѕ', 'дз'],
  a: 'а', b: 'б', c: 'ц', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'ј',
  k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', t: 'т', u: 'у',
  v: 'в', z: 'з',
  // as on the Macedonian keyboard layout
  q: 'љ', w: 'њ', x: 'џ', y: 'ѕ',
  // with diacritics
  č: 'ч', ć: 'ќ', š: 'ш', ž: 'ж', đ: 'ѓ', ǵ: 'ѓ', ḱ: 'ќ',
};

const MAX_READINGS = 16;

// Returns every reading of the text. Cyrillic and other characters pass through.
function transliterate(text) {
  let readings = [''];
  for (let i = 0; i < text.length; ) {
    const length = [3, 2, 1].find((n) => Object.hasOwn(LATIN, text.slice(i, i + n))) || 1;
    const part = text.slice(i, i + length);
    let options = [].concat(Object.hasOwn(LATIN, part) ? LATIN[part] : part);
    if (readings.length * options.length > MAX_READINGS) options = options.slice(0, 1);
    readings = readings.flatMap((start) => options.map((option) => start + option));
    i += length;
  }
  return readings;
}

if (typeof module !== 'undefined') module.exports = transliterate;
