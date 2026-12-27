// Story bends (docs/worlds/refraction.md, 8.5): three per Facet, one from each column. Each is told where a town tells things:
// in one line of the Evening Tide, the paper pinned up by the Wick Hall's door. `not`: a loss is foretold, never a surprise.
export interface Bend { id: string; col: 0 | 1 | 2; news: string }
const B = (col: 0 | 1 | 2, rows: [string, string][]): Bend[] => rows.map(([id, news]) => ({ id, col, news }));
export const BENDS: Bend[] = [
  ...B(0, [
    ['brine-young', 'Miss Brine, 20, opens a tea stall. She has no crab yet, and says so twice.'], ['mortimer-mayor', 'Mayor Mortimer thanks the voters, sideways.'],
    ['painter-pupil', 'The late Mrs Vane’s pupil is “coming on”. He is told to do hands again.'], ['tidebound-light', 'The Tidebound have the Lighthouse. They dust it. They don’t light it.'],
    ['keeper-home', 'A Mr Vane is seen buying onions. The soup is not described.'], ['bramble-forgets', 'Two keys hang on one hook on the Sky Stair. She asks him whose the other is.'],
    ['harrow-port', 'Capt. Harrow has not left port in thirty years. The harbour has asked.'], ['cass-coat', 'A red coat has hung in the Trophy Hall since spring. Nobody has claimed it.'],
    ['moored', 'The Unmoored have moored. They would like it known that it’s temporary.'], ['pip-alone', 'P. of the Sky Stair lays two places for breakfast. It’s a small matter.'],
    ['gallow-other', 'Sgt. Gallow, of the other side, sends his compliments. And a shell.'], ['taller', 'The doors on Lantern Lane are lower than they were. The Council blames the Diver.'],
  ]),
  ...B(1, [
    ['cass-harrow', 'Capt. and Mrs Harrow (née Thorne) are not speaking. They are not speaking loudly.'], ['pip-unmet', 'A young man sits by the Sky Stair every day. He is waiting to be introduced.'],
    ['gallow-letters', 'Forces’ mail: Sgt. Gallow writes daily to a Miss H. The censor has wept.'], ['wren-cass', 'Miss Vane and Miss Thorne were seen laughing. An inquiry is open.'],
    ['dancing', 'No weddings this week. Dancing, Monday to Sunday.'], ['gardener-friend', 'The Gardener has a visitor. It has been sitting down since 1604.'],
    ['choir', 'The Lamplighters and the Tidebound have formed a choir. Both sides claim the altos.'], ['mortimer-hat', 'Mr Mortimer and the hat: “We are very happy.”'],
    ['two-wait', 'Two people are waiting for the same Diver, at the same hour. Neither has been told.'], ['fennimore-fish', 'F. of the Nests has lunch with a fish. They split the bill.'],
    ['harrow-teaches', 'Lessons in seamanship. Pupil: one crab. Instructor: tired.'], ['painter-falls', 'The Painter has fallen for a finished picture. It doesn’t change, he says. That’s all.'],
  ]),
  ...B(2, [
    ['fennimore-knows', 'A penguin asks you to stop. He won’t say what. He says you know.'], ['painter-truth', 'The Painter is telling the truth this week. Appointments are cancelled.'],
    ['wren-pretends', 'Miss Vane says that she has never met the Diver. She has put the kettle on.'], ['d-false', 'Notes signed “D.” are to be read the other way round.'],
    ['brine-lost', 'Mother Brine was asked a question on Tuesday. She didn’t know. She has shut the shop.'], ['aster-hides', 'There’s a light in the Observatory. There is nobody in the Observatory.'],
    ['echo-speaks', 'An Echo was heard to say a word. Three people heard three words.'], ['archive-early', 'The Archive has an entry in your hand. It is dated the week after next.'],
    ['ledger-hand', 'The ledger is in another hand. Miss Vane says it’s hers. It isn’t.'], ['maps', 'Maps of tomorrow, tuppence. No refunds, yesterday or otherwise.'],
    ['plaque-letter', 'The founders’ plaque is wrong by one letter. It was right last week.'], ['kind-lies', 'Everyone is lying to you. It’s for your birthday.'],
  ]),
];
export const BEND = Object.fromEntries(BENDS.map((b) => [b.id, b]));

/** The anomalies that can happen now (each at most once in a save): small wrong things, never explained. `at`: who shows it. */
export const ANOMALIES: Record<string, { at: 'hall' | 'stair' | 'login' | 'deep'; what: string }> = {
  typo: { at: 'login', what: 'the login makes a typing mistake, and corrects it' },
  thirteen: { at: 'hall', what: 'the bell rings thirteen' },
  snowroom: { at: 'hall', what: 'snow in one room' },
  laugh: { at: 'hall', what: 'Wren laughs; nobody says why' },
  thirdmug: { at: 'hall', what: 'there are three mugs' },
  extralamp: { at: 'stair', what: 'a lamp lit that isn’t one of the fourteen, gone when you look again' },
  second: { at: 'stair', what: 'a second Diver, one turn above you' },
  chair: { at: 'deep', what: 'a stage with no enemies, and one chair' },
};
