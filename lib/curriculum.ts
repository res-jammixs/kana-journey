export type StudyCard = {
  id: string;
  jp: string;
  romaji: string;
  en: string;
  note?: string;
  tokens?: string[];
};

export type Lesson = {
  id: string;
  title: string;
  eyebrow: string;
  description: string;
  kind: "kana" | "words" | "conversation";
  xp: number;
  cards: StudyCard[];
};

export type Unit = {
  id: string;
  number: string;
  title: string;
  description: string;
  accent: "vermillion" | "matcha" | "indigo" | "sakura";
  lessons: Lesson[];
};

const kana = (
  jp: string,
  romaji: string,
  clue: string,
  word: string,
  meaning: string,
): StudyCard => ({
  id: `kana-${romaji}`,
  jp,
  romaji,
  en: `${romaji} sound`,
  note: `${clue} • ${word} (${meaning})`,
});

export const HIRAGANA: StudyCard[] = [
  kana("あ", "a", "Open ‘a’ as in father", "あさ", "morning"),
  kana("い", "i", "Long ‘ee’ as in see", "いえ", "house"),
  kana("う", "u", "Short, unrounded ‘oo’", "うみ", "sea"),
  kana("え", "e", "‘e’ as in bed", "えき", "station"),
  kana("お", "o", "Clean ‘o’ sound", "おと", "sound"),
  kana("か", "ka", "A crisp ka", "かさ", "umbrella"),
  kana("き", "ki", "A crisp kee", "き", "tree"),
  kana("く", "ku", "A short koo", "くち", "mouth"),
  kana("け", "ke", "A clean keh", "けさ", "this morning"),
  kana("こ", "ko", "A clean koh", "こえ", "voice"),
  kana("さ", "sa", "Like sa in sauna", "さかな", "fish"),
  kana("し", "shi", "Like she", "しお", "salt"),
  kana("す", "su", "A light soo", "すし", "sushi"),
  kana("せ", "se", "Like se in set", "せかい", "world"),
  kana("そ", "so", "A clean soh", "そら", "sky"),
  kana("た", "ta", "Like ta in taco", "たこ", "octopus"),
  kana("ち", "chi", "Like chee", "ちず", "map"),
  kana("つ", "tsu", "Like tsoo", "つき", "moon"),
  kana("て", "te", "Like te in ten", "て", "hand"),
  kana("と", "to", "A clean toh", "とけい", "clock"),
  kana("な", "na", "A clean nah", "なつ", "summer"),
  kana("に", "ni", "Like knee", "にく", "meat"),
  kana("ぬ", "nu", "A short noo", "いぬ", "dog"),
  kana("ね", "ne", "Like ne in net", "ねこ", "cat"),
  kana("の", "no", "A clean noh", "のむ", "to drink"),
  kana("は", "ha", "Usually ha; ‘wa’ as topic particle", "はな", "flower"),
  kana("ひ", "hi", "A soft hee", "ひと", "person"),
  kana("ふ", "fu", "A breathy foo", "ふね", "boat"),
  kana("へ", "he", "Usually he; ‘e’ as direction particle", "へや", "room"),
  kana("ほ", "ho", "A clean hoh", "ほし", "star"),
  kana("ま", "ma", "A clean mah", "まど", "window"),
  kana("み", "mi", "Like me", "みみ", "ear"),
  kana("む", "mu", "A short moo", "むし", "insect"),
  kana("め", "me", "Like me in met", "め", "eye"),
  kana("も", "mo", "A clean moh", "もも", "peach"),
  kana("や", "ya", "Like ya in yacht", "やま", "mountain"),
  kana("ゆ", "yu", "Like you", "ゆき", "snow"),
  kana("よ", "yo", "Like yo", "よる", "night"),
  kana("ら", "ra", "Light tapped r", "らいねん", "next year"),
  kana("り", "ri", "Light tapped ree", "りんご", "apple"),
  kana("る", "ru", "Light tapped roo", "さる", "monkey"),
  kana("れ", "re", "Light tapped reh", "れきし", "history"),
  kana("ろ", "ro", "Light tapped roh", "ろく", "six"),
  kana("わ", "wa", "A clean wah", "わたし", "I / me"),
  kana("を", "o", "Object particle; pronounced o", "を", "object marker"),
  kana("ん", "n", "The final n sound", "ほん", "book"),
];

const pickKana = (...symbols: string[]) =>
  symbols.map((symbol) => HIRAGANA.find((card) => card.jp === symbol)!);

const word = (
  id: string,
  jp: string,
  romaji: string,
  en: string,
  note?: string,
  tokens?: string[],
): StudyCard => ({ id, jp, romaji, en, note, tokens });

