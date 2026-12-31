# Design system

Two parts: the printed book's look, measured from its scan (sections 1 to 8), and how the site carries it (sections 9 to
12, checked against the code on 2026-12-28). The book part does not change. The site part follows the code.

The scan is `nur-albayan-book.pdf` (98 pages, 5th edition, compiled by Mohamed Hassan Mohamed / Tarek El-Saeed); it is not
in the repository. Every printed page is in `public/book-pages`.

**How the values were obtained.** The PDF is a scan with no text layer and no embedded fonts. Font names below are identified by eye and are not confirmed. Hex values were measured from the scan's pixels (median of each color cluster), so treat them as close approximations of the print colors, not exact Pantone matches.

**Page numbering.** PDF page N is printed book page N−1. All page numbers in this doc are the printed book's.

---

## 1. Identity in one paragraph

A bright, friendly, child-oriented Egyptian schoolbook. Every page sits on warm cream paper, and every learning item lives inside a soft rounded "pill" with a pastel fill and a slightly darker outline of the same hue. Rows of pills cycle through pastel colors (yellow, sky, pink, green). The Arabic is huge, fully voweled, and color-coded letter by letter: red marks what is being taught, blue and black separate the neighbors. Headings are a heavy red display face. Small tags in the top corners say where you are (unit, lesson, "read and observe"), and a teacher note in small bold type runs along the bottom.

## 2. Color

### 2.1 Paper and neutrals
| Token | Hex | Use |
|---|---|---|
| `paper` | `#FEFBDA` (range `#FDFDE1` to `#FFFEEB`) | Page background: warm cream, never pure white |
| `surface` | `#FFFFFF` | Inside picture cards and some pills |
| `ink` | near-black, about `#1E1B1A` | Base Arabic text, teacher-note body |
| `ink-muted` | about `#6B6B6B` | Divider lines inside segmented pills |

### 2.2 Ink colors (text and marks)
| Token | Hex | Role |
|---|---|---|
| `red` (primary) | `#ED425B` | Target letter, haraka, madd or rule. Page titles. "For the teacher and parents:" label |
| `red-warm` | `#E35C4E` | Lesson tag ribbon, page-number pill outline |
| `blue` | `#3D68CA` | Second color in segmented drills, contrast syllables |
| `magenta` | `#DE5698` | Alphabet letters, emphasis in notes |
| `purple` | `#A3248F` | Subtitles ("drill (2) Quranic examples"), alphabet letters |
| `purple-deep` | `#4C1889` | Cover subtitle, unit tag |
| `teal` | `#25A792` | "Read and observe" tag, alphabet letters |
| `green` | `#2CA775` | Footer band, tajweed sub-headings |
| `cyan` | `#31ABD4` | Some tags and frames |
| `orange` | `#E09D5E` | Accents in illustrations and frames |
| `yellow` | `#FFFA58` | Highlights, illustrations |

### 2.3 Pastel pill fills (with an outline of the same hue)
| Token | Fill | Typical outline |
|---|---|---|
| `pill-yellow` | `#FDFCCD` | olive or gold |
| `pill-peach` | `#FBE5CC` | tan or brown |
| `pill-sky` | `#D5F4F8` | cyan or blue |
| `pill-mint` | `#DBF8F5` | teal |
| `pill-lime` | `#EEFCDC` | green |
| `pill-pink` | `#F5D7F0` | magenta |
| `pill-rose` | `#FACCE5` | pink |
| `pill-lavender` | `#E8DCF3` | purple |
| `pill-salmon` | `#FCD5CC` | red |

**Row rhythm.** On drill pages, pills share a color by row band, usually two rows per color in the cycle yellow → sky → pink → green (book p. 9) or peach → sky → pink → green (p. 25). Color here only groups rows; it carries no meaning.

## 3. Pedagogical color coding (the "grammar" of color)

This is the most important part of the system, and the site keeps it as teaching roles (section 9).

