# CipherLab Project Guide

## 1. Introduction

CipherLab is an educational website that demonstrates a custom dash-based Double Columnar Transposition Cipher. The website visualizes two matrix transpositions, shows key ranking, reverses the operations during decryption, and includes practice, quiz, viva, and tests.

## 2. Problem statement

A normal columnar transposition writes text into a matrix and reads columns in key order. This project uses a specific classroom rule: spaces are represented by dashes, and every row that is started must be completed with dashes. Because some dashes represent original spaces while others are artificial padding, the implementation records padding metadata for both transposition stages.

## 3. Objectives

- Demonstrate two successive columnar transpositions.
- Use the ZEBRA ranking correctly.
- Display dash separators and row-completion padding.
- Reverse both stages in the correct order.
- Recover the exact original message, including punctuation and whitespace.
- Provide interactive visualization and learning resources.

## 4. Key ranking

For key `ZEBRA`, alphabetical ranks are:

| Column | 1 | 2 | 3 | 4 | 5 |
|---|---:|---:|---:|---:|---:|
| Letter | Z | E | B | R | A |
| Rank | 5 | 3 | 2 | 4 | 1 |

The read order is column 5, then 3, then 2, then 4, then 1. Repeated letters use left-to-right tie-breaking.

## 5. Dash-based algorithm

### 5.1 Preparing plaintext

- Original spaces become `-`.
- Literal hyphens become `~H`.
- Literal tildes become `~T`.
- Other characters are preserved.

The escaping ensures a literal hyphen is not confused with a word separator or padding dash.

### 5.2 Completing a matrix row

For a key of width `k` and an input of length `n`, artificial padding is:

`padCount = (k - (n mod k)) mod k`

Append `padCount` dashes to the input. The resulting matrix has `n + padCount` cells and all utilized rows are full. The padding count is stored separately for each stage.

### 5.3 Double encryption

1. Prepare plaintext and fill matrix 1 using key 1.
2. Read matrix 1 columns in ascending key-rank order.
3. Fill matrix 2 using the complete first-stage output and key 2.
4. Read matrix 2 columns in ascending key-rank order.
5. Return ciphertext and metadata (`pad1`, `pad2`, keys, and lengths).

### 5.4 Decryption

1. Rebuild the complete second matrix from ciphertext and key 2.
2. Read rows to undo stage 2 and remove exactly the recorded `pad2` trailing dashes.
3. Rebuild the complete first matrix using key 1.
4. Read rows to undo stage 1 and remove exactly `pad1` trailing dashes.
5. Decode `~H` and `~T`, then convert remaining separator dashes to spaces.

The required correctness property is:

`decrypt(encrypt(message, key1, key2)) === message`

The complete cipher package carries metadata. Ciphertext-only decryption must not guess padding counts.

## 6. Flowcharts

### Encryption

```mermaid
flowchart TD
  A[Original plaintext] --> B[Escape literal hyphen and tilde]
  B --> C[Convert spaces to dashes]
  C --> D[Fill matrix 1 and complete row with dashes]
  D --> E[Read columns using key 1 ranks]
  E --> F[Fill matrix 2 and complete row with dashes]
  F --> G[Read columns using key 2 ranks]
  G --> H[Ciphertext plus padding metadata]
```

### Decryption

```mermaid
flowchart TD
  A[Ciphertext and metadata] --> B[Rebuild matrix 2]
  B --> C[Reverse second transposition]
  C --> D[Remove stage 2 artificial padding]
  D --> E[Rebuild matrix 1]
  E --> F[Reverse first transposition]
  F --> G[Remove stage 1 artificial padding]
  G --> H[Restore literal hyphens and spaces]
  H --> I[Original plaintext]
```

## 7. Important JavaScript functions

