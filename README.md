# Deutsch – German learning app (A1 → A2)

A minimal iPhone web app (PWA): flashcards, short exercises, spaced repetition, a daily Word Log and a searchable Grammar Library.
Works offline. No account, no server. Your progress stays on your iPhone.

**Content:** 48 lessons · 507 words · 379 grammar exercises · 51 rule cards, based on *Wortschatz & Grammatik A1/A2/B1*, the *Aber Hallo!* grammar scripts and your notes (Artikel, Präpositionen, verbs, adjectives). All explanations are written in my own words. Each lesson shows its source.

---

## 1. Put the app on GitHub (web only, no coding tools)

1. Sign in at **github.com** → top right **+** → **New repository**.
2. Name it `deutsch` → choose **Public** → tick **Add a README file** → **Create repository**.
3. Unzip `deutsch-app.zip` on your computer.
4. In the repository: **Add file → Upload files**. Open the unzipped folder, select **everything inside it** (`index.html`, `manifest.json`, `sw.js`, `tests.html`, `README.md` and the folders `css`, `js`, `data`, `icons`) and drag it into the browser window.
   - The folders must stay as folders. Check after uploading that you see `js/`, `css/`, `data/`, `icons/` in the file list (not loose files).
   - If you get a message about replacing `README.md`, that's fine.
5. Click **Commit changes**.
6. **Settings → Pages** (left menu). Under *Build and deployment*: Source = **Deploy from a branch**, Branch = **main**, folder **/ (root)** → **Save**.
7. Wait 1–2 minutes and refresh the page. Your address appears at the top: `https://YOUR-USERNAME.github.io/deutsch/`

## 2. Install it on your iPhone

1. Open the address in **Safari** (not Chrome).
2. Tap **Share** (square with arrow) → **Add to Home Screen** → **Add**.
3. Open the app from the Home Screen icon **"Deutsch"**. It runs full-screen and also works offline.
4. Optional: open `https://YOUR-USERNAME.github.io/deutsch/tests.html` – all lines should be green.

> Use the Home Screen app always (not the Safari tab): the two keep **separate** progress.

## 3. Update the app after changing a file

1. In GitHub, open the file → pencil icon ✎ → edit → **Commit changes** (or upload the new file with the same name in the same folder).
2. **Always also** open `sw.js` → ✎ → change `const VERSION = 'deutsch-v1';` to `'deutsch-v2'` (then v3, v4 …) → Commit.
3. Wait 1–2 minutes. On the iPhone, open the app, close it completely (swipe it away) and open it again. Sometimes you need to do this twice.
4. Still the old version? Settings app → Safari → Advanced → Website Data → search `github.io` → delete. **Export a backup first** (Progress → Backup), because this also deletes your progress – then import it again.

## 4. Your data

- Progress is stored on the iPhone only. **Progress → Export backup** saves a `.json` file (e.g. to Files / OneDrive). **Import backup** restores it (also on a new phone).
- **Library → Words → Export CSV** exports your Word Log (opens in Excel).

## 5. How the learning works

- **Today** (10–15 min): ① due reviews (mistakes first) ② up to 10 new words (study card → recognise) ③ grammar rule + 4–6 exercises ④ mixed practice ⑤ recap with your new words and mistakes.
- **Exercises:** typed EN→DE (default), DE→EN, der/die/das, plural, verb forms (present + Perfekt), gap-fill, tap-to-order sentences, spot the mistake, multiple choice (only for new words), listening.
- **Feedback after every answer:** your answer vs. the correct one, wrong letters/words highlighted, a one-line explanation, **Why?** opens the rule, 🔊 pronunciation, then **Continue**. Typos inside long words and ae/oe/ue/ss count as correct (the exact spelling is shown); wrong articles, endings and word order count as errors.
- **Spaced repetition:** Leitner boxes 1–5 (review after 1, 2, 4, 8, 16 days). Wrong → box 1 and into the *Mistakes* list; it leaves the list after 3 correct answers in a row.
- **Progression:** a lesson's checkpoint opens after **2 sessions ≥ 85 %** on that lesson; pass it (≥ 85 %) to unlock the next lesson. Below **60 %** the app slows down (half the new words, more review, the rule is shown again, easier exercise types). After each unit: a cumulative **Unit test**.
- All thresholds are adjustable in **Progress → Settings**. **Start from lesson** lets you skip material you already know (placement).

## 6. Curriculum

### A1

**Hello & introductions** – Greet people and introduce yourself  
1. Greetings and "sein", 2. Talking about yourself, 3. Asking questions

**Family and people** – Talk about your family and the people around you  
1. Family, 2. Irregular verbs, 3. People at work: du or Sie?

**Home and things** – Describe your flat and everyday objects  
1. My flat, 2. Compound nouns, 3. Describing things

**Daily routine and work** – Describe your day and talk about things you need  
1. My day, 2. Shopping and food, 3. Office things

**Personal details and the past** – Give personal details and say where you were  
1. Mine and yours, 2. Time and "war / hatte"

**In town and health** – Ask the way, talk about health and follow instructions  
1. In town, 2. Health and dative verbs, 3. Instructions

**Appointments and getting around** – Make appointments, say what you can or must do, and travel  
1. Can, must, want, 2. Prepositions with dative, 3. Transport and word order

**Talking about the past** – Say what you did at the weekend or at work  
1. Perfekt with "haben", 2. Perfekt with "sein", 3. Prepositions with accusative, 4. Connecting sentences