| Color | Meaning | Example |
|---|---|---|
| **Red** | The thing being taught on this page: the target haraka (fatha, kasra, damma), the madd letter, sukun, tanween, shaddah, or the diacritic shape in rasm tables | p. 25 note: "read the word through the red segments (ءا) then the black (دَمُ)" |
| **Blue** | The neighboring syllable or letter, so the eye can split the word. Also qalqalah letters | p. 9: letters alternate red, blue, black inside each segmented word |
| **Black** | Neutral base letters | everywhere |
| **Purple / magenta** | Secondary distinctions: names in stories, headings inside boxes, notes | p. 38: «سامي» in purple, «يوسف» in red |
| **Green** | Rule names and structural labels in tajweed sections | p. 80 sub-headings |

On the alphabet page (p. 2) each letter has its own color (purple, teal, magenta, olive, black). That is decorative variety, not coding.

## 4. Typography

| Role | Look | Closest digital match (inferred) |
|---|---|---|
| **Book logo** «نور البيان» | Red brush calligraphy with a dark outline and drop shadow | Custom lettering; not a font |
| **Page title** (e.g. «حركة الفتح») | Heavy, rounded display Arabic in red, about 2× the drill size | A heavy display face such as Hacen or a similar bold geometric Naskh-Kufi |
| **Subtitle / drill label** («تدريب (٢) أمثلة قرآنية») | Bold, smaller, purple; the drill number in parentheses | Same family, bold |
| **Corner tags** | White bold text on colored ribbons | Bold sans Arabic |
| **Alphabet glyphs** (p. 2) | Very heavy, rounded, simplified letterforms | Display sans (similar to Hacen Promoter or Tajawal Black) |
| **Drill letters and words** | Large, bold, fully voweled Naskh, about 28 to 36 pt in print | Noto Naskh Arabic Bold, or Amiri Bold |
| **Quranic text** (pp. 79+) | Uthmani Madinah-mushaf orthography: small madd signs, dagger alif, waslah, Quranic sukun | KFGQPC Uthmanic Hafs |
| **Dictation / stories** | Standard Naskh with full tashkeel and modern spelling | Noto Naskh Arabic |
| **Teacher notes** (footer) | Small bold sans; the label «للمعلم والآباء:» in red, key words in red or green | Bold sans Arabic (Simplified Arabic Bold style) |
| **Page number** | Arabic-Indic digits (٢٥) in a red-outlined pill | |

**Scale (relative).** Title 1.6 to 2.0 × drill text, subtitle 0.7 ×, drill text 1.0, story text 0.8 to 0.9 ×, teacher note 0.4 ×.

**Rules.** Tashkeel is always present. Arabic-Indic digits are used throughout. The book sets Quranic text and dictation text in different scripts, and the rasm pages (pp. 89 to 95) put them side by side for comparison.

## 5. Visual grammar (symbols and operators)

| Mark | Meaning | Where |
|---|---|---|
| Vertical dividers inside a pill | One cell per letter, for spelling letter by letter | pp. 6 to 9, 14, 18 |
| `ـ` connectors with spaces (`بـ ـبـ ـب`) | Letter positions: initial, medial, final | p. 6 «مواضع الحروف» |
| ` - ` separator | Compare variants within one item (`بَ - بِ - بُ`) | comparison drills |
| `←` arrow | Derivation, short to long (`قَمَ ← قَامَ`), or syllable to word | madd drills, p. 28 |
| `=` | Sound equivalence (`بَنْ = بًا`) | tanween lessons |
| `( ـْ )` red in parentheses under an example | Isolates the diacritic shape being compared | rasm table p. 89 |
| `تدريب (n)` with horizontal rules either side | Section break between drills on a page | p. 48 |
| Small Quranic ayah marker ۝ | End of verse in Quranic examples | p. 89 |

## 6. Layout and page structure

**Format.** Portrait, 460 × 667 pt (about 16.2 × 23.5 cm). Margins are about 6% on the sides and about 8% top and bottom. Content is RTL.

