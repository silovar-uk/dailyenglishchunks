# 廣東話對話集 / Quick Conversations v3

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
Initial implementation: 12 dialogues, reading/listening, A/B reply, speed, gap, favorites, completed status and lookup. Phase 4: self-rated spaced reply review. Phase 5: branching role play. Future: recorded audio, export, automated authoring. No automatic import from scheduled chat lessons.

## Reply review (Phase 4)
Each adjacent pair of turns creates one recall card, keyed by the response turn ID. The opening turn is not a response card. With 12 four-turn dialogues this yields 36 cards.
- Home shows due cards, never-rated cards, and cards whose latest self-rating was confident.
- Today, new and all queues contain up to 10 distinct cards per session. Due cards are ordered oldest first. All includes cards not yet due, so deliberate early practice is possible.
- Play the prompt, optionally show its text or the Japanese response hint, then reveal an example and self-rate. Different appropriate answers are valid; no automated speech grading.
- Again: due in 10 minutes, stage reset. Hard: due in 1 day, stage decreased by one (minimum zero). Good: 1, 3, 7, 14, 30, 60 days based on the current stage, then advance; cap at 60 days. These are configurable design defaults, not scientifically validated optimal intervals. Dates are elapsed durations, displayed in JST.
- In role practice, revealed response turns (except opening turns) can also be rated. Ratings share the same records.
- Existing localStorage key and fields are preserved; the optional review object is added without migration or server traffic.
- Only explicit self-ratings create records. Merely opening, listening, revealing or skipping does not mark recall as successful.
- Review is independent of favorites and conversation completion.

## Branching role play (Phase 5)
Open branch.html from the home page. Four scenarios contain 19 distinct end-to-end choice routes. Choices are conversationally appropriate alternatives, not correct/wrong answers. Audio reuses audio.js, and inherits voice and speed from the main conversation settings. Each choice is read aloud; the next speaker is triggered by an explicit button. Previous turns remain visible. Optional assistance hides translations/Jyutping and optionally hides the current prompt until requested.
- data/branches.json: separate graph dataset. Each scenario has a start node, unique nodes, prompt lines, and choices with a spoken reply and destination node. A terminal node has no choices.
- branch-engine.js: validates graph, Jyutping format/count, reachability, missing edges and cycles; exposes pure transition and route-count functions.
- branch-app.js: interactive transcript and unique completed route history under quick-conversations-branch-v1, separate from existing favorites and review data.
- Branch completion is recorded only after pressing the finish button. No correctness scores or microphone.
- Branch routes are not automatically added to spaced review or character-level lookup; this avoids conflating branching choices with fixed response cards.
- Branch data validation is structural, not native-speaker verification. Real iPhone/Safari audio should be tested separately.
