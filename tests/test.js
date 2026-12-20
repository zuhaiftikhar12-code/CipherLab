// Run with: node tests/test.js
const C = require('../js/cipher.js');
let failures = 0;
const results = C.runTests();
results.forEach(r => {
  console.log((r.pass ? 'PASS' : 'FAIL') + '  ' + r.name);
  if (!r.pass) { failures++; console.log('      ' + r.detail); }
});
const alphabet = 'abcdefghijklmnopqrstuvwxyz ABCDEFGHIJ0123456789.,!?-~\n\t';
const keyChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const randomKey = () => Array.from({length: 2 + Math.floor(Math.random() * 12)}, () => keyChars[Math.floor(Math.random() * keyChars.length)]).join('');
let randomFailures = 0;
for (let i = 0; i < 2000; i++) {
  const len = 1 + Math.floor(Math.random() * 200);
  const message = Array.from({length: len}, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
  const k1 = randomKey(), k2 = randomKey();
  try {
    const encrypted = C.encrypt(message, k1, k2);
    const decrypted = C.decrypt(encrypted.ciphertext, k1, k2, 'dash', encrypted.metadata);
    if (decrypted.plaintext !== message) randomFailures++;
  } catch (e) { randomFailures++; }
}
console.log('Random round trips failed: ' + randomFailures + ' / 2000');
// Package import test
const sample = C.encrypt('SEND HELP NOW', 'ZEBRA', 'SECURITY');
const fromPackage = C.decrypt(JSON.stringify(sample.package));
const packagePass = fromPackage.plaintext === 'SEND HELP NOW';
console.log((packagePass ? 'PASS' : 'FAIL') + '  Complete package can be pasted for decryption');
if (!packagePass) failures++;
// Metadata must not be silently guessed.
let metadataRejected = false;
try { C.decrypt(sample.ciphertext, 'ZEBRA', 'SECURITY'); } catch (_) { metadataRejected = true; }
console.log((metadataRejected ? 'PASS' : 'FAIL') + '  Missing padding metadata is rejected');
if (!metadataRejected) failures++;
console.log(failures === 0 && randomFailures === 0 ? '\nALL TESTS PASSED' : '\nSOME TESTS FAILED');
process.exit(failures === 0 && randomFailures === 0 ? 0 : 1);