**Header (on every lesson page):**
- Top right: a **unit tag** (purple or plum ribbon, «الوحدة الأولى») on the first page of a unit, then a **"read and observe" tag** (teal or green ribbon, «اقرأ ولاحظ»).
- Top left: a **lesson tag** (red ribbon with an angled end, «الدرس الأول» ...).
- Center: the **title** in red, with a purple **subtitle** below it.

**Body.** One of these module types:
1. **Picture-word grid** (pp. 3 to 5): 3 × 3 rounded cards. Each card has a photo, the word with the target letter in red, and a vertical strip of the letter in three positions. A strip of pink pill rows for the letter review sits at the bottom.
2. **Letter tile grid** (p. 2): 5 columns of rounded squares, big glyph on white, letter name on a pastel band.
3. **Segmented pill rows** (pp. 6 to 24): 3 pills per row, each split into letter cells.
4. **Word pill rows** (pp. 25 onward): 5 per row for short words, 3 for longer, 2 for phrases.
5. **Sentence pills**: full width, with an optional small clip-art icon at the start (p. 48).
6. **Story or reading box** (pp. 38, 61, 69, 74, 95): a large rounded card with a thick colored border (pink, cyan), a title in purple, illustrated characters, and lines of fully voweled text.
7. **Rule tables** (tajweed pp. 79 to 87; rasm pp. 89 to 95): a colored label column (letter or rule name) plus example cells. Each table row is its own pastel pill.
8. **Rule definitions**: bold paragraph with the rule name in red, then a colon and the definition.

**Footer:**
- A teacher note: «للمعلم والآباء:» in red, then instructions, sometimes «هام جداً» or «تنبيه». It often points back to earlier pages for daily review ("صفحة ٦، ٧").
- A page number in a red-outlined pill, centered.
- A green band carrying third-party distributor logos (OsraWay.com, Cryp2Day). Leave these out of any app.

**Spacing.** Gutters between pills are about one third of the pill height. Corner radius is about 25 to 35% of the pill height, so the shapes read as very soft. Rows are evenly distributed to fill the page.

## 7. Shape and component vocabulary

| Component | Spec |
|---|---|
| **Pill** | Pastel fill, 1.5 to 2 px outline of the same hue at about 50% saturation, large radius, a slight inner highlight |
| **Segmented pill** | A pill with thin grey vertical dividers, one cell per letter |
| **Card with image** | White inside, sky-blue rounded frame, image on top, word below |
| **Ribbon tag** | Solid color, white bold text, one angled or flagged end |
| **Story box** | Wide rounded rectangle, thick (3 to 4 px) colored border, light tint inside, clip-art on the side |
| **Page number pill** | Small oval, red outline, Arabic-Indic digits |
| **Section rule** | Thin purple horizontal lines with the drill label centered between them |

## 8. Imagery and iconography