**Where things are** – Say where things are and where you put them (A1 → A2 bridge)  
1. Two-way prepositions, 2. Put and be: liegen / legen …


### A2

**Work and reasons** – Explain reasons and report what people say  
1. Because: weil, 2. That: dass, 3. Past of modal verbs

**Comparing and describing** – Compare things and describe them precisely  
1. Comparing, 2. Adjective endings (der / die / das), 3. Adjective endings (ein / kein / mein)

**Daily life and feelings** – Talk about routines, feelings and interests  
1. Reflexive verbs, 2. Verbs with prepositions, 3. What for? – Wofür? Dafür!

**Plans, conditions and wishes** – Talk about conditions, ask politely and express wishes  
1. If: wenn, 2. Polite requests and wishes, 3. Indirect questions: ob / wo / wann

**Telling stories** – Tell what happened, in writing and in conversation  
1. Simple past (Präteritum), 2. When: als or wenn?, 3. Genitive and n-nouns

**Office and bureaucracy** – Handle official matters and describe processes  
1. Infinitive with zu, 2. In order to: um … zu / damit, 3. Describing processes: the passive, 4. Relative clauses

**Future and connecting ideas** – Talk about plans and link your ideas  
1. Future and plans, 2. Connecting ideas: trotzdem, deshalb, entweder … oder, 3. Indefinite pronouns and demonstratives


## 7. Add your own content (editing JSON on GitHub)

**Quick way:** add single words in the app (**Library → + Add my word**). They join the reviews.

**Permanent way:** edit `data/a1.json` or `data/a2.json` on GitHub (✎). Structure: `units → lessons → words / drills`. Copy an existing block, paste it after it, change the text. Every `"id"` must be unique. Keep commas between blocks and none after the last one. Then bump the version in `sw.js`.

Word types:
```json
{ "type": "noun", "article": "der", "de": "der Lieferschein", "noun": "Lieferschein", "plural": "die Lieferscheine",
  "en": "delivery note", "exDe": "Der Lieferschein liegt im Lager.", "exEn": "The delivery note is in the warehouse.", "id": "w-lieferschein" }
{ "type": "verb", "de": "buchen", "en": "to book / to post", "present3": "bucht", "perfekt": "hat gebucht",
  "separable": false, "irregular": false, "exDe": "Ich buche die Rechnung.", "exEn": "I post the invoice.", "id": "w-buchen" }
{ "type": "adjective", "de": "dringend", "en": "urgent", "exDe": "Das ist dringend.", "exEn": "That's urgent.", "id": "w-dringend" }
{ "type": "phrase", "de": "Bescheid geben", "en": "to let someone know", "exDe": "Gib mir Bescheid.", "exEn": "Let me know.", "id": "w-bescheid" }
```
(`"case": "Dativ"` can be added for prepositions. Several accepted answers: separate with ` / `.)

Exercise types (`drills`):
```json
{ "kind": "gap",   "q": "Ich warte ___ den Bus.", "answers": ["auf"], "en": "I'm waiting for the bus.", "why": "warten auf + accusative.", "id": "my-d1" }
{ "kind": "order", "answer": "Ich komme morgen.", "alts": ["Morgen komme ich."], "en": "I'm coming tomorrow.", "why": "Verb in position 2.", "id": "my-d2" }
{ "kind": "spot",  "wrong": "Ich warte für den Bus.", "answer": "Ich warte auf den Bus.", "why": "warten auf, not für.", "id": "my-d3" }
{ "kind": "mc",    "q": "warten + ?", "answer": "auf", "options": ["für", "an"], "why": "warten auf.", "id": "my-d4" }
```
Grammar cards are in `data/grammar.json` (`title, level, tags, text, italian, table, examples, mistakes`). The `tags` are what search finds.

**New level (e.g. B1):** create `data/b1.json` with the same structure, add `'data/b1.json'` to `LEVEL_FILES` in `js/content.js` and to `FILES` in `sw.js`, bump the version. Tip: ask Copilot to generate the JSON from the B1 materials in exactly this format.

## 8. iPhone test checklist

- [ ] Home Screen icon opens full-screen, bottom tabs visible above the home bar
- [ ] Today → Start: new word card, 🔊 plays German
- [ ] Type a wrong article (e.g. *die Morgen*): red feedback, correct answer, explanation, **Why?** opens the rule
- [ ] Type `muessen` for *müssen*: counted correct, exact spelling shown
- [ ] Sentence ordering: tap words up and back down, Check works
- [ ] Session summary lists new words and mistakes
- [ ] Library → Words shows today's words as *English = der … (plural)*; filters work; **+ Add my word** works
- [ ] Search `dativ`, `Tisch`, `mussen`, `adjective endings` → words + rules
- [ ] Progress shows streak, accuracy bar, unit mastery, weakest items
- [ ] Export backup → file saved; Airplane mode → app still opens
- [ ] Dark mode (Control Centre) looks right
- [ ] `tests.html` all green

## Files

```
index.html   app page            sw.js        offline cache (version!)
manifest.json  Home Screen info  tests.html   self-test page
css/style.css  design
js/storage.js   saving, backup    js/checker.js   answer checking + mistake highlighting
js/srs.js       spaced repetition + unlock rules
js/content.js   loads the JSON    js/exercises.js builds sessions + exercises
js/search.js    search            js/ui.js        shell, pronunciation, cards
js/session.js   exercise screens + feedback      js/views.js  Today / Path / Library / Progress
js/app.js       start-up          js/tests.js     self-tests
data/a1.json, data/a2.json, data/grammar.json    all learning content
```