export const UNITS: Unit[] = [
  {
    id: "foundations",
    number: "一",
    title: "First sounds",
    description: "Build your reading base one friendly row at a time.",
    accent: "vermillion",
    lessons: [
      { id: "vowels", title: "The five vowels", eyebrow: "Hiragana", description: "Meet あ・い・う・え・お and their pure vowel sounds.", kind: "kana", xp: 20, cards: pickKana("あ", "い", "う", "え", "お") },
      { id: "first-hello", title: "Say hello", eyebrow: "First words", description: "Use the greetings you will hear every day.", kind: "words", xp: 25, cards: [
        word("ohayou", "おはよう", "ohayou", "good morning", "Friendly; add ございます to be polite"),
        word("konnichiwa", "こんにちは", "konnichiwa", "hello / good afternoon", "The final は is pronounced wa here"),
        word("arigatou", "ありがとう", "arigatou", "thank you"),
      ] },
      { id: "k-row", title: "The K row", eyebrow: "Hiragana", description: "Add one consonant to the five vowel sounds.", kind: "kana", xp: 20, cards: pickKana("か", "き", "く", "け", "こ") },
      { id: "polite-basics", title: "Polite basics", eyebrow: "Useful words", description: "Be kind, get attention, and say good night.", kind: "words", xp: 25, cards: [
        word("sumimasen", "すみません", "sumimasen", "excuse me / sorry"),
        word("onegaishimasu", "おねがいします", "onegaishimasu", "please", "Literally: I humbly request"),
        word("oyasumi", "おやすみ", "oyasumi", "good night"),
        word("hai", "はい", "hai", "yes"),
      ] },
      { id: "s-row", title: "The S row", eyebrow: "Hiragana", description: "Watch the special sound し (shi).", kind: "kana", xp: 20, cards: pickKana("さ", "し", "す", "せ", "そ") },
    ],
  },
  {
    id: "reading",
    number: "二",
    title: "Read more",
    description: "Complete the core rows and begin reading real words.",
    accent: "matcha",
    lessons: [
      { id: "t-row", title: "The T row", eyebrow: "Hiragana", description: "Notice the special sounds ち (chi) and つ (tsu).", kind: "kana", xp: 20, cards: pickKana("た", "ち", "つ", "て", "と") },
      { id: "numbers", title: "Numbers 1–5", eyebrow: "First words", description: "Count the first five things around you.", kind: "words", xp: 25, cards: [
        word("ichi", "いち", "ichi", "one"), word("ni", "に", "ni", "two"), word("san", "さん", "san", "three"), word("yon", "よん", "yon", "four"), word("go", "ご", "go", "five"),
      ] },
      { id: "n-row", title: "The N row", eyebrow: "Hiragana", description: "A regular row with five smooth sounds.", kind: "kana", xp: 20, cards: pickKana("な", "に", "ぬ", "ね", "の") },
      { id: "h-row", title: "The H row", eyebrow: "Hiragana", description: "Meet the breathy ふ (fu).", kind: "kana", xp: 20, cards: pickKana("は", "ひ", "ふ", "へ", "ほ") },
      { id: "school-things", title: "School things", eyebrow: "Vocabulary", description: "Name the people and objects in a classroom.", kind: "words", xp: 30, cards: [
        word("gakkou", "がっこう", "gakkou", "school", "Small っ doubles the next consonant"),
        word("sensei", "せんせい", "sensei", "teacher"),
        word("gakusei", "がくせい", "gakusei", "student"),
        word("hon", "ほん", "hon", "book"),
        word("enpitsu", "えんぴつ", "enpitsu", "pencil"),
      ] },
    ],
  },
  {
    id: "complete-kana",
    number: "三",
    title: "Complete the map",
    description: "Finish basic hiragana and connect sounds into phrases.",
    accent: "indigo",
    lessons: [
      { id: "m-row", title: "The M row", eyebrow: "Hiragana", description: "Five useful, regular sounds.", kind: "kana", xp: 20, cards: pickKana("ま", "み", "む", "め", "も") },
      { id: "y-r-w", title: "Y, R, W & N", eyebrow: "Hiragana", description: "Finish the 46 basic characters.", kind: "kana", xp: 30, cards: pickKana("や", "ゆ", "よ", "ら", "り", "る", "れ", "ろ", "わ", "を", "ん") },
      { id: "classroom", title: "In the classroom", eyebrow: "Vocabulary", description: "Talk about your space and your study.", kind: "words", xp: 30, cards: [
        word("kyoushitsu", "きょうしつ", "kyoushitsu", "classroom"),
        word("tsukue", "つくえ", "tsukue", "desk"),
        word("isu", "いす", "isu", "chair"),
        word("kaban", "かばん", "kaban", "bag"),
        word("benkyou", "べんきょう", "benkyou", "study"),
      ] },
      { id: "about-me", title: "About me", eyebrow: "Core phrases", description: "Introduce yourself with a dependable sentence pattern.", kind: "conversation", xp: 35, cards: [
        word("watashi", "わたし", "watashi", "I / me"),
        word("student-sentence", "わたしはがくせいです", "watashi wa gakusei desu", "I am a student", "は is pronounced wa as the topic marker", ["わたし", "は", "がくせい", "です"]),
        word("name-sentence", "わたしのなまえはジェームズです", "watashi no namae wa Jeemuzu desu", "My name is James", "Names are normally written in katakana", ["わたし", "の", "なまえ", "は", "ジェームズ", "です"]),
      ] },
    ],
  },
  {
    id: "conversation",
    number: "四",
    title: "Mini conversations",
    description: "Use familiar words to ask, answer, and connect.",
    accent: "sakura",
    lessons: [
      { id: "likes", title: "Things I like", eyebrow: "Conversation", description: "Share a simple preference with がすきです.", kind: "conversation", xp: 35, cards: [
        word("suki", "すき", "suki", "liked / favorite"),
        word("nihongo", "にほんご", "nihongo", "Japanese language"),
        word("like-japanese", "にほんごがすきです", "nihongo ga suki desu", "I like Japanese", "が marks the thing you like", ["にほんご", "が", "すき", "です"]),
        word("like-question", "なにがすきですか", "nani ga suki desu ka", "What do you like?", "か makes the sentence a question", ["なに", "が", "すき", "です", "か"]),
      ] },
      { id: "questions", title: "Ask a question", eyebrow: "Conversation", description: "Ask names, objects, and locations.", kind: "conversation", xp: 35, cards: [
        word("name-question", "おなまえはなんですか", "onamae wa nan desu ka", "What is your name?", undefined, ["おなまえ", "は", "なん", "です", "か"]),
        word("what-question", "これはなんですか", "kore wa nan desu ka", "What is this?", undefined, ["これ", "は", "なん", "です", "か"]),
        word("where-question", "どこですか", "doko desu ka", "Where is it?", undefined, ["どこ", "です", "か"]),
      ] },
      { id: "how-are-you", title: "How are you?", eyebrow: "Conversation", description: "Open and close a friendly exchange.", kind: "conversation", xp: 40, cards: [
        word("genki-question", "げんきですか", "genki desu ka", "How are you?", undefined, ["げんき", "です", "か"]),
        word("genki-answer", "はい、げんきです", "hai, genki desu", "Yes, I’m well", undefined, ["はい", "げんき", "です"]),
        word("yoroshiku", "よろしくおねがいします", "yoroshiku onegaishimasu", "Nice to meet you / please treat me well", "A set phrase after an introduction", ["よろしく", "おねがいします"]),
      ] },
      { id: "final-review", title: "First conversation", eyebrow: "Review", description: "Put greetings, identity, school, and likes together.", kind: "conversation", xp: 50, cards: [
        word("polite-morning", "おはようございます", "ohayou gozaimasu", "good morning (polite)", undefined, ["おはよう", "ございます"]),
        word("are-student", "がくせいですか", "gakusei desu ka", "Are you a student?", undefined, ["がくせい", "です", "か"]),
        word("yes-student", "はい、がくせいです", "hai, gakusei desu", "Yes, I am a student", undefined, ["はい", "がくせい", "です"]),
        word("thanks", "ありがとうございます", "arigatou gozaimasu", "thank you (polite)", undefined, ["ありがとう", "ございます"]),
      ] },
    ],
  },
];

export const ALL_LESSONS = UNITS.flatMap((unit) => unit.lessons);
export const ALL_CARDS = Array.from(
  new Map([...HIRAGANA, ...ALL_LESSONS.flatMap((lesson) => lesson.cards)].map((card) => [card.id, card])).values(),
);

export const KANA_ROWS = [
  { label: "Vowels", values: ["あ", "い", "う", "え", "お"] },
  { label: "K", values: ["か", "き", "く", "け", "こ"] },
  { label: "S", values: ["さ", "し", "す", "せ", "そ"] },
  { label: "T", values: ["た", "ち", "つ", "て", "と"] },
  { label: "N", values: ["な", "に", "ぬ", "ね", "の"] },
  { label: "H", values: ["は", "ひ", "ふ", "へ", "ほ"] },
  { label: "M", values: ["ま", "み", "む", "め", "も"] },
  { label: "Y", values: ["や", "", "ゆ", "", "よ"] },
  { label: "R", values: ["ら", "り", "る", "れ", "ろ"] },
  { label: "W", values: ["わ", "", "", "を", ""] },
  { label: "Final", values: ["ん", "", "", "", ""] },
];