- **Picture-word photos** (pp. 3 to 5): realistic cut-out photos on white (dates, house, camel, sheep, Al-Aqsa mosque, fridge). Each one illustrates a word that starts with the target letter.
- **Clay picture words**: on the cards, those 28 words show a clay drawing instead of the photo (public/clay/words, drawn by scripts/clay-words.mjs, listed in src/modules/content/word-pictures.ts). One file holds three faces: it waits and blinks, smiles after a right answer (`#ok`) and worries after a miss (`#bad`). `CardFace` puts it over the word; the Kaaba and Al-Aqsa have no face and do not jump.
- **Effects** (EffectsMap board): a right answer always means a rising chime and a phrase; what flies over the card changes with the unit or the picture (`src/modules/effects.ts`, drawn by `Effect`): stars, balloons (madd), a calm shine (sukun), double rings (tanween), rays (shaddah), a soft halo and a golden shine on the pages of Quran words. Three right in a row get the ring of stars. A miss judged by a teacher has one cloud with two drops, in the unit's colour; a learner alone only reads a kind phrase. None of them stops the next card, apart from the one second in which a picture reacts.
- **Big moments** (Moments board): ribbons fall once over the screen (`Shower`) only for a page finished, a certificate, homework handed in, a class made or joined, the placement result, a unit finished and a new badge. The last two open a window that stays until the reader chooses (`Moments`); on the teacher's screen a badge is a small notice (`BadgeNotice`).
- **Special days** (Seasons board): Ramadan, three days of Eid al-Fitr and four of Eid al-Adha, by the Hijri calendar (`src/modules/season.ts`). A script marks `<html data-season>` before the first paint; `SeasonBand` hangs lanterns or bunting and the greeting in a band of its own above the header (never in a lesson or a game), the panels keep the site's purple, the front page takes the feast's drawing, and a certificate opened on those days carries the decoration and the greeting on its frame. `?season=ramadan|fitr|adha` shows one before its days.
- **People**: cartoon clip-art of children and families in modest Islamic dress, praying, reading, visiting the sick, giving. These carry the values in the stories (prayer, zakat, fasting, hajj, kindness to parents).
- **Cover**: open mushaf showing «اقرأ باسم ربك» and «ورتل القرآن ترتيلا», a globe on green grass with flowers, a sky gradient, and red calligraphic «نور البيان» with a purple subtitle «لتعليم القراءة وترتيل القرآن». The audience appears on the cover: kindergartens, weak readers at school, Quran memorization centers, literacy classes, Arabs and non-Arabs.
- **Avatars**: soft 3D portraits in one animated-film style (AI-made for this site, 400 px WebP; the keys and groups in seed/people-avatars.json; pointing at one makes it hop). Ten children are the reading friends (public/characters, seed/characters.json); the learners' avatars wear the same faces (`childPictures`), the grown-ups' are in public/avatars: eight children for learners (an `asset` row in `avatars`), six parents and six teachers for the grown-ups' accounts (`profiles.avatar`). Picked instead of a photo, which the site never stores; until one is picked, the initial on its colour shows.
- **Someone new** (no account, no reader on the device) sees the front page's light header on the team page and the guide, with
  no tabs and no tools bar; "My achievements" sends them to the front page's window. With no account, the header's picture
  (a person in a circle) opens signing in. What is still being asked for shows as `Coming` rows, never an empty card.
- **A learner's home** (Main board): the hero with the giraffe and what it says, the title's last word in gold; the page bar; the journey, a clay ball per unit in the unit's colour (`stageMark`) inside a ring that fills as its pages are read, the giraffe on the reader's own station; the pages as sheets with a folded corner (`PageTiles`). The header's tabs stand in one pill (`.nb-hd-pill`) for everyone; a learner's are the book, games and «إنجازاتي», with their stars beside them.
- **Lesson menu** (Lesson board): each way to read the page shows a small working copy of its screen, and it moves (`nb-lm-*` in book.css): the card fan with the giraffe and «أحسنت!», a word glowing under a tapping hand, a memory card turning over, a worksheet, the printed page. All still under reduced motion.
- **Session summary** (Summary board): after a lesson, a purple head with the cup, the cheer line as the title, the stars and «التالي»; four white figure cards (`Kpis look="card"`), each with «+n on last time» only when it is better; then the comparison table with this session's row standing out.
- **Letter shapes** (Shapes board): the page head on the page itself with a square back button (`PageHead bare back`), every letter and quiz in one strip, then one card with the letter, its three places (each form, a word, how it joins) and the way on: previous, the count, next and «إلى الاختبار».
- **My practice** (Review board): `PageHead bare back`, the three parts as cards with a count (needs review, practice box, my words), a band with the giraffe and one button that opens each part (`PracticeBand`: gold for review, red for the box, green for the words), then the words due, each with its page and «موعدها اليوم».
- **Games** (Games board): the page's words in a `Select` beside the title, three `Tabs` (word, break and movement games) and a card per game: its small clay scene (seed/game-scenes.json, drawn by `GameScene`; it moves on hover and focus, never with less motion), its name and how it is played.
- **The reader's page** (Profile board, «إنجازاتي»): who is reading as chips (three, the one reading now among them, the rest behind "All readers"), the purple level panel (`LevelPanel`: the ring to the next level round the star count, three figures, the giraffe), the badges as medals (`Medals`), links to the album and letter shapes, the three practice cards (`PracticeLinks`), and on the side `SaveCard` and `QuickSettings`. The name and picture (?part=edit) and all the settings (?part=settings) are pages behind it with a square back button. `/badges` shows the same panel and medals, then every level, the certificates and the records.
- **Certificate** (Certificate board): one A4 sheet lying down whose sizes are all in `--u` (a thousandth of its width), so it shrinks whole on a phone and prints the same; it never re-arranges. Paper that keeps the day colours at night, a purple double frame and a gold star; four looks to pick (corners, laurel, ribbon, playful) and confetti once.
- **The logo** leads to the front page from every bar (`Brand`, `/?home=1`). Opened by its plain address, that page sends
  whoever the site knows on to the book's pages; by the logo it stays, with "Go on reading" in place of "Start here".
