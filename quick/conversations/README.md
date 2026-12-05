# 廣東話對話集 / Quick Conversations v1

## Use
Open `quick/conversations/` on GitHub Pages. Select a dialogue or tap the recommended one to play it. In reply practice choose role A/B; your own turns wait for the Next button, and the example can be revealed independently. Settings and favorites stay in this browser.

## Architecture
- index.html / styles.css: mobile-first view.
- audio.js: isolated Web Speech provider, voice selection, retained utterance, cancellation token, watchdog.
- app.js: sequential playback, manual response practice, UI, localStorage, dictionary adapter.
- data/conversations.json: schemaVersion 1, authored dialogue turns, local supplemental Cangjie entries.
- Dictionary inputs: ../data.js and ../my/data/phrases.json; the conversation supplement is the fallback. No changes to existing speech.js or personal phrase data.

## Adding content
Add a unique conversation ID, title, category, scene, level and ordered turns with unique IDs, speaker A/B, han, jyutping, ja. Keep punctuation out of the Jyutping token list; one token per Han character. Use the existing dictionary first; include missing Cangjie entries with sources in supplement. Validate pronunciation and naturalness separately from automated structural checks.

## Verification
Check all DOM IDs, JavaScript syntax, unique IDs, Jyutping token shape/count, dictionary coverage and navigation. On physical iPhone/Safari, verify voice test, single playback, sequence, stop/restart, switching lessons, role waits, and failure with no Cantonese voice. Speech is synthesized; voice labels do not guarantee pronunciation. No server, microphone, or analytics.

## Scope
Initial implementation: 12 dialogues, reading/listening, A/B reply, speed, gap, favorites, completed status and lookup. Future: adaptive review, spaced repetition, branching conversations, recorded audio, export. No automatic import from scheduled chat lessons.
