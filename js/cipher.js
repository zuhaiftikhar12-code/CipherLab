/* CipherLab dash-based Double Columnar Transposition core.
 * Spaces become visible dashes; row-completion dashes are tracked as metadata
 * so decryption can distinguish padding from original word separators.
 */
(function (root) {
  'use strict';
  var MIN_KEY = 2, MAX_KEY = 30;
  function toChars(s) { return Array.from(s); }
  function validateKey(key, label) {
    label = label || 'Key';
    if (typeof key !== 'string' || !key.trim()) throw new Error(label + ' is empty.');
    var k = key.trim().toUpperCase();
    if (!/^[A-Z]+$/.test(k)) throw new Error(label + ' must contain only letters A-Z.');
    if (k.length < MIN_KEY || k.length > MAX_KEY) throw new Error(label + ' must contain 2 to 30 letters.');
    return k;
  }
  function keyRanking(key) {
    var letters = toChars(key.toUpperCase());
    var pairs = letters.map(function (ch, i) { return { ch: ch, i: i }; });
    pairs.sort(function (a, b) { return a.ch < b.ch ? -1 : a.ch > b.ch ? 1 : a.i - b.i; });
    var order = pairs.map(function (p) { return p.i; }), ranks = new Array(letters.length);
    order.forEach(function (c, i) { ranks[c] = i + 1; });
    return { letters: letters, order: order, ranks: ranks };
  }
  // Encode literal ~ and - so only unescaped '-' represents an original space.
  function preparePlaintext(text) {
    return toChars(text).map(function (ch) {
      if (ch === '~') return '~T';
      if (ch === '-') return '~H';
      if (ch === ' ') return '-';
      return ch;
    }).join('');
  }
  function restorePlaintext(text) {
    var out = '', chars = toChars(text);
    for (var i = 0; i < chars.length; i++) {
      if (chars[i] === '~' && i + 1 < chars.length) {
        if (chars[i + 1] === 'T') { out += '~'; i++; continue; }
        if (chars[i + 1] === 'H') { out += '-'; i++; continue; }
      }
      out += chars[i] === '-' ? ' ' : chars[i];
    }
    return out;
  }
  function transposeEncrypt(chars, key) {
    var kr = keyRanking(key), cols = kr.letters.length;
    var padCount = (cols - (chars.length % cols)) % cols;
    var padded = chars.concat(new Array(padCount).fill('-'));
    var rows = padded.length / cols, matrix = [], readOrder = [];
    for (var r = 0; r < rows; r++) matrix.push(padded.slice(r * cols, (r + 1) * cols));
    var out = [];
    kr.order.forEach(function (c) { for (var rr = 0; rr < rows; rr++) { out.push(matrix[rr][c]); readOrder.push([rr, c]); } });
    return { key: key, letters: kr.letters, ranks: kr.ranks, order: kr.order, cols: cols, rows: rows,
      matrix: matrix, readOrder: readOrder, input: chars, paddedInput: padded, output: out, padCount: padCount };
  }
  function transposeDecrypt(chars, key) {
    var kr = keyRanking(key), cols = kr.letters.length, n = chars.length;
    if (n % cols !== 0) throw new Error('Ciphertext length is not a complete matrix for key ' + key + '. Padding metadata or key is incorrect.');
    var rows = n / cols, columns = new Array(cols), pos = 0;
    kr.order.forEach(function (c) { columns[c] = chars.slice(pos, pos + rows); pos += rows; });
    var matrix = [], out = [];
    for (var r = 0; r < rows; r++) {
      var row = [];
      for (var c = 0; c < cols; c++) row.push(columns[c][r]);
      matrix.push(row); out = out.concat(row);
    }
    return { key: key, letters: kr.letters, ranks: kr.ranks, order: kr.order, cols: cols, rows: rows,
      colLen: new Array(cols).fill(rows), columns: columns, matrix: matrix, input: chars, output: out };
  }
  function encrypt(plaintext, key1, key2) {
    if (typeof plaintext !== 'string' || plaintext.length === 0) throw new Error('Plaintext is empty. Type a message to encrypt.');
    var k1 = validateKey(key1, 'First key'), k2 = validateKey(key2, 'Second key');
    var prepared = preparePlaintext(plaintext), step1 = transposeEncrypt(toChars(prepared), k1);
    var intermediate = step1.output.join(''), step2 = transposeEncrypt(step1.output, k2);
    var metadata = { format: 'CipherLab-Dash-v1', key1: k1, key2: k2, pad1: step1.padCount, pad2: step2.padCount,
      preparedLength: toChars(prepared).length, originalLength: toChars(plaintext).length };
    var ciphertext = step2.output.join('');
    return { mode: 'dash', plaintext: plaintext, key1: k1, key2: k2, prepared: prepared, step1: step1, step2: step2,
      intermediate: intermediate, ciphertext: ciphertext, metadata: metadata,
      package: { format: metadata.format, ciphertext: ciphertext, metadata: metadata } };
  }
  function decrypt(ciphertext, key1, key2, mode, metadata) {
    if (typeof ciphertext !== 'string' || !ciphertext.length) throw new Error('Ciphertext is empty. Paste ciphertext to decrypt.');
    // Also accept the complete JSON package in the ciphertext field.
    if (!metadata && /^\s*\{/.test(ciphertext)) {
      try { var pkg = JSON.parse(ciphertext); if (pkg && pkg.ciphertext && pkg.metadata) { metadata = pkg.metadata; ciphertext = pkg.ciphertext; key1 = metadata.key1; key2 = metadata.key2; } } catch (_) {}
    }
    if (typeof metadata === 'string' && metadata.trim()) { try { metadata = JSON.parse(metadata); } catch (_) { throw new Error('Padding metadata must be valid JSON.'); } }
    if (!metadata || metadata.format !== 'CipherLab-Dash-v1') throw new Error('Dash padding metadata is required. Use the complete cipher package or the last-encryption button.');
    var k1 = validateKey(key1 || metadata.key1, 'First key'), k2 = validateKey(key2 || metadata.key2, 'Second key');
    if (k1 !== metadata.key1 || k2 !== metadata.key2) throw new Error('The keys do not match the keys recorded in the padding metadata.');
    var p1 = Number(metadata.pad1), p2 = Number(metadata.pad2);
    if (!Number.isInteger(p1) || !Number.isInteger(p2) || p1 < 0 || p1 >= k1.length || p2 < 0 || p2 >= k2.length) throw new Error('Padding metadata is invalid.');
    var undo2 = transposeDecrypt(toChars(ciphertext), k2), after2 = undo2.output.slice();
    if (p2 && after2.slice(-p2).some(function (ch) { return ch !== '-'; })) throw new Error('Second-stage padding does not match the supplied metadata.');
    if (p2) after2.length -= p2;
    var undo1 = transposeDecrypt(after2, k1), preparedChars = undo1.output.slice();
    if (p1 && preparedChars.slice(-p1).some(function (ch) { return ch !== '-'; })) throw new Error('First-stage padding does not match the supplied metadata.');
    if (p1) preparedChars.length -= p1;
    var prepared = preparedChars.join(''), plaintext = restorePlaintext(prepared);
    if (metadata.preparedLength != null && preparedChars.length !== Number(metadata.preparedLength)) throw new Error('Recovered message length does not match metadata.');
    return { mode: 'dash', key1: k1, key2: k2, undo2: undo2, undo1: undo1,
      intermediate: after2.join(''), prepared: prepared, plaintext: plaintext, metadata: metadata };
  }
  var TEST_CASES = [
    { name: 'SEND HELP NOW', text: 'SEND HELP NOW', k1: 'ZEBRA', k2: 'SECURITY' },
    { name: 'Classroom matrix example message', text: 'MEET ME AT NOON', k1: 'ZEBRA', k2: 'SECURITY' },
    { name: 'HELLO WORLD', text: 'HELLO WORLD', k1: 'ZEBRA', k2: 'LOCK' },
    { name: 'I LOVE CIPHER', text: 'I LOVE CIPHER', k1: 'ZEBRA', k2: 'SECURITY' },
    { name: 'Single character', text: 'A', k1: 'ZEBRA', k2: 'LOCK' },
    { name: 'Literal hyphen and tilde', text: 'A-B ~ C', k1: 'KEY', k2: 'ZEBRA' },
    { name: 'Punctuation and numbers', text: 'Meet me at 9pm!', k1: 'CIPHER', k2: 'ZEBRA' },
    { name: 'Multiple spaces', text: 'a  b   c', k1: 'KEY', k2: 'LOCK' },
    { name: 'Exact row fit', text: 'ABCDE', k1: 'ZEBRA', k2: 'LOCK' },
    { name: 'Long message', text: 'The quick brown fox jumps over the lazy dog. '.repeat(8), k1: 'SECURITY', k2: 'LAB' },
    { name: 'Duplicate key letters', text: 'MEET ME AT THE LIBRARY', k1: 'BANANA', k2: 'LETTER' }
  ];
  function runTests() {
    var results = [];
    var zr = keyRanking('ZEBRA').ranks.join(',');
    results.push({ name: 'ZEBRA ranks are 5,3,2,4,1', pass: zr === '5,3,2,4,1', detail: zr });
    TEST_CASES.forEach(function (t) {
      try { var e = encrypt(t.text, t.k1, t.k2), d = decrypt(e.ciphertext, t.k1, t.k2, 'dash', e.metadata);
        results.push({ name: 'Round trip: ' + t.name, pass: d.plaintext === t.text && e.step1.matrix.every(function (r) { return r.length === e.step1.cols; }) && e.step2.matrix.every(function (r) { return r.length === e.step2.cols; }), detail: e.ciphertext });
      } catch (err) { results.push({ name: 'Round trip: ' + t.name, pass: false, detail: err.message }); }
    });
    var errors = [
      ['Empty plaintext rejected', function () { encrypt('', 'ZEBRA', 'KEY'); }],
      ['Missing metadata rejected', function () { decrypt('ABC-', 'ZEBRA', 'KEY'); }],
      ['Invalid key rejected', function () { encrypt('abc', 'ZE8RA', 'KEY'); }]
    ];
    errors.forEach(function (x) { var threw = false; try { x[1](); } catch (_) { threw = true; } results.push({ name: x[0], pass: threw, detail: threw ? 'error raised' : 'no error' }); });
    return results;
  }
  var api = { MIN_KEY: MIN_KEY, MAX_KEY: MAX_KEY, validateKey: validateKey, keyRanking: keyRanking,
    transposeEncrypt: transposeEncrypt, transposeDecrypt: transposeDecrypt, encrypt: encrypt, decrypt: decrypt,
    preparePlaintext: preparePlaintext, restorePlaintext: restorePlaintext, toChars: toChars, TEST_CASES: TEST_CASES, runTests: runTests };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CipherLab = api;
})(typeof window !== 'undefined' ? window : globalThis);