- **The guide** (Guide and TGuide boards): a mint band with the giraffe and the search, and three cards with a clay picture for who it is for. **Starting a live lesson** shows each class with its own clay picture under the light header.
- **Front page** (Landing board): one verse, picked anew at each load from seed/verses.json (set in Amiri Quran, checked by the
  review board), the two calls, and the stack of cards with an animal picked for the visit. **The way in** (components/app/entry)
  is a chain of `Dialog`s over it: who are you, how do you read, class code then PIN keys, name and avatar, where to save, sign in.
  `Dialog` takes `art`, `back` and `wide` for them.
- **Guide** (Guide board): `Tabs` for the teacher, student and parent, `SearchField` over everyone's questions
  (seed/guide/questions.json, both languages in one entry), and the whole teacher guide under the teacher's tab. **Team page**
  (Credits board): jump links, a letter tile and "read more" for each person.
- **Clay pictures**: `public/clay`, drawn with `Clay` (components/book/clay); decoration only, never the only sign of a meaning. Pointing at a picture or touching it makes that picture alone smile and hop once, and so does reaching its button or link with the keyboard (the smiling face is `#ok` of the same file, made by scripts/clay-smiles.mjs); reduced motion keeps the smile alone, and a certificate stays still. Cards rise a little under the pointer (the end of book.css).
- Decorative ornaments are minimal inside the book. The intro page has a floral (rose) border.

## 9. How the site carries it

- **Tokens.** Colours, sizes, radii, shadows and timings are tokens in `seed/theme.book-light.json`, stored in `design_tokens`.
  `modules/theme/css.ts` turns each into a CSS variable: `color.pill.yellow.fill` becomes `--nb-color-pill-yellow-fill`.
- **Admin edits.** The admin can change the colours on the site's design page, for the light and night looks. The database wins
  over the seed.
- **Contrast.** WCAG 2.2 level AA in both looks: 4.5:1 for text, 3:1 for large text (24px, or 19px bold), icons and the
  edges of controls. The sums live in `src/modules/theme/contrast.ts`, and `contrast.test.ts` fails when a token pair is too
  faint. Book words are painted for white paper, so at night `NurText` lightens each colour until it reads on its pill, and
  draws the words again when the look changes. An icon on a yellow button takes `ON_YELLOW` (icon.tsx), never `color.ink`,
  which turns light at night. A purple panel takes `--panel` and `--panel-ink` (book.css).
- **Night look.** `seed/theme.book-night.json` holds only the colours that differ. It was designed for the site: the book has
  no dark page.
- **Styles.** `src/app/book.css` holds the components, in classes that begin with `nb-`. It uses the variables only, never a colour
  value; `pnpm check:hardcoded` enforces this. Do not run Prettier on this file.
- **Teaching colours** are roles, not colours: `target`, `contrast`, `base`, `secondary`, `rule`, `separator`
  (`seed/semantic-roles.json`). Content names the role, and the role points to a token.
- **The book's words on pages 8 to 95** are drawn by `public/nur-bayan`, with its own fonts, inside a shadow root that the site's
  styles do not reach. Pages 1 to 7 are drawn by the site's own components.
