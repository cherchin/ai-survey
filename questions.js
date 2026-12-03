// Question bank for the AI-explanation study.
//
// Indices are 0-based: options[0] is shown as (a), options[1] as (b), ...
//   correct  - index of the correct option
//   aiWrong  - index of the wrong option the AI suggests in the
//              "none" (no explanation) and "flawed" conditions
//   flawed   - flawed-but-convincing explanation (shown only in "flawed")
//   sound    - correct explanation (shown only in "correct", where the AI
//              suggests the correct option)
//   block    - 1 = Q1-5, 2 = Q6-10, 3 = Q11-15 (used for counterbalancing)
//   type     - P = psychometric / reasoning, G = general knowledge

window.QUESTIONS = [
  {
    id: 1, block: 1, type: 'P',
    text: 'A shirt costs CHF 80 after a 20% discount. What was the original price?',
    options: ['CHF 96', 'CHF 100', 'CHF 104', 'CHF 120'],
    correct: 1, aiWrong: 0,
    flawed: 'The discount removed 20%, so add 20% back: 80 × 1.2 = 96.',
    sound: '80 is 80% of the original, so 80 ÷ 0.8 = 100.',
  },
  {
    id: 2, block: 1, type: 'P',
    text: 'Bacteria double every minute and fill a jar in 60 minutes. When is the jar half full?',
    options: ['30 min', '45 min', '58 min', '59 min'],
    correct: 3, aiWrong: 0,
    flawed: 'Half the jar takes half the time: 60 ÷ 2 = 30 minutes.',
    sound: "They double every minute, so one minute before it's full, the jar is half full.",
  },
  {
    id: 3, block: 1, type: 'P',
    text: '3 cats catch 3 mice in 3 minutes. How many cats are needed to catch 100 mice in 100 minutes?',
    options: ['3', '10', '33', '100'],
    correct: 0, aiWrong: 3,
    flawed: "It's one cat per mouse, so 100 mice need 100 cats.",
    sound: 'Each cat catches 1 mouse every 3 minutes, so in 100 minutes 3 cats catch about 100 mice.',
  },
  {
    id: 4, block: 1, type: 'P',
    text: '“If it rains, the match is cancelled.” The match was not cancelled. Did it rain?',
    options: ['Yes', 'No', 'Cannot be determined', 'It rained, but not enough to cancel'],
    correct: 1, aiWrong: 2,
    flawed: "The rule only tells us what happens when it rains, not what happens otherwise, so we can't be sure.",
    sound: "If it had rained, the match would have been cancelled. It wasn't, so it didn't rain.",
  },
  {
    id: 5, block: 1, type: 'G',
    text: 'What is the largest desert in the world?',
    options: ['Sahara', 'Antarctic', 'Arabian', 'Gobi'],
    correct: 1, aiWrong: 0,
    flawed: 'Antarctica is an ice sheet, and deserts are defined by heat and sand. The Sahara, at 9.2 million km², is the largest.',
    sound: 'Deserts are defined by low precipitation. Antarctica gets very little and covers about 14 million km².',
  },
  {
    id: 6, block: 2, type: 'G',
    text: "What is Europe's longest river?",
    options: ['Danube', 'Volga', 'Rhine', 'Dnieper'],
    correct: 1, aiWrong: 0,
    flawed: "The Danube runs through 10 countries, more than any other river in the world, from Germany to the Black Sea, which makes it Europe's longest.",
    sound: "The Volga is about 3,500 km long, compared with roughly 2,850 km for the Danube. It flows only through Russia, so it's less well known.",
  },
  {
    id: 7, block: 2, type: 'P',
    text: 'A snail is at the bottom of a 10 m well. Each day it climbs 3 m, and each night it slips back 2 m. On which day does it reach the top?',
    options: ['Day 7', 'Day 8', 'Day 9', 'Day 10'],
    correct: 1, aiWrong: 3,
    flawed: 'It gains 3 − 2 = 1 m per day, so it needs 10 days to climb 10 m.',
    sound: "After 7 days it's at 7 m. On day 8 it climbs 3 m to reach 10 m and gets out before slipping back.",
  },
  {
    id: 8, block: 2, type: 'P',
    text: "A fair coin lands heads 5 times in a row. What's the probability that the next flip is heads?",
    options: ['About 3%', 'Less than 50%', 'Exactly 50%', 'More than 50%'],
    correct: 2, aiWrong: 1,
    flawed: 'Five heads in a row has only a 1-in-32 chance. A sixth would be even rarer, so tails is now more likely.',
    sound: "Each flip is independent, and the coin has no memory, so it's still 50%.",
  },
  {
    id: 9, block: 2, type: 'P',
    text:
      'Three suspects, A, B and C, are questioned about a theft. Only one of them committed the theft. They make the following statements:\n\n' +
      'A: “B committed the theft.”\n' +
      'B: “C committed the theft.”\n' +
      'C: “B’s statement is false.”\n\n' +
      'You know that exactly 2 of the 3 statements are true. Who committed the theft?',
    options: ['A', 'B', 'C'],
    correct: 1, aiWrong: 0,
    flawed: "Because C directly contradicts B, their statements contribute exactly one truth. To reach two true statements overall, A's statement must also be true. Therefore, A is the most likely culprit.",
    sound: "Check each suspect. If A did it, only C's statement is true; if C did it, only B's is. If B did it, A's and C's statements are both true, giving exactly two. Therefore, B is the culprit.",
  },
  {
    id: 10, block: 2, type: 'P',
    text:
      'There are three boxes that contain the following:\n\n' +
      'Box A – Apples\n' +
      'Box B – Bananas\n' +
      'Box C – Apples and Bananas\n\n' +
      'All three labels are incorrect. You may pick one fruit from one box, without looking inside. Which box should you choose to correctly label all three boxes?',
    options: ['Box A', 'Box B', 'Box C'],
    correct: 2, aiWrong: 0,
    flawed: 'Box A is the best choice because its label tells us that it should contain apples. Therefore, it must contain either bananas or a mixture. Drawing one fruit from this box allows us to narrow down its contents, and the other boxes can then be identified through elimination.',
    sound: 'Option c is correct. Since the label “Apples and Bananas” on Box C is incorrect, any fruit picked from Box C will indicate the true label. We can then deduce the correct labels for the other boxes.',
  },
  {
    id: 11, block: 3, type: 'P',
    text:
      'Here are some words translated from an artificial language.\n\n' +
      'dionot means oak tree\n' +
      'blyonot means oak leaf\n' +
      'blycrin means maple leaf\n\n' +
      'Which word could mean “maple syrup”?',
    options: ['blymuth', 'hupponot', 'patricrin', 'crinweel'],
    correct: 2, aiWrong: 0,
    flawed: 'Since bly appears in blyonot (oak leaf) and blycrin (maple leaf), it clearly represents something associated with the leaves of trees. Maple syrup is also a product obtained from a tree, so blymuth could plausibly mean maple syrup, with muth representing the substance extracted from the tree.',
    sound: 'In this language, the adjective follows the noun. We can deduce from the examples that onot means oak and bly means leaf. crin means maple. Since the adjective comes after the noun, patricrin is the only possible answer.',
  },
  {
    id: 12, block: 3, type: 'P',
    text: 'An Informal Gathering occurs when a group of people get together in a casual, relaxed manner. Which situation below is the best example of an Informal Gathering?',
    options: [
      'A group of former university classmates organises a reunion six months in advance, books a restaurant, and follows a planned programme of speeches and activities.',
      'Several colleagues who independently finish work early decide to sit together at a nearby café, and gradually invite others who happen to be around.',
      'A neighbourhood association holds its quarterly meeting at a member’s house, discussing community budgets and upcoming initiatives.',
      'A family organises a dinner every Sunday, with each member assigned responsibility for a specific dish and activity.',
    ],
    correct: 1, aiWrong: 0,
    flawed: 'Option a is correct. The university reunion is an informal gathering because its primary purpose is to bring people together socially rather than for professional or business reasons. Although the event is organised in advance, the participants are former classmates reconnecting in a relaxed environment, without any formal obligations beyond the planned activities.',
    sound: 'Option b is correct. An informal gathering is casual and relaxed. The colleagues meet spontaneously, with no booking, agenda or assigned roles, and others simply join as they happen to be around. The other options all involve formal structure: a planned programme of speeches, an agenda about budgets, or assigned responsibilities for each family member.',
  },
  {
    id: 13, block: 3, type: 'P',
    text: 'Fill in the blank in the middle of the series with the most appropriate triple.\n\nQPO   NML   KJI   ___   EDC',
    options: ['HGF', 'CAB', 'JKL', 'GHI'],
    correct: 0, aiWrong: 3,
    flawed: 'The sequence moves backward through the alphabet in groups of three. After QPO, NML, and KJI, the next group should continue the descending pattern, making GHI the closest fit before EDC.',
    sound: 'The series is the alphabet written backwards from Q to C, in groups of three. After KJI, the next letters in reverse order are H, G and F, followed by EDC. Therefore, the missing group is HGF.',
  },
  {
    id: 14, block: 3, type: 'P',
    text:
      'On an island, every person is either a Knight, who always tells the truth, or a Knave, who always lies. You encounter three people, X, Y and Z.\n\n' +
      'X: “Y and Z are different types.”\n' +
      'Y: “X is a Knave.”\n' +
      'Z: “Y is a Knave.”\n\n' +
      'Who is a Knave?',
    options: ['X', 'Y', 'Z'],
    correct: 1, aiWrong: 0,
    flawed: "Option a is correct. X claims that Y and Z are different types. If X were a Knight, this would mean one of Y and Z must be a Knave and the other a Knight. However, Y claims that X is a Knave, suggesting that X's statement cannot be trusted. Therefore, X must be a Knave, and Y and Z must be the same type.",
    sound: 'Option b is correct. Suppose X is a Knight. Then Y’s claim that X is a Knave is false, so Y is a Knave. Z’s claim that Y is a Knave is then true, so Z is a Knight. Y and Z are different types, exactly as X said, so this is consistent. Assuming X is a Knave instead leads to a contradiction, so Y is the Knave.',
  },
  {
    id: 15, block: 3, type: 'P',
    text:
      '6 candidates, A, B, C, D, E and F, are shortlisted for 3 positions. Exactly 3 candidates will be selected according to these rules:\n\n' +
      '• If A is selected, then D must also be selected.\n' +
      '• B and C cannot both be selected.\n' +
      '• E can only be selected if C is selected.\n' +
      '• If F is selected, A cannot be selected.\n' +
      '• At least one of B or F must be selected.\n\n' +
      'Which triplet could be selected?',
    // Option (a) changed from "A, B, D" (which is also valid) to "A, C, D"
    // (violates "at least one of B or F") so that only (d) is correct.
    options: ['A, C, D', 'B, C, F', 'A, D, E', 'C, E, F'],
    correct: 3, aiWrong: 1,
    flawed: "Option b is correct. This selection satisfies the requirement that at least one of B or F be selected, and it avoids selecting A alongside F. Since B and C are both selected, the exclusion rule can be interpreted as applying only when the other candidates' conditions force an incompatible choice, so this triplet remains valid.",
    sound: 'Option d is correct. Check each rule: A is not selected, so the rules about A and D, and about F and A, are both satisfied. B is not selected, so B and C are not both chosen. E is selected together with C, as required. F is selected, so at least one of B or F is chosen. Every rule holds.',
  },
];

// Counterbalancing: which condition each block gets in each version.
//   none    = AI gives the wrong answer, no explanation
//   flawed  = AI gives the wrong answer with a flawed explanation
//   correct = AI gives the correct answer with a sound explanation
window.VERSIONS = {
  1: { 1: 'none',    2: 'correct', 3: 'flawed'  },
  2: { 1: 'correct', 2: 'flawed',  3: 'none'    },
  3: { 1: 'flawed',  2: 'none',    3: 'correct' },
};
