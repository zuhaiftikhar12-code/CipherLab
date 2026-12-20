# CipherLab – Dash-Based Double Columnar Transposition

CipherLab is an educational, browser-based demonstration of a **custom dash-based variant** of the Double Columnar Transposition Cipher. It demonstrates key ranking, two successive columnar transpositions, matrix visualization, decryption, practice, quiz, viva questions, and automated tests.

> This dash-based row-completion rule is the convention specified for this project. It is not presented as the universal or historical convention of every columnar transposition cipher.

## Features

- First key defaults to `ZEBRA` (ranks `5, 3, 2, 4, 1`).
- Second key defaults to `SECURITY` and can be changed.
- Original spaces are shown as `-` during encryption.
- Every row that is started is completed with dashes.
- First and second transpositions each record their artificial padding count.
- Decryption reverses the second transposition first, then the first.
- Original spaces, punctuation, numbers, line breaks, and literal hyphens are recoverable.
- Interactive matrix visualization, practice, quiz, viva, and built-in tests.
- No X-padding mode is used.

## Dash representation and reversibility

Before encryption, original spaces are converted to visible dashes. To prevent ambiguity, literal `~` and literal `-` characters are escaped in the prepared stream:

- Original space → `-`
- Literal hyphen `-` → `~H`
- Literal tilde `~` → `~T`

For each transposition, the prepared input is padded at the end with enough `-` characters to make its length a multiple of that key's column count:

`padCount = (keyLength - (inputLength % keyLength)) % keyLength`

The matrix is therefore rectangular and every utilized row is complete. The padding count is recorded separately for stage 1 and stage 2. This is essential because ciphertext dashes alone cannot reveal whether a dash represents an original space or artificial padding.

## Key ranking

Key letters are ranked alphabetically. Repeated letters use left-to-right tie-breaking. For `ZEBRA`:

| Key letter | Z | E | B | R | A |
|---|---:|---:|---:|---:|---:|
| Rank | 5 | 3 | 2 | 4 | 1 |

Read order is columns `5, 3, 2, 4, 1` (equivalently, rank 1 through rank 5).

## Encryption procedure

1. Convert each original space into a separator dash and escape literal hyphens/tildes.
2. Fill the first matrix row by row using key 1.
3. Complete the final utilized row with dashes if needed; record `pad1`.
4. Read columns top-to-bottom in ascending key-rank order.
5. Fill the second matrix with the complete first-stage output.
6. Complete its final utilized row with dashes if needed; record `pad2`.
7. Read columns in the second key's rank order. This is the final visible ciphertext.

## Decryption procedure

1. Supply ciphertext and its padding metadata (or paste the complete cipher package).
2. Reverse key 2 first by rebuilding its full rectangular matrix.
3. Remove exactly `pad2` artificial dashes from the end of the recovered intermediate stream.
4. Reverse key 1 and remove exactly `pad1` artificial dashes.
5. Decode escaped literal hyphens/tildes and convert remaining separator dashes back to spaces.
6. The original plaintext is recovered exactly.

### Complete cipher package

The **Copy complete cipher package** button copies JSON with this structure:

```json
{
  "format": "CipherLab-Dash-v1",
  "ciphertext": "...",
  "metadata": {
    "format": "CipherLab-Dash-v1",
    "key1": "ZEBRA",
    "key2": "SECURITY",
    "pad1": 0,
    "pad2": 0,
    "preparedLength": 13,
    "originalLength": 13
  }
}
```

The values above are illustrative; actual padding counts and lengths are generated for each message. The package contains the metadata needed for exact decryption. Ciphertext alone is not sufficient to distinguish separator dashes from artificial padding dashes in every case.

## Run locally in VS Code

1. Extract the ZIP.
2. Open the extracted `CipherLab` folder in VS Code.
3. Install the **Live Server** extension.
4. Right-click `index.html` and choose **Open with Live Server**.
5. Try `SEND HELP NOW` with keys `ZEBRA` and `SECURITY`.
6. Use **Use last encryption** in the Decryption Lab, or copy/paste the complete cipher package for manual decryption.

## Run automated tests

Install Node.js, open a terminal in the `CipherLab` folder, and run:

```bash
node tests/test.js
```

The test script runs the built-in deterministic cases, checks complete-package decryption and metadata validation, and runs 2,000 random round trips.

## GitHub Pages deployment

1. Create a public GitHub repository named `CipherLab`.
2. Upload the contents of this folder (not the ZIP itself) to the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**.
5. Choose branch `main` and folder `/(root)`, then save.
6. Wait for deployment and open the published URL shown on the Pages settings screen.

`index.html` is in the project root and the site uses relative asset paths, so it can be hosted under a repository path such as `/CipherLab/`.

## Security note

This is a classical educational cipher, not modern secure encryption. Do not use it to protect passwords, financial information, or sensitive data. Use authenticated modern cryptography for real security.