- **Row colours** come from each section's own `rowColors` in `seed/content`; `seed/pill-palettes.json` is used where there are none.
- **Cursor of a tool.** While a drawing tool is in hand (the page pen, the teaching bar) the mouse is the tool's own icon in
  the chosen ink, with its working point on the spot: `useToolCursor` (tool-cursor.ts). A new tool adds its point there.
- **A teacher's screens.** The header shows four tabs in one pill (cards, games, words, badges) and the dashboard's button;
  `TeachingNote` (staff/teaching-note.tsx) is the lavender line that says who the teacher reads with. The teaching bar
  (teach-tools.tsx) floats at the inline end, along the foot on a phone, and the page reserves its room, so it covers nothing.
  The five main tools, the colour, undo, the blank board, the timer and the traffic light stand in it; any other tool goes in
  its "more" panel. The timer keeps its own button only where the bar is closed (`timer-store.ts` joins the two).
- **Written text** on the screen is in the book's Naskh font; `syllables.ts` cuts it so its syllables take turns in
  `color.red` and `color.blue`. The blank board has the page's off-white (`color.page`), never the cream of `color.paper`.
- **Icons, motion and sounds** are data too: `seed/icons.json`, `seed/motion.json`, `seed/sounds.json`.

## 10. Main tokens

| Purpose | Token | Light | Night |
|---|---|---|---|
| Page background | `color.page` | `#FBF8F1` | `#17122A` |
| Book paper and its cards | `color.paper` | `#FEFBDA` | `#17122A` |
| Surface | `color.surface` | `#FFFFFF` | `#231B3B` |
| Text | `color.ink` | `#1E1B1A` | `#F6F1E4` |
| Taught letter | `color.red` | `#ED425B` | `#FF6F82` |
| Neighbouring letter | `color.blue` | `#3D68CA` | `#86A8F5` |
| Secondary | `color.purple` | `#A3248F` | `#E58AD6` |
| Rule names | `color.green` | `#2CA775` | `#46C48E` |
| Right, main button | `color.success` | `#1F8A5F` | `#5ED3A0` |
| Wrong, danger | `color.danger` | `#A8352B` | `#FF8C7C` |

| Main action, chosen tab or menu item | `color.purple.deep` | `#4C1889` | `#CDB6F7` |
| Behind the chosen item, icon tiles | `color.action.soft` | `#F4EEFC` | `#2E2350` |
| The one big call (start, open the cards) | `color.highlight` | `#FFD25A` | `#FFD25A` |
| Info notes and small figure tiles (headers and menus are `color.surface`, never cream) | `color.note` | `#FFFDF0` | `#2A2142` |

These are the shipped values. Small red text uses `color.red.text`, a darker red that is easier to read on cream. Each pill
colour has a `.fill` and a `.line`.

## 11. Fonts

| Role | Font |
|---|---|
| Titles and interface | Tajawal |
| Naskh words | Noto Naskh Arabic |
| Quranic words drawn by the site | Noto Naskh Arabic by default; KFGQPC Uthmanic Script HAFS and Amiri Quran are also listed (`seed/fonts.json`) |
| Words drawn by nur-bayan | The package's own files in `public/nur-bayan/fonts` |

## 12. Rules for a new screen

- The redesign's shared pieces are in `src/components/book/ui.tsx`: `Button` (kinds `primary` purple, `yellow`, `soft`,
  `danger`, `quiet`, `ok`), `Panel`, `SettingRow`, `Chip`, `Note` and `LinkCard`. `tests/shared-ui.test.ts` fails when a screen
  draws one by hand. The admin's design page shows them all, in the colours being edited.
- Arrows follow the reading direction: an icon named `forward` (next, start, open) goes after the text and points left in
  Arabic, right in English; `back` goes before the text and points the other way. `Button` places them so.
