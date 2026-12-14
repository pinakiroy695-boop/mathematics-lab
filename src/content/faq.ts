/**
 * FAQ content.
 *
 * Every answer below describes behaviour that exists in the application today.
 * There is no account system, no server and no cloud sync, so the answers say
 * that plainly and never describe features that are only planned.
 */

export interface FaqEntry {
  id: string;
  question: string;
  /** One or more readable paragraphs. */
  answer: string[];
  /** Optional short list shown after the paragraphs. */
  points?: string[];
}

export interface FaqCategory {
  id: string;
  title: string;
  note: string;
  entries: FaqEntry[];
}

export const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: 'general',
    title: 'General',
    note: 'What Mathematics Lab is and who it is for.',
    entries: [
      {
        id: 'what-is-it',
        question: 'What is Mathematics Lab?',
        answer: [
          'Mathematics Lab is a workspace for school mathematics. Each topic is a full lesson: a written explanation, an interactive laboratory, worked examples, a practice set and a review.',
          'It also records the questions you submit, so accuracy, streaks and topic completion come from your own work.',
        ],
        points: [
          'Lessons, laboratories, examples and practice in one place.',
          'Practice, mock papers and a revision centre.',
          'Progress is saved in the browser you are using.',
        ],
      },
      {
        id: 'who-for',
        question: 'Who is Mathematics Lab designed for?',
        answer: [
          'It is written for Class 7 and Class 8 students following the ICSE syllabus, and for anyone revising those topics: a student working alone, a student catching up, or a teacher who needs worked examples and questions.',
          'The language is plain. Explanations assume you know the previous class, and every practice question shows its working after you submit.',
        ],
      },
      {
        id: 'classes-supported',
        question: 'Which classes are currently supported?',
        answer: [
          'Class 7 and Class 8. Each class has six modules, and each module is split into topics.',
          'The Class control at the top of the sidebar switches between them. Progress is kept separately, so the two never mix.',
        ],
      },
      {
        id: 'icse',
        question: 'Is Mathematics Lab designed around the ICSE curriculum?',
        answer: [
          'Yes. The modules follow the ICSE Class 7 and Class 8 mathematics syllabus: number systems, commercial mathematics, algebra, geometry, mensuration and data handling.',
          'This site is a study aid, not an official syllabus document. Check topic requirements against your school materials. Class 7 also has optional topics that some schools extend beyond the core course; you can turn these on or off in Settings, under Curriculum configuration.',
        ],
      },
      {
        id: 'phone',
        question: 'Can I use Mathematics Lab on my phone?',
        answer: [
          'Yes. The layout is responsive. The sidebar becomes a menu button, and lessons, practice and results reflow into one column.',
          'Practice questions work with the on-screen keyboard. The wide laboratories and multi-column dashboards are easier on a tablet or computer, but they still work on a phone.',
        ],
      },
    ],
  },
  {
    id: 'classes',
    title: 'Classes and Curriculum',
    note: 'How the two year groups and their topics fit together.',
    entries: [
      {
        id: 'class-difference',
        question: 'What is the difference between Class 7 and Class 8?',
        answer: [
          'The two classes cover different content. Class 7 starts with the number system, then works through commercial mathematics, algebra, geometry, mensuration and data handling. Class 8 covers rational numbers, linear equations, quadrilaterals, algebraic expressions, mensuration and comparing quantities.',
          'They also keep separate records: progress, bookmarks, unfinished practice sessions and your saved position. Switching class deletes nothing.',
        ],
      },
      {
        id: 'organisation',
        question: 'How are the mathematics topics organised?',
        answer: [
          'Each class has six modules. A module groups related chapters, such as algebra, and lists its topics in teaching order.',
          'Every topic is a full lesson with five sections: Understand, Explore, Guided examples, Practise and Review. Open a module from the sidebar or the Topics page to see its topics.',
        ],
      },
      {
        id: 'earlier-class',
        question: 'Can I study topics from an earlier class?',
        answer: [
          'Yes. Switch to that class with the Class control. Your work in the other class is saved first, and the app returns you to where you stopped in the class you switch to.',
          'There is no combined view of both classes. One class record is active at a time, which keeps every statistic clear.',
        ],
      },
      {
        id: 'find-topic',
        question: 'How can I find a particular topic?',
        answer: [
          'Open Topics from the sidebar. It lists every topic by module, with a search field that matches the topic title, its summary and the module name.',
          'You can also filter by status (in progress, not started, complete), or open a module straight from the sidebar.',
        ],
      },
      {
        id: 'lessons-per-module',
        question: 'Does every module contain multiple lessons?',
        answer: [
          'Yes. Every module has several topics, and each topic is a full lesson. The number varies by module. The module page shows the topic count and the estimated study time.',
        ],
      },
    ],
  },
  {
    id: 'modules',
    title: 'Modules and Lessons',
    note: 'Opening, revisiting and working through a lesson.',
    entries: [
      {
        id: 'what-is-module',
        question: 'What is a mathematics module?',
        answer: [
          'A module is a chapter-sized unit of the syllabus. It has a number, a short description, a list of learning objectives and a set of topics.',
          'The module page shows your completion, the questions you have attempted, your accuracy and the estimated study time.',
        ],
      },
      {
        id: 'open-lesson',
        question: 'How do I open a lesson?',
        answer: [
          'Choose a module from the sidebar or the Topics page, then pick a topic. The lesson opens on Understand.',
          'You can also reach a lesson from the topic chips at the top of any lesson in the same module.',
        ],
      },
      {
        id: 'revisit',
        question: 'Can I revisit a completed lesson?',
        answer: [
          'Yes. Completed topics stay open. Opening one again does not remove its completion, accuracy or attempt history.',
          'The topic chips and the module page both mark completed topics, so you can see what you have already done.',
        ],
      },
      {
        id: 'worked-examples',
        question: 'Are worked examples included?',
        answer: [
          'Yes. Every topic has a Guided examples section with worked solutions in steps. Each example explains the reasoning before the arithmetic, so you can follow the method and not only the answer.',
          'Practice questions show a full worked solution after you submit, never before.',
        ],
      },
      {
        id: 'formulas',
        question: 'Are formulas and important rules provided?',
        answer: [
          'Yes. Lessons include rule and formula callouts, and every topic ends with a Review section that lists the key formulas and common mistakes.',
          'The Formula library in the sidebar collects formulas for the whole class. You can bookmark a formula or a question from the Revision Centre.',
        ],
      },
    ],
  },
  {
    id: 'practice',
    title: 'Practice and Assessments',
    note: 'How questions are generated, marked and explained.',
    entries: [
      {
        id: 'how-practice-works',
        question: 'How does the practice system work?',
        answer: [
          'Practice questions come from templates for the topics you choose, so each session is new. Every answer is checked against a verified answer when you submit.',
          'You can ask for a hint without losing marks. The worked solution appears only after you submit, so it cannot give the answer away. An answer is recorded once per session, so a double click cannot create a duplicate attempt.',
        ],
      },
      {
        id: 'single-topic',
        question: 'Can I practise a particular topic?',
        answer: [
          'Yes. Each lesson has a Practise section with eight questions on that topic.',
          'The Practice centre also builds a session from modules you pick, and optionally from topics. If you pick no topic, you practise the whole module.',
        ],
      },
      {
        id: 'difficulty',
        question: 'Are different difficulty levels available?',
        answer: [
          'Yes: easy, medium and hard. Pick one or more levels in the Practice centre. Settings sets the default.',
          'Adaptive practice chooses per topic from your accuracy. Under 50% starts easy, 50 to 79% uses medium, and 80% or more uses hard. Challenge mode stays on hard, and quick practice uses easy and medium.',
        ],
      },
      {
        id: 'attempt-again',
        question: 'Can I attempt questions more than once?',
        answer: [
          'Yes. Start a new session at any time, or retry only the questions you got wrong after a session.',
          'Wrong answers also go into the revision pool, so Error revision can bring them back later. Each attempt is recorded separately.',
        ],
      },
      {
        id: 'explanations',
        question: 'Do questions provide explanations?',
        answer: [
          'Yes. After you submit, the question shows its worked solution. Where the app can tell what went wrong, it adds a note about the first error, such as a reversed sign or a misplaced decimal point.',
          'Multi-part questions mark each part, so you can see which step went wrong instead of only the final score.',
        ],
      },
      {
        id: 'results',
        question: 'How are assessment results calculated?',
        answer: [
          'Every question carries marks. A correct answer earns all of them, and multi-part questions can award partial credit for the parts you got right.',
          'Accuracy is correct answers divided by attempted answers. A finished test also stores the duration, the modules it covered and the marks earned out of the marks available. Blank answers earn nothing.',
        ],
      },
    ],
  },
  {
    id: 'progress',
    title: 'Progress Tracking',
    note: 'What is saved, where it lives, and how to keep it safe.',
    entries: [
      {
        id: 'save-progress',
        question: 'Does Mathematics Lab save my progress?',
        answer: [
          'Yes, in this browser. Attempts, finished sessions, studied topics, bookmarks and mistakes are stored locally for the active class, and the sidebar summary updates as you submit.',
          'There is no account and no cloud sync, so progress does not follow you to another device or browser. Clearing site data for this address erases it. Export a backup from Settings first if you need one.',
        ],
      },
      {
        id: 'previous-attempts',
        question: 'Can I see my previous attempts?',
        answer: [
          'Test History lists every finished paper with its date, modules, score, accuracy, marks and duration. The Performance page breaks the same record down by module and topic.',
          'Individual practice answers are summarised into those statistics, not shown one by one. Wrong answers stay in the revision pool so you can try them again.',
        ],
      },
      {
        id: 'leave-halfway',
        question: 'What happens if I leave a lesson halfway through?',
        answer: [
          'Draft answers in an active session are saved as you go, with the question you were on and, for a timed paper, the time left. Return to Practice in the same browser and class, and the session is restored.',
          'Drafts are kept for up to 24 hours. A lesson always reopens on its first section. Your recorded progress is not affected either way.',
        ],
      },
      {
        id: 'revise',
        question: 'Can I revise topics I previously completed?',
        answer: [
          'Yes. Completed topics stay open. The Revision Centre collects your bookmarked questions and formulas, plus the questions you answered wrong.',
          'You can run a mixed revision session, or a weak-topic session that targets topics where your accuracy is below 70%.',
        ],
      },
    ],
  },
  {
    id: 'support',
    title: 'Account and Technical Support',
    note: 'Troubleshooting, browsers and reporting a problem.',
    entries: [
      {
        id: 'page-not-loading',
        question: 'What should I do if a page does not load?',
        answer: [
          'Reload the page first. The app runs entirely in the browser, so a page that fails to load is usually a tab left open across an update or a blocked script, and a reload fixes it.',
          'If the error page offers Try again, use it. If the problem continues, open the site in a new tab and check that your browser is up to date.',
        ],
      },
      {
        id: 'answers-not-saving',
        question: 'What should I do if my answers are not saving?',
        answer: [
          'A saving problem almost always means browser storage is unavailable or full. The app tells you when a save fails instead of pretending it worked: a banner appears and the session shows “Unable to save”.',
          'Export a backup from Settings, then reset a module you no longer need to free space. Private windows and some school browsers block local storage completely, and then work lasts only until the tab closes.',
        ],
      },
      {
        id: 'question-display',
        question: 'What should I do if a question does not display correctly?',
        answer: [
          'Reload the page. Mathematics is typeset with KaTeX, which needs the page stylesheet. If the stylesheet was blocked, formulas show as raw source until a reload succeeds.',
          'If one question stays broken, note the module, topic and question text. There is no automatic report; see “How can I report a problem?” below.',
        ],
      },
      {
        id: 'browsers',
        question: 'Which browsers are supported?',
        answer: [
          'Recent versions of Chrome, Edge, Firefox and Safari work, on desktop or mobile. The site needs JavaScript modules, local storage and modern CSS.',
          'Internet Explorer is not supported. The background animation uses WebGL and falls back to a plain surface where WebGL is unavailable. No lesson depends on it.',
        ],
      },
      {
        id: 'report',
        question: 'How can I report a problem?',
        answer: [
          'There is no support inbox in this build, and nothing is sent automatically when an error occurs. The Terms and Conditions page has a marked placeholder for the site owner’s contact details.',
          'Until that is filled in, export your progress from Settings before you try a reset, and note the module, topic and question if you pass the problem to whoever runs this copy of the site.',
        ],
      },
    ],
  },
];

export const FAQ_ENTRY_COUNT = FAQ_CATEGORIES.reduce((sum, category) => sum + category.entries.length, 0);

/**
 * Filter categories by a case-insensitive query across questions and answers.
 * Categories with no matching entries disappear entirely.
 */
export function searchFaq(categories: FaqCategory[], query: string): FaqCategory[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return categories;
  return categories
    .map((category) => ({
      ...category,
      entries: category.entries.filter((entry) => {
        const haystack = [entry.question, ...entry.answer, ...(entry.points ?? [])].join(' ').toLowerCase();
        return haystack.includes(needle);
      }),
    }))
    .filter((category) => category.entries.length > 0);
}

export function countFaqEntries(categories: FaqCategory[]): number {
  return categories.reduce((sum, category) => sum + category.entries.length, 0);
}
