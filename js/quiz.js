/* =====================================================================
   quiz.js - quiz questions, viva questions and their interface
   To add a question, copy one object in QUIZ or VIVA and edit the text.
   In QUIZ, "answer" is the index (starting from 0) of the correct option.
   ===================================================================== */
(function (root) {
  'use strict';

  var QUIZ = [
    { q: 'What does a transposition cipher change?', o: ['The letters themselves', 'The positions of the letters', 'The language of the message', 'The length of the message'], a: 1,
      e: 'Transposition rearranges positions. Substitution is the one that changes letters.' },
    { q: 'In a columnar transposition, what does the key length decide?', o: ['The number of rows', 'The number of columns', 'The number of padding letters', 'The language'], a: 1,
      e: 'Each key letter heads one column, so key length = number of columns.' },
    { q: 'For the key ZEBRA, in which column order are the columns read?', o: ['1, 2, 3, 4, 5', '5, 4, 3, 2, 1', '5, 3, 2, 4, 1', '1, 3, 5, 2, 4'], a: 2,
      e: 'A=column 5, B=column 3, E=column 2, R=column 4, Z=column 1.' },
    { q: 'What are the column ranks (by column) for BANANA in this project?', o: ['1,2,3,4,5,6', '4,1,5,2,6,3', '2,1,4,3,6,5', '4,3,5,2,6,1'], a: 1,
      e: 'The three A\'s get 1,2,3 left to right, then B=4, then the two N\'s get 5 and 6.' },
    { q: 'How are duplicate key letters ranked?', o: ['Right-most first', 'Randomly', 'Left-most first', 'They are removed from the key'], a: 2,
      e: 'The left-most copy of a repeated letter gets the smaller rank.' },
    { q: 'In double columnar transposition, the second transposition uses as input:', o: ['The original plaintext', 'The output of the first transposition', 'The first key only', 'A random string'], a: 1,
      e: 'Intermediate text from step one is the input of step two.' },
    { q: 'During decryption, which transposition is undone first?', o: ['The first one', 'The second one', 'Both at once', 'Neither'], a: 1,
      e: 'It was applied last, so it must be reversed first. Last in, first out.' },
    { q: 'A message has 17 characters and the key has 5 letters. How many rows does the matrix have?', o: ['3', '4', '5', '17'], a: 1,
      e: '17 / 5 rounds up to 4 rows. In this project variant, the last row is completed with 3 dashes.' },
    { q: 'Why does the decryptor need to know the message length?', o: ['To choose the font', 'To work out how many cells each column has', 'To change the key', 'To count the keys'], a: 1,
      e: 'With n characters and k columns, the first (n mod k) columns have one extra cell.' },
    { q: 'How are original spaces represented before dash-based encryption?', o: ['As X', 'As a dash (-)', 'They are deleted', 'As a zero'], a: 1,
      e: 'Each original space is converted to a visible dash before the first matrix is filled.' },
    { q: 'Why does the dash-based project store padding metadata?', o: ['To change the key', 'To distinguish artificial padding dashes from original separator dashes', 'To hide punctuation', 'To shorten the ciphertext'], a: 1,
      e: 'The metadata records the number of artificial dashes added at each stage, so only padding is removed during decryption.' },
    { q: 'What does letter-frequency analysis show on a transposition ciphertext?', o: ['Frequencies identical to the plaintext', 'Completely flat frequencies', 'Frequencies of the key', 'Nothing at all'], a: 0,
      e: 'Characters are not changed, so counts stay the same. This reveals that the cipher is a transposition.' },
    { q: 'Does frequency analysis alone recover the column order?', o: ['Yes, always', 'No, it mainly identifies the cipher type', 'Yes, but only for long keys', 'Only for numbers'], a: 1,
      e: 'It confirms a transposition. Finding the order needs extra clues such as letter pairs and word fragments.' },
    { q: 'What is a brute-force attack?', o: ['Guessing the plaintext language', 'Trying every possible key', 'Breaking the computer', 'Reading the key from memory'], a: 1,
      e: 'The attacker tests all keys until the result looks like real text.' },
    { q: 'Roughly how many column-order combinations can two 8-column keys give?', o: ['64', '40,320', 'About 1.6 billion', 'Infinite'], a: 2,
      e: '(8!)^2 = 40,320 x 40,320 = 1,625,702,400. Small for a modern computer.' },
    { q: 'Why is a known-plaintext attack powerful here?', o: ['It reveals the font used', 'For a fixed length, the whole cipher is one fixed permutation that can be read off', 'It guesses the user\'s password', 'It deletes the ciphertext'], a: 1,
      e: 'Comparing positions of characters in known plaintext and ciphertext reveals the permutation, even without the keys.' },
    { q: 'What is the best chosen plaintext for revealing the permutation?', o: ['AAAAAAAA', 'A message of all different characters', 'An empty message', 'Only spaces'], a: 1,
      e: 'Distinct characters let you see exactly where each position moved.' },
    { q: 'Which is a good practice when picking the two keys?', o: ['Use the same key twice', 'Use short dictionary words', 'Use long, unrelated, unpredictable keys', 'Use your name'], a: 2,
      e: 'Long independent keys enlarge the key space and avoid obvious guesses.' },
    { q: 'What should be used for real-world security instead of this cipher?', o: ['Caesar cipher', 'AES-GCM (authenticated encryption)', 'A longer key for the same cipher', 'Base64'], a: 1,
      e: 'AES-GCM provides confidentiality and detects tampering. Base64 is only an encoding.' },
    { q: 'Is Double Columnar Transposition secure for modern sensitive data?', o: ['Yes, two keys make it unbreakable', 'Yes, if the key is long', 'No, it is for history and education', 'Only on HTTPS sites'], a: 2,
      e: 'It leaks length and frequencies and falls to cryptanalysis. It is not a modern secure cipher.' },
    { q: 'Which statement about its real-life use is accurate?', o: ['It protects modern online banking', 'It is used in secure messaging apps today', 'It was used historically by hand and is used for teaching and puzzles', 'It is the basis of HTTPS'], a: 2,
      e: 'Its uses are historical and educational, not in modern production security.' },
    { q: 'Substitution differs from transposition because substitution:', o: ['Moves letters but never changes them', 'Replaces letters with other symbols', 'Needs no key', 'Cannot be decrypted'], a: 1,
      e: 'Substitution replaces; transposition rearranges.' }
  ];

  var VIVA = [
    ['What is Double Columnar Transposition Cipher?', 'It is a classical cipher that applies a columnar transposition twice. The message is written in a grid under a key, columns are read in the alphabetical order of the key, and the result is put through the same process again with a second key.'],
    ['Why is it called a transposition cipher?', 'Because it transposes (rearranges) the positions of characters. No character is replaced; "HELLO" and its ciphertext contain exactly the same letters.'],
    ['What is the difference between substitution and transposition?', 'Substitution changes the letters (A becomes D). Transposition keeps the letters and changes their order. Substitution hides frequencies; transposition keeps them.'],
    ['Why are two keys used?', 'One columnar transposition is a simple permutation and is easier to solve. Applying two creates a more complicated combined permutation, so it is harder to find by hand. It improves resistance, but it does not make the cipher modern-secure.'],
    ['How is the key order determined?', 'Rank the key letters alphabetically (A first). If a letter repeats, the left-most copy gets the smaller rank. Then read the column with rank 1 first, then rank 2, and so on. Example: ZEBRA gives read order 5,3,2,4,1.'],
    ['How does encryption work, step by step?', '1) Validate the keys. 2) Write the plaintext row by row in a grid whose width is the key length. 3) Read columns top to bottom in key-rank order. 4) Use that output as input for the second key and repeat. The second output is the ciphertext.'],
    ['How does decryption work?', 'Reverse the order. First undo the second transposition: compute each column length from the message length, cut the ciphertext into columns following key-2 ranking, put them back and read row by row. That gives the intermediate text. Then do the same with key 1 to get the plaintext.'],
    ['How do you handle an incomplete last row?', 'In this project variant, every row that starts is completed with dash characters. The number of artificial padding dashes is recorded separately for each transposition.'],
    ['What is padding and does your project use it?', 'This project uses dash padding to complete each utilized row. It records the artificial padding count separately for each transposition, so decryption can remove only those added dashes. It does not use X-padding.'],
    ['What happens to spaces and punctuation?', 'Original spaces are represented by dashes during encryption and restored after decryption. Punctuation and numbers are preserved. Literal hyphens and tildes are escaped so they are not confused with separator or padding dashes.'],
    ['What are the rules for a valid key?', 'Only letters A-Z (case does not matter), no spaces, digits or symbols, length between 2 and 30. Empty or invalid keys show a clear error message.'],
    ['What is a brute-force attack?', 'Trying every possible key until the output looks like real language. For transposition the key space is small because only the column order matters; two 8-letter keys give about 1.6 billion combinations.'],
    ['What is frequency analysis and does it break this cipher?', 'Counting letter frequencies. Here the frequencies are unchanged, so it shows the cipher is a transposition. By itself it does not give the column order; the attacker also needs other clues such as common letter pairs and words.'],
    ['What is a known-plaintext attack?', 'The attacker knows some plaintext and its ciphertext. For a fixed message length the whole double cipher is one fixed permutation, so the attacker can read it off from the position changes without knowing the keys.'],
    ['What is a chosen-plaintext attack?', 'The attacker chooses messages to be encrypted. Sending a message of all different characters shows the exact permutation for that length in one go.'],
    ['What is statistical or structural analysis?', 'Using language statistics (index of coincidence, letter-pair scores) and the cipher structure to test and improve guesses. Historically, messages of equal length were lined up and solved together (multiple anagramming).'],
    ['Is this cipher secure today?', 'No. It leaks length and frequencies, has a small key space, and has no authentication. It is good for learning and history, not for protecting real data.'],
    ['What are its limitations?', 'It keeps the original characters, leaks length and frequencies, is weak with short or predictable keys, falls to cryptanalysis, and gives no integrity or authentication.'],
    ['What are the countermeasures?', 'Long unpredictable keys, avoiding repeated or obvious keys, independent keys, limiting plaintext/ciphertext pairs, and for real security using modern authenticated encryption such as AES-GCM.'],
    ['What are its real-world applications?', 'Historical manual military and diplomatic use, cryptography education, and puzzles. It is not used in modern banking or messaging.'],
    ['Why does using the same key twice weaken the cipher?', 'The two shuffles are then not independent and the combined permutation has more structure and is easier to describe. Two unrelated keys are better.'],
    ['What is a permutation?', 'A rearrangement of positions. Every encryption of a given length is a permutation, and decryption is its inverse.'],
    ['Why is the order of decryption reversed?', 'Because the last operation applied must be the first one removed: D = P1^-1 after P2^-1.'],
    ['How did you test your project?', 'A Node script and a built-in browser test runner check key ranking, a hand-calculated known answer, round trips for short/long text, spaces, punctuation, numbers, duplicate keys, uneven rows and same key twice, and error handling. Run them yourself and report the results shown on screen.'],
    ['What would you improve in the future?', 'Add a cryptanalysis demo (hill-climbing solver), support irregular or keyed-fill columnar variants, export steps as PDF, and add a comparison with modern ciphers such as AES.']
  ];

  /* ---------- quiz interface ---------- */
  var qs = { i: 0, score: 0, locked: false };

  function esc(s) { return root.Viz.esc(s); }

  function drawQuiz() {
    var box = document.getElementById('quizBox');
    if (qs.i >= QUIZ.length) {
      var pct = Math.round((qs.score / QUIZ.length) * 100);
      var msg = pct >= 80 ? 'Excellent! You are viva-ready.' : pct >= 50 ? 'Good start. Review the explanations and try again.' : 'Keep practising. Read the About and Viva sections, then retry.';
      box.innerHTML = '<h3>Your score: ' + qs.score + ' / ' + QUIZ.length + ' (' + pct + '%)</h3><p>' + msg + '</p>' +
        '<div class="btn-row"><button class="btn primary" id="quizRestart">Try again</button></div>';
      document.getElementById('quizRestart').addEventListener('click', function () { qs = { i: 0, score: 0, locked: false }; drawQuiz(); });
      return;
    }
    var q = QUIZ[qs.i];
    var h = '<div class="progress"><div style="width:' + (qs.i / QUIZ.length * 100) + '%"></div></div>' +
      '<div class="small">Question ' + (qs.i + 1) + ' of ' + QUIZ.length + '</div><h3>' + esc(q.q) + '</h3>';
    q.o.forEach(function (opt, idx) {
      h += '<button class="btn opt" data-i="' + idx + '">' + esc(opt) + '</button>';
    });
    h += '<div id="quizFb" class="small" style="margin-top:12px"></div><div class="btn-row"><button class="btn primary" id="quizNext" disabled>' +
      (qs.i === QUIZ.length - 1 ? 'See score' : 'Next question') + '</button></div>';
    box.innerHTML = h;
    qs.locked = false;

    box.querySelectorAll('.opt').forEach(function (b) {
      b.addEventListener('click', function () {
        if (qs.locked) return;
        qs.locked = true;
        var pick = Number(b.getAttribute('data-i'));
        var ok = pick === q.a;
        if (ok) qs.score++;
        box.querySelectorAll('.opt').forEach(function (bb, idx) {
          if (idx === q.a) bb.classList.add('right');
          else if (idx === pick) bb.classList.add('wrong');
        });
        document.getElementById('quizFb').textContent = (ok ? 'Correct. ' : 'Not quite. ') + q.e;
        document.getElementById('quizNext').disabled = false;
      });
    });
    document.getElementById('quizNext').addEventListener('click', function () { qs.i++; drawQuiz(); });
  }

  function drawViva() {
    var h = '';
    VIVA.forEach(function (v, i) {
      h += '<details class="viva"><summary>' + (i + 1) + '. ' + esc(v[0]) + '</summary><p>' + esc(v[1]) + '</p></details>';
    });
    document.getElementById('vivaList').innerHTML = h;
  }

  root.Quiz = { QUIZ: QUIZ, VIVA: VIVA, init: function () { drawQuiz(); drawViva(); } };
})(window);