- The teacher, parent and admin areas sit in one frame (`StaffShell`): a cream header box, a cream side menu and a white page
  box. The chosen tab or menu item is filled purple with a white outline icon (`ON_ACTION_LINE` in `icon.tsx`). A menu entry can
  cover more pages (`also`) and carry a count of what waits there (`count`). On a phone the side menu
  folds behind one three-bar button in the header and folds again when a page is picked. The teacher's header also has
  the notifications bell (`staff/alerts.tsx`) and "Open the cards".
- The parent's area (`components/parent`): "My readers" (`.nb-kids`, the picked child has a purple border and a tick, then "Teach now" and "Follow
  their progress") and the child's page (`.nb-squares`: one square a page, with a key in words). Games, words, badges and settings are the
  teacher's screens with the child's name.
- The admin's area: four menu entries, and the other pages open from them with a square back button (`PageHead back`) or beside
  one another in `ContentTabs` (links that look like `Tabs`). Main and side column are `.nb-admin-two`, a list beside the picked
  item is `.nb-issues`, and a page of figures keeps its period in the link through `DaysPicker`.
- The dashboard's shared parts: `.nb-my-head` (title, then controls that wrap whole), `.nb-my-cols` (main and side column,
  one column on narrow pages), `.nb-unfold` (a card that folds), `ClassCode`, `ClassPicker`, `Kpis look="plain"`, and the
  class pictures in `modules/classroom/pictures.ts`. Login cards print as one A4 sheet, white with dark ink in both looks.
- The book's front page (`cards-home.tsx`) is one per way of reading: a teacher gets `teacher-home.tsx` (who they read
  with, then the units of page tiles), a learner `learner-home.tsx` (the page to go on from, the placement and account
  cards, the journey of unit stops), a class student `class-home.tsx` (the class's page, the
  class, "My homework", the class's pages, then the journey). Their shared parts are in `home-parts.tsx`, `home-top.tsx`
  (`HomeHero`, `GoBar`) and `journey-path.tsx` (`Journey`, `PageTiles`).
- A page opened without the book's bar (the front page, a homework's link) has `VisitHead`. A homework's top is
  `HomeworkHero` and its end `HomeworkArrived` (`homework-frame.tsx`).
- New colours are new token keys: the seed never overwrites a token the database already has, so changing a value in
  `seed/theme.*.json` reaches only a new database.

- Reuse the parts in `src/components/book` and the shared stage (`src/components/screens/stage.tsx`) before writing new ones.
- Lay out by the width of the page's container (`@container nb`), and check a phone, a desktop, Arabic and English.
- Never let colour be the only sign of right, wrong or chosen; say it in words too.
- Everything works with the keyboard, has a spoken name, and never loses the focus.
- Respect less motion: use the named motions, not new ones. Effects and ribbons are hidden with it; a picture still
  changes its face, and the phrase is still written.
- Leave room for tall Arabic marks above and below a line.
- Tables (`.nb-table`) are one white box with a soft head row and thin lines between rows, as on the dashboard
  boards; on a phone (`.nb-table-stack`) each row becomes its own card. Lists beside a table (hardest words, the
  leaderboard in the dashboards) are plain rows with thin lines, not boxes.
- A list that can grow long (people, students, teacher cards, texts, reports) shows 20 rows at a time with
  `Pagination` and `usePages` (`components/book/parts.tsx`) under it: which rows show, previous, the page numbers and
  next. Filtering or searching starts again at page 1. Never a "show more" button.

## 13. The live lesson

- One screen for the teacher and the students (`src/components/live`): the head, the activity tabs (teacher only), the stage, and the list of students beside it (below it on a phone).
- The card stage puts its arrows on both sides of the card, centred, with a row of dots above it, one per card; the marks sit under it, side by side on a phone.
- Inside a choice, a game cell or the reveal, the word has no pill frame of its own: the box around it is the frame.
- Words shrink with the width on a phone (`clamp` on the pill font size) and never push the page sideways.
- The race keeps its own pictures: the rocket on the setup, the date palm and dove for the two teams, and the podium.
- Motion stops under reduced motion; floating stars and claps are decoration only, the counts stay in the text.
