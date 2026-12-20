/* =====================================================================
   main.js - connects the buttons and text boxes to the cipher logic
   ===================================================================== */
(function () {
  'use strict';
  var C = window.CipherLab;
  var V = window.Viz;
  var esc = V.esc;
  var $ = function (id) { return document.getElementById(id); };
  var lastEnc = null; // remembers the last encryption for "Use last encryption"

  /* ---------- copy to clipboard (with fallback) ---------- */
  function copyText(text, btn) {
    function done() {
      var old = btn.textContent; btn.textContent = 'Copied';
      setTimeout(function () { btn.textContent = old; }, 1200);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ }
      document.body.removeChild(ta);
    }
  }

  function renderColumnOutputs(t) {
    var h = '<div class="result-label">Individual column outputs</div><div class="out-list">';
    t.order.forEach(function (col, index) {
      var value = t.matrix.map(function (row) { return row[col]; }).join('');
      h += '<p><b>Column ' + (col + 1) + ' (' + esc(t.letters[col]) + ', rank ' + (index + 1) + '):</b> <code>' + esc(value) + '</code></p>';
    });
    return h + '</div>';
  }

  /* ---------- build the HTML for an encryption result ---------- */
  function renderEncryption(enc) {
    var h = '<div class="card note"><b>Dash-based method:</b> spaces are shown as dashes. Every utilized row is full. Artificial padding is tracked separately: first stage = ' + enc.metadata.pad1 + ', second stage = ' + enc.metadata.pad2 + '.</div>';
    h += '<div class="card"><h3>Step 1: first transposition (key ' + esc(enc.key1) + ')</h3>' +
      '<p class="small">Prepared text: <b>' + esc(enc.prepared) + '</b>. Every started row is completed with dashes.</p>' +
      V.renderMatrix(enc.step1, { showOrder: true, padFrom: C.toChars(enc.prepared).length }) +
      '<div class="result-label">Column reading order: ' + enc.step1.order.map(function (c) { return c + 1; }).join(', ') + '</div>' +
      '<div class="result-label">First transposition result</div><div class="out">' + esc(enc.intermediate) + '</div></div>';
    h += '<div class="card"><h3>Step 2: second transposition (key ' + esc(enc.key2) + ')</h3>' +
      '<p class="small">The complete first output, including its visible dashes, is written into the second matrix.</p>' +
      V.renderMatrix(enc.step2, { showOrder: true, padFrom: C.toChars(enc.intermediate).length }) +
      '<div class="result-label">Column reading order: ' + enc.step2.order.map(function (c) { return c + 1; }).join(', ') + '</div>' +
      '<div class="result-label">Final ciphertext (dashes retained)</div><div class="out final" id="finalCipher">' + esc(enc.ciphertext) + '</div>' +
      '<p class="small">Padding metadata: ' + esc(JSON.stringify(enc.metadata)) + '</p>' +
      '<div class="copy-row"><button class="btn" id="copyCipher">Copy ciphertext</button><button class="btn" id="copyPackage">Copy complete cipher package</button></div></div>';
    return h;
  }

  /* ---------- Encryption lab ---------- */
  function doEncrypt() {
    $('encError').textContent = '';
    try {
      var enc = C.encrypt($('encText').value, $('encKey1').value, $('encKey2').value);
      lastEnc = enc;
      $('encOutput').innerHTML = renderEncryption(enc);
      $('copyCipher').addEventListener('click', function (e) { copyText(enc.ciphertext, e.target); });
      $('copyPackage').addEventListener('click', function (e) { copyText(JSON.stringify(enc.package, null, 2), e.target); });
    } catch (err) {
      $('encOutput').innerHTML = '';
      $('encError').textContent = err.message;
    }
  }

  /* ---------- Decryption lab ---------- */
  function doDecrypt() {
    $('decError').textContent = '';
    try {
      var d = C.decrypt($('decText').value, $('decKey1').value, $('decKey2').value, 'dash', $('decMetadata').value || (lastEnc && $('decText').value === lastEnc.ciphertext ? lastEnc.metadata : null));
      var h = '';
      h += '<div class="card"><h3>Step 1: reverse the second transposition (key ' + esc(d.key2) + ')</h3>' +
        '<p class="small">Column lengths: ' + d.undo2.colLen.join(', ') + '. Reconstruct the complete padded matrix using the second key.</p>' +
        '<h3>Step 2: reconstruct the matrix</h3>' + V.renderMatrix(d.undo2, {}) +
        '<h3>Step 3: recovered intermediate text (after removing stage-2 padding)</h3><div class="out">' + esc(d.intermediate) + '</div></div>';
      h += '<div class="card"><h3>Step 4: reverse the first transposition (key ' + esc(d.key1) + ')</h3>' +
        '<p class="small">Column lengths: ' + d.undo1.colLen.join(', ') + '.</p>' + V.renderMatrix(d.undo1, {}) +
        '<h3>Step 5: recovered prepared text</h3><div class="out">' + esc(d.prepared) + '</div>' +
        '<h3>Final plaintext (separator dashes restored to spaces)</h3><div class="out final" id="finalPlain">' + esc(d.plaintext) + '</div>' +
        '<div class="copy-row"><button class="btn" id="copyPlain">Copy plaintext</button></div></div>';
      $('decOutput').innerHTML = h;
      $('copyPlain').addEventListener('click', function (e) { copyText(d.plaintext, e.target); });
    } catch (err) {
      $('decOutput').innerHTML = '';
      $('decError').textContent = err.message;
    }
  }

  /* ---------- Key analysis ---------- */
  function drawKeys() {
    $('keyError').textContent = '';
    try {
      var key = C.validateKey($('keyInput').value, 'Key');
      var n = parseInt($('keyMsgLen').value, 10);
      var kr = C.keyRanking(key);
      var k = kr.letters.length;
      var h = '<div class="keybars">';
      kr.letters.forEach(function (l, i) {
        h += '<div class="keybar" style="height:' + Math.round(kr.ranks[i] / k * 100) + '%"><span>' + esc(l) + '</span><span>' + kr.ranks[i] + '</span></div>';
      });
      h += '</div><div class="table-wrap"><table class="tbl"><tr><th>Column</th>';
      kr.letters.forEach(function (l, i) { h += '<td>' + (i + 1) + '</td>'; });
      h += '</tr><tr><th>Letter</th>';
      kr.letters.forEach(function (l) { h += '<td>' + esc(l) + '</td>'; });
      h += '</tr><tr><th>Rank</th>';
      kr.ranks.forEach(function (r) { h += '<td>' + r + '</td>'; });
      h += '</tr></table></div><p>Columns are read in this order: <b>' + kr.order.map(function (c) { return c + 1; }).join(', ') + '</b>.</p>';
      if (n > 0) {
        var rows = Math.ceil(n / k);
        var pad = (k - (n % k)) % k;
        h += '<p>A message of <b>' + n + '</b> characters with a key of <b>' + k + '</b> letters gives <b>' + rows + '</b> complete row(s). ' +
          'The final row is filled with <b>' + pad + '</b> dash(es) when needed.</p>';
      }
      $('keyOutput').innerHTML = h;
    } catch (err) {
      $('keyOutput').innerHTML = '';
      $('keyError').textContent = err.message;
    }
  }

  /* ---------- Practice playground ---------- */
  var CHALLENGES = [
    { name: 'Easy: tiny message', text: 'HELLOWORLD', k1: 'BAC', k2: 'CAB' },
    { name: 'Easy: uneven last row', text: 'ATTACKATDAWN', k1: 'KEY', k2: 'AB' },
    { name: 'Medium: spaces and punctuation', text: 'MEET ME AT 9PM!', k1: 'ZEBRA', k2: 'LOCK' },
    { name: 'Medium: duplicate letters', text: 'LIBRARYENTRANCE', k1: 'BANANA', k2: 'CAT' },
    { name: 'Hard: same key twice', text: 'WE ARE DISCOVERED', k1: 'ZEBRA', k2: 'ZEBRA' }
  ];

  function loadChallenge() {
    var c = CHALLENGES[$('prChallenge').value];
    $('prText').value = c.text; $('prKey1').value = c.k1; $('prKey2').value = c.k2;
    $('prGuess').value = ''; $('prOutput').innerHTML = ''; $('prError').textContent = '';
  }

  function sortedChars(s) { return C.toChars(s).sort().join(''); }

  function checkAnswer(reveal) {
    $('prError').textContent = '';
    try {
      var text = $('prText').value, k1 = $('prKey1').value, k2 = $('prKey2').value;
      var enc = C.encrypt(text, k1, k2);
      var guess = $('prGuess').value;
      var h = '';
      if (!reveal) {
        if (guess === '') throw new Error('Type your predicted ciphertext first, or press "Show correct result".');
        var msg, good = false;
        var swapped = C.encrypt(text, k2, k1).ciphertext;
        var single2 = C.transposeEncrypt(C.toChars(text), C.validateKey(k2, 'Second key')).output.join('');
        var gLen = C.toChars(guess).length, eLen = C.toChars(enc.ciphertext).length;
        if (guess === enc.ciphertext) { good = true; msg = 'Correct! Your answer matches the final ciphertext.'; }
        else if (guess === enc.intermediate) msg = 'This is the result after only the FIRST transposition. Now put it into a second matrix using the second key.';
        else if (guess === swapped) msg = 'You used the keys in the wrong order. Key 1 is applied first, then key 2.';
        else if (guess === single2) msg = 'You applied only the second key to the plaintext. Do key 1 first, then key 2 on its output.';
        else if (gLen !== eLen) msg = 'Length problem: the ciphertext must have ' + eLen + ' characters (spaces and punctuation count) but yours has ' + gLen + '.';
        else if (sortedChars(guess) !== sortedChars(enc.ciphertext)) msg = 'Your answer uses different characters. A transposition only rearranges the original characters, so you dropped or changed some.';
        else {
          var a = C.toChars(guess), b = C.toChars(enc.ciphertext), i = 0;
          while (a[i] === b[i]) i++;
          msg = 'Same characters, wrong order. The first difference is at position ' + (i + 1) + ': expected "' + b[i] + '" but you wrote "' + a[i] + '". Check the column reading order (ranks) and the uneven last row.';
        }
        h += '<div class="card ' + (good ? 'good' : 'bad') + '">' + esc(msg) + '</div>';
        if (!good) h += '<div class="card note"><b>Hint:</b> after key 1 you should have <div class="out">' + esc(enc.intermediate) + '</div><p class="small">Press "Show correct result" to see both matrices.</p></div>';
      } else {
        h += renderEncryption(enc).replace(/id="copyCipher"/, 'id="prCopy"').replace(/id="finalCipher"/, '');
      }
      $('prOutput').innerHTML = h;
      var cp = $('prCopy'); if (cp) cp.addEventListener('click', function (e) { copyText(enc.ciphertext, e.target); });
    } catch (err) {
      $('prOutput').innerHTML = '';
      $('prError').textContent = err.message;
    }
  }

  /* ---------- Tests ---------- */
  function showTests() {
    var res = C.runTests(), pass = 0, h = '';
    res.forEach(function (r) {
      if (r.pass) pass++;
      h += '<div class="t-row"><span class="' + (r.pass ? 't-pass' : 't-fail') + '">' + (r.pass ? 'PASS' : 'FAIL') + '</span><span>' + esc(r.name) + '</span></div>';
    });
    h = '<h3>' + pass + ' of ' + res.length + ' tests passed</h3>' + h;
    $('testOutput').innerHTML = h;
  }

  /* ---------- Home page animation ---------- */
  function heroGrid() {
    var box = $('heroGrid'), text = 'DOUBLECOLUMNARTRANSPOSITIONS', cells = [];
    text.split('').forEach(function (ch) { var s = document.createElement('span'); s.textContent = ch; box.appendChild(s); cells.push(s); });
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var order = [4, 2, 1, 3, 0, 6, 5], step = 0; // column read order for the animation
    setInterval(function () {
      cells.forEach(function (c) { c.classList.remove('on'); });
      var col = order[step % 7];
      for (var r = 0; r < 4; r++) cells[r * 7 + col].classList.add('on');
      step++;
    }, 1100);
  }

  /* ---------- Start everything ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    // Navigation (mobile menu)
    $('navToggle').addEventListener('click', function () { $('navLinks').classList.toggle('open'); });
    $('navLinks').addEventListener('click', function () { $('navLinks').classList.remove('open'); });

    // Encryption lab
    $('encBtn').addEventListener('click', doEncrypt);
    $('encClear').addEventListener('click', function () {
      $('encText').value = ''; $('encKey1').value = ''; $('encKey2').value = ''; $('encMode').value = 'dash';
      $('encOutput').innerHTML = ''; $('encError').textContent = '';
    });
    $('encExample').addEventListener('click', function () {
      $('encText').value = 'MEET ME AT THE LIBRARY AT 9PM!';
      $('encKey1').value = 'ZEBRA'; $('encKey2').value = 'SECURITY'; $('encMode').value = 'dash';
      doEncrypt();
    });

    // Decryption lab
    $('decBtn').addEventListener('click', doDecrypt);
    $('decClear').addEventListener('click', function () {
      $('decText').value = ''; $('decKey1').value = ''; $('decKey2').value = ''; $('decMetadata').value = '';
      $('decOutput').innerHTML = ''; $('decError').textContent = '';
    });
    $('decFromEnc').addEventListener('click', function () {
      if (!lastEnc) { $('decError').textContent = 'Encrypt something in the Encryption lab first.'; return; }
      $('decText').value = lastEnc.ciphertext; $('decKey1').value = lastEnc.key1;
      $('decKey2').value = lastEnc.key2; $('decMode').value = 'dash'; $('decMetadata').value = JSON.stringify(lastEnc.metadata, null, 2);
      doDecrypt();
    });

    // Key analysis
    $('keyInput').addEventListener('input', drawKeys);
    $('keyMsgLen').addEventListener('input', drawKeys);
    drawKeys();

    // Practice
    CHALLENGES.forEach(function (c, i) {
      var o = document.createElement('option'); o.value = i; o.textContent = c.name; $('prChallenge').appendChild(o);
    });
    $('prChallenge').addEventListener('change', loadChallenge);
    $('prCheck').addEventListener('click', function () { checkAnswer(false); });
    $('prReveal').addEventListener('click', function () { checkAnswer(true); });
    $('prClear').addEventListener('click', loadChallenge);
    loadChallenge();

    // Tests, quiz, visualization, hero
    $('runTests').addEventListener('click', showTests);
    window.Quiz.init();
    V.initViz();
    heroGrid();

    // Icons (skipped quietly if the icon library could not load)
    if (window.lucide) window.lucide.createIcons();
  });
})();
