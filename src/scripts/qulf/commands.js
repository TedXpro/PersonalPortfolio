// What you can write in Qulf: short programs to try, in both languages. The Amharic is a first draft.
// Each one says what it does (`en`, `am`), shows the words to remember (`show`), and has a program that runs (`code`).
export const GROUPS = [
  {
    id: "talk", en: "Show and ask", am: "ማሳየት እና መጠየቅ",
    commands: [
      {
        id: "print", en: "Show something", am: "ነገርን ማሳየት",
        show: { en: 'print("Hello")', am: 'አትም("ሰላም")' },
        code: { en: 'print("Hello")\nprint(1, 2, 3)', am: 'አትም("ሰላም")\nአትም(1, 2, 3)' },
      },
      {
        id: "inside", en: "Put a value inside text", am: "በጽሑፍ ውስጥ ዋጋ ማስገባት",
        show: { en: '"Hello {name}"', am: '"ሰላም {ስም}"' },
        code: { en: 'name = "Sara"\nage = 21\nprint("{name} will be {age + 1} next year")', am: 'ስም = "ሳራ"\nዕድሜ = 21\nአትም("{ስም} በሚቀጥለው ዓመት {ዕድሜ + 1} ትሆናለች")' }, line: 3,
      },
      {
        id: "input", en: "Ask a question", am: "ጥያቄ መጠየቅ",
        show: { en: 'input("Your name? ")', am: 'ጠይቅ("ስምዎ? ")' },
        code: { en: 'name = input("Your name? ")\nprint("Hello {name}, your name has {len(name)} letters")', am: 'ስም = ጠይቅ("ስምዎ? ")\nአትም("ሰላም {ስም}፣ ስምዎ {ርዝመት(ስም)} ፊደላት አሉት")' },
      },
      {
        id: "input_number", en: "Ask for a number, again if it isn't one", am: "ቁጥር መጠየቅ፤ ቁጥር ካልሆነ እንደገና ይጠይቃል",
        show: { en: 'input_number("Your age? ")', am: 'ቁጥር_ጠይቅ("ዕድሜዎ? ")' },
        code: { en: 'age = input_number("Your age? ")\nprint("Next year: {age + 1}")', am: 'ዕድሜ = ቁጥር_ጠይቅ("ዕድሜዎ? ")\nአትም("በሚቀጥለው ዓመት: {ዕድሜ + 1}")' },
      },
    ],
  },
  {
    id: "flow", en: "Choose and repeat", am: "መምረጥ እና መድገም",
    commands: [
      {
        id: "if", en: "Do something only if it's true", am: "እውነት ከሆነ ብቻ መሥራት",
        show: { en: "if x > 10:", am: "ከሆነ ሀ > 10:" },
        code: {
          en: 'x = 7\nif x > 10:\n    print("large")\nelif x > 5:\n    print("medium")\nelse:\n    print("small")',
          am: 'ሀ = 7\nከሆነ ሀ > 10:\n    አትም("ትልቅ")\nወይምከሆነ ሀ > 5:\n    አትም("መካከለኛ")\nአለበለዚያ:\n    አትም("ትንሽ")',
        }, line: 4,
      },
      {
        id: "repeat", en: "Repeat a number of times", am: "የተወሰነ ጊዜ መድገም",
        show: { en: "repeat 3 times:", am: "ድገም 3 ጊዜ:" },
        code: { en: 'repeat 3 times:\n    print("Hi")', am: 'ድገም 3 ጊዜ:\n    አትም("ሰላም")' },
      },
      {
        id: "for", en: "Count, with the last number included", am: "መቁጠር፤ የመጨረሻው ቁጥርም ይካተታል",
        show: { en: "for i in 1 to 5:", am: "ለእያንዳንዱ ተራ ውስጥ 1 እስከ 5:" },
        code: { en: 'for i in 1 to 5:\n    print("{i} times {i} is {i * i}")', am: 'ለእያንዳንዱ ተራ ውስጥ 1 እስከ 5:\n    አትም("{ተራ} ሲባዛ በ{ተራ} {ተራ * ተራ} ነው")' }, line: 2,
      },
      {
        id: "while", en: "Repeat as long as it's true", am: "እውነት እስከሆነ ድረስ መድገም",
        show: { en: "while x > 0:", am: "እስከሆነ ሀ > 0:" },
        code: { en: 'x = 3\nwhile x > 0:\n    print(x)\n    x -= 1\nprint("Go!")', am: 'ሀ = 3\nእስከሆነ ሀ > 0:\n    አትም(ሀ)\n    ሀ -= 1\nአትም("ጀምር!")' }, line: 4,
      },
    ],
  },
  {
    id: "keep", en: "Keep things together", am: "ነገሮችን አብሮ መያዝ",
    commands: [
      {
        id: "list", en: "A list, in order", am: "በቅደም ተከተል የሆነ ዝርዝር",
        show: { en: 'names = ["Sara", "Abebe"]', am: 'ስሞች = ["ሳራ", "አበበ"]' },
        code: {
          en: 'names = ["Sara", "Abebe"]\nnames.add("Lily")\nprint(names[0])\nprint(names[-1])\nfor name in names:\n    print("{name}: {len(name)} letters")',
          am: 'ስሞች = ["ሳራ", "አበበ"]\nስሞች.ጨምር("ሊሊ")\nአትም(ስሞች[0])\nአትም(ስሞች[-1])\nለእያንዳንዱ ስም ውስጥ ስሞች:\n    አትም("{ስም}: {ርዝመት(ስም)} ፊደላት")',
        }, line: 2,
      },
      {
        id: "sum", en: "Add up a list, and count it", am: "ዝርዝርን መደመር እና መቁጠር",
        show: { en: "sum(grades) / len(grades)", am: "ድምር(ውጤቶች) / ርዝመት(ውጤቶች)" },
        code: { en: 'grades = [90, 85.5, 78]\nprint("Average: {sum(grades) / len(grades)}")', am: 'ውጤቶች = [90, 85.5, 78]\nአትም("አማካይ: {ድምር(ውጤቶች) / ርዝመት(ውጤቶች)}")' }, line: 2,
      },
      {
        id: "dictionary", en: "Look a value up by its name", am: "ዋጋን በስሙ መፈለግ",
        show: { en: 'prices = {"coffee": 3.5}', am: 'ዋጋዎች = {"ቡና": 3.5}' },
        code: {
          en: 'prices = {"coffee": 3.5, "bread": 2}\nprices["milk"] = 1.25\nprint(prices.get("tea", 0))\nfor item, price in prices:\n    print("{item} costs {price}")',
          am: 'ዋጋዎች = {"ቡና": 3.5, "ዳቦ": 2}\nዋጋዎች["ወተት"] = 1.25\nአትም(ዋጋዎች.አግኝ("ሻይ", 0))\nለእያንዳንዱ ዕቃ, ዋጋ ውስጥ ዋጋዎች:\n    አትም("የ{ዕቃ} ዋጋ {ዋጋ} ነው")',
        }, line: 3,
      },
    ],
  },
  {
    id: "own", en: "Make your own", am: "የራስዎን መፍጠር",
    commands: [
      {
        id: "fn", en: "A function, used by its name", am: "በስሙ የሚጠራ ተግባር",
        show: { en: "fn add(a, b):", am: "ተግባር ደምር(ሀ, ለ):" },
        code: { en: 'fn add(a, b):\n    return a + b\n\nprint(add(1, 2))\nprint(add("a", "b"))', am: 'ተግባር ደምር(ሀ, ለ):\n    መልስ ሀ + ለ\n\nአትም(ደምር(1, 2))\nአትም(ደምር("ሀ", "ለ"))' }, line: 2,
      },
      {
        id: "class", en: "Your own kind of thing", am: "የራስዎ ዓይነት ነገር",
        show: { en: "class Person:", am: "ክፍል ሰው:" },
        code: {
          en: 'class Person:\n    name\n    age\n\n    fn birthday():\n        age += 1\n\nsara = Person("Sara", 21)\nsara.birthday()\nprint(sara)',
          am: 'ክፍል ሰው:\n    ስም\n    ዕድሜ\n\n    ተግባር ልደት():\n        ዕድሜ += 1\n\nሳራ = ሰው("ሳራ", 21)\nሳራ.ልደት()\nአትም(ሳራ)',
        }, line: 6,
      },
      {
        id: "is", en: "Check what kind a value is", am: "ዋጋው ምን ዓይነት እንደሆነ ማየት",
        show: { en: "if thing is Number:", am: "ከሆነ አንዱ ነው ቁጥር:" },
        code: {
          en: 'for thing in [7, "coffee"]:\n    if thing is Number:\n        print(thing * 2)\n    else:\n        print("{thing} is not a number")',
          am: 'ለእያንዳንዱ አንዱ ውስጥ [7, "ቡና"]:\n    ከሆነ አንዱ ነው ቁጥር:\n        አትም(አንዱ * 2)\n    አለበለዚያ:\n        አትም("{አንዱ} ቁጥር አይደለም")',
        }, line: 3,
      },
    ],
  },
  {
    id: "special", en: "What makes Qulf different", am: "ቁልፍን የተለየ የሚያደርገው",
    commands: [
      {
        id: "together", en: "Do several things at once: 2 seconds, not 3", am: "ብዙ ነገሮችን በአንድ ጊዜ መሥራት፦ 3 ሳይሆን 2 ሰከንድ",
        show: { en: "together:", am: "አብሮ:" },
        code: {
          en: 'fn wait(name, seconds):\n    pause(seconds)\n    print("{name} is done")\n\ntogether:\n    wait("Rice", 2)\n    wait("Salad", 1)\n\nprint("Dinner is ready")',
          am: 'ተግባር ጠብቅ(ስም, ሰከንዶች):\n    ቆይ(ሰከንዶች)\n    አትም("{ስም} ደርሷል")\n\nአብሮ:\n    ጠብቅ("ሩዝ", 2)\n    ጠብቅ("ሰላጣ", 1)\n\nአትም("እራት ደርሷል")',
        }, line: 6,
      },
      {
        id: "mistake", en: "Make a mistake, and see it explained", am: "ስህተት ሠርተው ማብራሪያውን ማየት", wrong: true,
        show: { en: 'print("Total: " + 100)', am: 'አትም("ጠቅላላ: " + 100)' },
        code: { en: 'print("Total: " + 100)', am: 'አትም("ጠቅላላ: " + 100)' },
      },
      {
        id: "mix", en: "Mix both languages in one program", am: "ሁለቱን ቋንቋዎች በአንድ ፕሮግራም መቀላቀል",
        show: { en: "repeat 2 ጊዜ:", am: "ድገም 2 times:" },
        code: { en: 'repeat 2 ጊዜ:\n    አትም("ሰላም")\nprint("Hello")', am: 'ድገም 2 times:\n    print("Hello")\nአትም("ሰላም")' },
      },
    ],
  },
];

export const COMMANDS = Object.fromEntries(GROUPS.flatMap((g) => g.commands).map((c) => [c.id, c]));

const docs = "https://github.com/TedXpro/Qulf/blob/main/docs/";
/** Where the rest is written down. */
export const GUIDES = [
  { url: `${docs}LANGUAGE.md`, en: "The full language guide", am: "ሙሉው የቋንቋው መመሪያ" },
  { url: `${docs}KEYWORDS.md`, en: "Every word in English and Amharic", am: "ሁሉም ቃላት በእንግሊዝኛ እና በአማርኛ" },
  { url: `${docs}HOW_IT_WORKS.md`, en: "How the compiler works", am: "ማጠናከሪያው እንዴት እንደሚሠራ" },
];