- `validateKey(key, label)`: checks that a key contains 2–30 letters A–Z.
- `keyRanking(key)`: calculates alphabetical ranks and reading order, using left-to-right tie-breaking.
- `preparePlaintext(text)`: converts spaces to dashes and escapes literal `-` and `~` characters.
- `restorePlaintext(text)`: reverses the escaping and restores original spaces.
- `transposeEncrypt(chars, key)`: pads a row to full width, builds the matrix, and reads columns by key rank.
- `transposeDecrypt(chars, key)`: rebuilds a rectangular matrix from equally sized columns and reads it row by row.
- `encrypt(plaintext, key1, key2)`: performs both transpositions and creates the metadata/package.
- `decrypt(ciphertext, key1, key2, mode, metadata)`: reverses stage 2 then stage 1 and restores the original text.
- `runTests()`: runs deterministic tests for key ranking, round trips, and invalid input.
- `renderMatrix(...)` in `visualization.js`: renders matrix cells and column reading order.
- `doEncrypt()` and `doDecrypt()` in `main.js`: connect the interface to the cipher engine.

## 8. Website sections

- Home: project overview.
- About: explanation of the cipher.
- Encrypt Lab: two-stage encryption, matrices, visible dashes, and package copying.
- Decrypt Lab: reverse matrices and exact plaintext recovery.
- Visualization: step-by-step encryption animation.
- Keys: key ranks and reading order.
- Security: strengths and limitations.
- Uses: educational and historical context.
- Practice: user challenges.
- Quiz: multiple-choice assessment.
- Viva: oral-exam preparation.
- Tests: built-in automated checks.

## 9. Testing

Run:

```bash
node tests/test.js
```

The test script includes sample round trips, special characters, multiple spaces, duplicate-letter keys, exact and incomplete row cases, complete-package decryption, metadata rejection, and 2,000 randomized round trips. Only report the results printed by the actual test run.

## 10. Advantages and limitations

Advantages:
- Makes the matrix and column order easy to understand.
- Shows row completion explicitly with dashes.
- Preserves spaces and supported characters through reversible escaping.
- Metadata allows exact removal of artificial padding.

Limitations:
- This is an educational classical cipher, not modern cryptographic protection.
- The complete cipher package or its padding metadata is required for reliable decryption.
- The dash-based row-completion rule is a project-specific convention.

## 11. Presentation script (approximately 5–7 minutes)

Good morning. My project is CipherLab, an educational website for the Double Columnar Transposition Cipher. The purpose is to explain how a message can be rearranged using two columnar transpositions and how the process can be reversed.

The first key used in the demonstration is ZEBRA. Its alphabetical ranks are 5, 3, 2, 4, 1, so columns are read in the order 5, 3, 2, 4, 1. A second key is then applied to the first transposition output.

Our project follows a dash-based classroom variant. Before encryption, spaces are displayed as dashes. Whenever a row is started, it is completed with dashes rather than leaving empty cells. We do not use X-padding. Since a dash can represent either an original space or artificial padding, the program records the padding count separately for each of the two stages.

During decryption, the second transposition is reversed first. The program reconstructs its matrix, reads it row by row, and removes only the recorded second-stage padding. It then reverses the first transposition and removes the first-stage padding. Finally, it restores original spaces and any escaped literal hyphens or tildes. This allows the original message to be recovered exactly.

The website also includes an interactive visualization, key analysis, practice challenges, a quiz, viva questions, and automated tests. It is built with HTML, CSS, and JavaScript and can be hosted using GitHub Pages.

This cipher is useful for learning classical cryptography, but it is not secure for modern sensitive information. Thank you.

## 12. Viva preparation

1. **What is a transposition cipher?** It rearranges character positions without replacing the characters.
2. **Why are two keys used?** The output of the first transposition is transposed again using a second key.
3. **What is the ZEBRA rank order?** The ranks are 5, 3, 2, 4, 1; columns are read 5, 3, 2, 4, 1.
4. **Why use dashes?** Dashes visibly represent original spaces and complete the final utilized matrix row.
5. **Why is metadata needed?** It records how many dashes were artificial padding at each stage.
6. **Which stage is reversed first?** The second transposition, because it was applied last.
7. **Does the project use X-padding?** No. It uses the specified dash-based row completion.
8. **How are literal hyphens preserved?** They are escaped as `~H`; literal tildes are escaped as `~T`.
9. **What is the role of the second key?** It controls the column reading order in the second transposition.
10. **Is this cipher suitable for online banking?** No. It is an educational classical cipher, not modern secure encryption.
