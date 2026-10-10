# Browser keyboard lexicons

The browser Pinyin engine embeds its complete startup lexicon in
`assets/js/keyboard-engines.js`; it requires no fetch, Android service, account,
network inference, or input-history storage. It works when opened from a local
`file://` URL as well as HTTP. The following data packs are present:

- `webwindows-base`: the pre-existing small WebWindows Pinyin examples, retained
  first in candidate order for compatibility.
- `sime-common`: 30,000 high-frequency multi-character pronunciation entries and
  19,231 single-character pronunciation entries, exported from the pinned Sime
  runtime bundle. Entries can contain alternate pronunciations; these counts
  are not distinct Chinese words. The selected corpus primarily contains
  Simplified Chinese but also has rare/traditional single characters.
- `webwindows-life`, `webwindows-office`, `webwindows-chat`: WebWindows-authored
  living, office/system and conversational/network examples. The network pack
  is a fixed vocabulary, not a claim that every entry is currently popular.

This bounded lexicon and unigram-based decoder are not a mature statistical
sentence IME. Unknown phrases are joined from known segments, so a grammatically
natural sentence is not guaranteed. There is no typo/fuzzy-pinyin correction,
user learning, neural reranking, or downloaded cloud dictionary by default.

## Provenance and redistribution

Sime source: <https://github.com/Ismantic/Sime>

Pinned source revision: `a77d96bac9e1a1f97fbffd474dfcf389577d1422`.
The upstream `save/README.md` explicitly distributes the runtime bundle under
the repository's Apache-2.0 license, retained as [Sime-LICENSE.txt](Sime-LICENSE.txt).
The browser export is a modification/subset of that data. No upstream C++ code,
model executable, neural weights or raw training corpus is shipped here.

Source bundle checksums:

| Source asset | SHA-256 |
| --- | --- |
| `save/sime.dict` | `0b39930231bfe0360d2c9024a2bd3051c5f1d6616edc12af25300c60d864945c` |
| `save/sime.cnt` | `0f8d5a5316bb208a14ea09cc17ee48b5b38e919b352744cf980ced7c5d0bec11` |

The original bundle is already acquired and verified by
`android-keyboard/tools/prepare-ime.ps1`. With that exact bundle available, run
`node data/keyboard/build-sime-lexicon.mjs` to regenerate only the marked data
section in the browser engine. The generator checks both source hashes, reads
full-Pinyin pronunciations and unigram negative-log probabilities, retains all
single-character entries, and selects the first 30,000 multi-character entries
by unigram frequency. It does not require or invoke Android at runtime.

## Reviewed DeskTalk pack API

`WebWindowsKeyboardEngines.registerLexicon(pack)` accepts data only:

```js
WebWindowsKeyboardEngines.registerLexicon({
  id: 'desktalk-life-2026',
  label: '桌讯生活词库',
  category: 'life',
  version: '1',
  entries: [
    { pinyin: "ni'hao", text: '你好', weight: 900 },
    { pinyin: "zao'shang'hao", text: '早上好', weight: 950 }
  ]
});
```

Full syllable boundaries enable abbreviation and apostrophe disambiguation.
A pack may instead use `rows` containing TSV `pinyin\ttext\tweight` lines.
Weights are bounded from 0 to 2,000; larger values rank first. Registering the
same `id` replaces that pack atomically. `lexicons()` lists metadata and entry
counts. The interface does not call DeskTalk or transmit input; downloading or
reviewing a DeskTalk-generated pack is a separate caller responsibility.

`get('pinyin').lookup(text)` returns `{ displayText, candidates: string[] }`.
`WebWindowsKeyboardEngines.predict(committedText)` returns fixed next-text
**suffixes**, e.g. `祝你` → `生日快乐`, `你好` → `，很高兴认识你`.
The caller appends the selected suffix once. Predictions use only the current
argument and a static table, not saved typing history or editor inspection.
