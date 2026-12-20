/* =====================================================================
   visualization.js - draws matrices and runs the step-by-step viewer
   ===================================================================== */
(function (root) {
  'use strict';

  // Escape text so it is safe to put inside HTML.
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Make invisible characters visible inside matrix cells.
  function vis(ch) {
    if (ch === ' ') return '\u2423';   // open box = space
    if (ch === '\n') return '\u21B5';  // return arrow = newline
    if (ch === '\t') return '\u21E5';  // tab arrow
    return esc(ch);
  }

  /* renderMatrix(t, opts)
     t = result of CipherLab.transposeEncrypt or transposeDecrypt
     opts.showOrder = true -> print the reading number inside each cell (encryption)
     opts.readIndex = number -> only show cells read so far (for animation)
     opts.padFrom   = index of first artificial dash-padding cell  */
  function renderMatrix(t, opts) {
    opts = opts || {};
    var cols = t.cols, rows = t.matrix.length;
    var readNo = {};
    if (t.readOrder) {
      t.readOrder.forEach(function (rc, i) { readNo[rc[0] + ',' + rc[1]] = i + 1; });
    }
    var html = '<div class="matrix-wrap"><table class="matrix"><thead><tr>';
    t.letters.forEach(function (l) { html += '<th>' + esc(l) + '</th>'; });
    html += '</tr><tr>';
    t.ranks.forEach(function (r) { html += '<th class="rank">' + r + '</th>'; });
    html += '</tr></thead><tbody>';
    for (var r = 0; r < rows; r++) {
      html += '<tr>';
      for (var c = 0; c < cols; c++) {
        if (c < t.matrix[r].length) {
          var flat = r * cols + c;
          var cls = (opts.padFrom != null && flat >= opts.padFrom) ? ' class="pad"' : '';
          var idx = (opts.showOrder && readNo[r + ',' + c]) ? '<span class="idx">' + readNo[r + ',' + c] + '</span>' : '';
          html += '<td data-r="' + r + '" data-c="' + c + '"' + cls + '>' + vis(t.matrix[r][c]) + idx + '</td>';
        } else {
          html += '<td class="empty">.</td>';
        }
      }
      html += '</tr>';
    }
    html += '</tbody></table></div>';
    return html;
  }

  /* ---------- step-by-step viewer ---------- */
  var state = { enc: null, step: 0, timer: null };
  var TITLES = [
    'Step 1 of 6: Original plaintext',
    'Step 2 of 6: Replace spaces with dashes',
    'Step 3 of 6: Complete matrix 1 (key 1)',
    'Step 4 of 6: Read matrix 1 in key order',
    'Step 5 of 6: Complete matrix 2 (key 2)',
    'Step 6 of 6: Read matrix 2 to get ciphertext'
  ];

  function plainRow(chars) {
    var h = '<div class="matrix-wrap"><table class="matrix"><tr>';
    chars.forEach(function (ch) { h += '<td>' + vis(ch) + '</td>'; });
    return h + '</tr></table></div>';
  }

  function stopTimer() { if (state.timer) { clearInterval(state.timer); state.timer = null; } }

  function drawStep(stage) {
    var e = state.enc, s = state.step, html = '', C = root.CipherLab;
    document.getElementById('vizCount').textContent = TITLES[s];
    document.getElementById('vizPrev').disabled = (s === 0);
    document.getElementById('vizNext').disabled = (s === 5);

    if (s === 0) {
      html += '<h3>Original plaintext</h3>' + plainRow(C.toChars(e.plaintext)) +
        '<p>Original spaces are preserved at this stage.</p>';
    } else if (s === 1) {
      html += '<h3>Prepared plaintext</h3><div class="out">' + esc(e.prepared) + '</div>' +
        '<p>Each original space becomes a dash. Literal hyphens and tildes are escaped so they cannot be confused with separators or padding.</p>';
    } else if (s === 2) {
      html += '<h3>Matrix 1: key ' + esc(e.key1) + '</h3>' + renderMatrix(e.step1, { padFrom: C.toChars(e.prepared).length }) +
        '<p>Write left to right, row by row. Every started row is completed with dashes. Artificial padding in this matrix: ' + e.metadata.pad1 + '.</p>';
    } else if (s === 3) {
      html += '<h3>Reading matrix 1</h3>' + renderMatrix(e.step1, { showOrder: true, padFrom: C.toChars(e.prepared).length }) +
        '<p>Read columns by ascending rank: ' + e.step1.order.map(function (c) { return c + 1; }).join(', ') + '.</p>' +
        '<div class="result-label">First transposition result</div><div class="out">' + esc(e.intermediate) + '</div>';
    } else if (s === 4) {
      html += '<h3>Matrix 2: key ' + esc(e.key2) + '</h3>' + renderMatrix(e.step2, { padFrom: C.toChars(e.intermediate).length }) +
        '<p>The complete intermediate output is written into matrix 2. Artificial padding in this matrix: ' + e.metadata.pad2 + '.</p>';
    } else {
      html += '<h3>Reading matrix 2</h3>' + renderMatrix(e.step2, { showOrder: true, padFrom: C.toChars(e.intermediate).length }) +
        '<p>Read columns by ascending rank: ' + e.step2.order.map(function (c) { return c + 1; }).join(', ') + '.</p>' +
        '<div class="result-label">Final ciphertext</div><div class="out final">' + esc(e.ciphertext) + '</div>' +
        '<p>Both padding counts are stored in the cipher package so decryption can remove only artificial padding.</p>';
    }
    stage.innerHTML = html;
  }

  // Animate: light up cells one by one in reading order (only on steps 3 and 5).
  function animate() {
    stopTimer();
    var s = state.step;
    if (s !== 3 && s !== 5) { alert('Go to step 4 or step 6 first, then press Animate.'); return; }
    var t = (s === 3) ? state.enc.step1 : state.enc.step2;
    var cells = document.querySelectorAll('#vizStage .matrix td[data-r]');
    cells.forEach(function (c) { c.classList.remove('pulse'); });
    var i = 0;
    state.timer = setInterval(function () {
      if (i >= t.readOrder.length) { stopTimer(); return; }
      var rc = t.readOrder[i];
      var cell = document.querySelector('#vizStage .matrix td[data-r="' + rc[0] + '"][data-c="' + rc[1] + '"]');
      if (cell) cell.classList.add('pulse');
      i++;
    }, 220);
  }

  function build() {
    stopTimer();
    var err = document.getElementById('vizError');
    err.textContent = '';
    try {
      state.enc = root.CipherLab.encrypt(
        document.getElementById('vizText').value,
        document.getElementById('vizKey1').value,
        document.getElementById('vizKey2').value);
      drawStep(document.getElementById('vizStage'));
    } catch (e) {
      err.textContent = e.message;
      document.getElementById('vizStage').innerHTML = '';
      state.enc = null;
    }
  }

  function initViz() {
    var stage = document.getElementById('vizStage');
    ['vizText', 'vizKey1', 'vizKey2'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', function () { state.step = Math.min(state.step, 5); build(); });
    });
    document.getElementById('vizNext').addEventListener('click', function () {
      if (state.enc && state.step < 5) { stopTimer(); state.step++; drawStep(stage); }
    });
    document.getElementById('vizPrev').addEventListener('click', function () {
      if (state.enc && state.step > 0) { stopTimer(); state.step--; drawStep(stage); }
    });
    document.getElementById('vizPlay').addEventListener('click', function () { if (state.enc) animate(); });
    build();
  }

  root.Viz = { esc: esc, vis: vis, renderMatrix: renderMatrix, initViz: initViz };
})(window);
