// The people of Vey you get to know by sight: five regulars, what they say when you've been somewhere, and the bits of other
// people's evenings you hear in passing. A line is heard once, ever. After that they nod.
export type RegId = 'bess' | 'nib' | 'tuppence' | 'oat' | 'fathom';
export const REGULARS: Record<RegId, { name: string; label: string }> = {
  bess: { name: 'Bess Tallow', label: 'Bess Tallow, who keeps the inn' }, nib: { name: 'Nib', label: 'Nib, the lamp boy' }, tuppence: { name: 'Tuppence', label: 'Tuppence, who sells the paper' }, oat: { name: 'Mrs. Oat', label: 'Mrs. Oat, bread' }, fathom: { name: 'Miss Fathom', label: 'Miss Fathom, the harbour master' },
};
/** when you've just come home from somewhere: two or three people have noticed */
export const BACK: Record<string, Partial<Record<RegId, string>>> = {
  deep: { bess: 'You’re dripping. No, don’t move. It’s doing the floor good.', fathom: 'Back from below. I’ve put you down as late.', nib: 'There’s a fish on you. On your shoulder. It’s gone now. It’s all right.' },
  skyward: { tuppence: 'You’ve paper in your collar. Hold still. There. That was Tuesday’s.', oat: 'You’ve got wind in you, love. Bread helps.', nib: 'What’s it look like from up there? Is it round? I said it was round.' },
  irontide: { bess: 'I’ve poured one. It’s there. You don’t have to say anything.', oat: 'Sit down, love. They can shout without you for five minutes.', fathom: 'You’ve tracked mud over my arrivals. I’ve ruled a line round it.' },
  grotto: { nib: 'You smell of moss. It’s nice. It’s sort of green.', tuppence: 'You’re walking slower. Is that good? It looks good.', bess: 'You look like you’ve slept. I didn’t know you did.' },
  armada: { fathom: 'I saw your light go past the wall. I wrote it down very neatly.', bess: 'You’re standing like somebody’s about to salute you. Nobody is.', nib: 'I waved my lamp at you. Did you see? It was the one that was waving.' },
  smallworld: { tuppence: 'You’re looking at me like I’m big.', nib: 'Did you step on anyone?', oat: 'I’ve done you a small loaf. I thought, today, a small loaf.' },
  rush: { tuppence: 'There’s sugar on your helmet. How’s there sugar on your helmet?', bess: 'You’re grinning. I can tell. The fish is facing the other way.', nib: 'Did it go round? All the way round?' },
  undertow: { bess: 'You came up through the drain. I won’t ask. I’ll mop.', fathom: 'A drain isn’t an arrival. I’ve had to start a new column.', oat: 'Shoes, love. Shoes.' },
};
/** the lamp boy counts them */
export const LAMP = ['', 'You did one! I counted it twice.', 'Two. I can see my own feet now.', 'Three. My nan says she’s seen three before. She hasn’t.', 'Four! I had to buy a longer pole.', 'Five. There’s a cat I’ve never seen before. It was always there.', 'Six. I’ve stopped bumping into the bench.', 'Seven. That’s half. I’ve started telling people I know you.', 'Eight. My arms hurt. It’s brilliant.', 'Nine. You can read by the harbour now. People keep doing it at me.', 'Ten. I don’t know what I’m going to do with my evenings.', 'Eleven. Miss Fathom smiled. She says she didn’t.', 'Twelve. It’s so bright. I keep whispering.', 'Thirteen. I’m not doing the pole for the next one. I asked. They said there isn’t a pole for it.'];
export const LINES: Record<RegId, string[]> = {
  bess: ['That’s the good chair. The dog’s the other good chair.', 'Half the bar’s a boat. The other half’s still out there.', 'If the piano plays itself, leave it. It’s practising.', 'There’s a room upstairs with your name on. I didn’t write it.', 'We don’t water the beer. It’s Vey. It waters itself.', 'Kitchen’s shut. Kitchen’s always been shut. I think it might be a cupboard.'],
  nib: ['I do the lamps. You do the *lamps*. It’s different.', 'That one hums. I hum back so it doesn’t feel daft.', 'I’m not scared of the dark. I’m its boss.', 'There’s one post they told me not to bother with. So I say good evening to it.', 'If I run I can do the whole square in one breath. Nearly. I fell in the fountain.', 'The man in the queue gave me a sweet. It was from before I was born.'],
  tuppence: ['Evening Tide! All of yesterday, tomorrow!', 'Mayor Refuses To Comment! Mayor Is Statue!', 'Rain! Read all about it! Or just stand there!', 'It’s a penny. I know what I’m called. It’s a penny.', 'Bureau Denies Queue! Queue Forms To Read About It!', 'I write the crossword as well. Nobody’s noticed that it’s just my diary.'],
  oat: ['Mind the tray, love. It’s hotter than it’s letting on.', 'That one’s a cob, that one’s a plait, and that one’s a mistake. They’re all a penny.', 'I bake for forty. There’s never been forty. It always goes.', 'The heron gets the crusts. Don’t tell the heron it’s crusts.', 'You can’t eat it through that hat, can you. Give it to the fish.', 'It’s sourdough. It’s older than the Bureau. It’s got better manners.'],
  fathom: ['Name. Vessel. Reason for lateness.', 'Boats in: four. Boats out: four. It’s the same four.', 'I’ve a form for that. I’ve a form for not having a form for that.', 'High water’s at ten. It’s always ten. I’ve written to it.', 'You’re in the book. You’re in it quite a lot.', 'There’s a buoy out there I didn’t put there. It’s very well behaved.'],
};
/** when there's nothing left to say */
export const NODS: Record<RegId, string[]> = { bess: ['Evening, love.', 'Usual place.'], nib: ['Hello!', 'Can’t stop. Lamps.'], tuppence: ['Diver.', 'You’ve read it.'], oat: ['Hello, my duck.', 'Eat something.'], fathom: ['Noted.', 'Mm.'] };
/** other people's evenings: where, and what you catch of it */
export const HEARD: { at: [number, number]; lines: string[] }[] = [
  { at: [5.6, 20.2], lines: ['“…so I said, if it’s a chestnut, why’s it looking at me?”', '“Two bags. One’s for him. He’s not here. One’s for me, then.”'] },
  { at: [8.4, 15.6], lines: ['“My grandmother planted that tree.” “Your grandmother hit it with a cart.” “That’s how it started, yes.”', '“You sat on my side.” “It’s round.” “You know what you did.”'] },
  { at: [8.6, 4.6], lines: ['“It says rain.” “Does it say when?” “It says ‘still’.”'] }, { at: [2.4, -8.8], lines: ['“He was offside.” “There’s only one of him.” “Then he was offside *alone*.”'] },
  { at: [-6.4, 21.8], lines: ['“I threw in a coin for luck and it threw one back.” “Was it more?” “It was the same coin.”'] }, { at: [-12, 13], lines: ['“That cat’s had that pump since I was a boy.” “It’s stone.” “It’s patient.”'] },
  { at: [-13, 18.2], lines: ['“Is she in tonight?” “She’s always in.” “No, but is she *in*.”', '“The dog’s got my seat.” “The dog’s got a contract.”'] }, { at: [27, 1.2], lines: ['“It’s a very good umbrella. It’s only been rained on the once.” “When?” “Since.”'] },
  { at: [40.4, 1.1], lines: ['“How fresh is it?” “It called me something this morning.”', '“These are last year’s hats.” “They’re *next* year’s. They came round early.”'] }, { at: [43.6, 9.4], lines: ['“I had a stall here once.” “What did you sell?” “The stall.”'] },
  { at: [30, -15], lines: ['“I’ve only come to return a form.” “Which?” “The one for returning it.”'] }, { at: [26, -23], lines: ['“What number are you?” “Eleven.” “What are they on?” “They’re on about something.”'] },
  { at: [43, -10], lines: ['“She plays the same four notes.” “Five.” “What’s the fifth?” “She hasn’t got to it.”'] }, { at: [-24.6, 3], lines: ['“Which one’s yours?” “The one with the light on.” “They’ve all got lights on.” “Then I’m in.”'] },
  { at: [-25.4, -8.2], lines: ['“I dropped a bucket down it in spring.” “Hear it land?” “Not yet.”'] }, { at: [-30, 31], lines: ['“That’s a big net.” “It’s a small net, very close.”'] },
  { at: [-28.4, -18], lines: ['“You can borrow it for fourteen days.” “And then?” “Then it borrows you.” “…Is there a shorter one?”'] },
];
const D2 = 'You drink it through a small hatch in the helmet. The fish enjoys it.';
export const DRINKS: Record<string, { name: string; line: string }> = {
  ale: { name: 'a half of the brown', line: `It’s the colour of a harbour. ${D2}` }, milk: { name: 'hot milk', line: `Nobody at the bar says anything about it, quite loudly. ${D2}` }, dregs: { name: 'whatever’s open', line: `It’s been open for some time. It’s got opinions. ${D2}` },
};
/** the hymn, more or less: played on the piano, somebody notices */
export const HYMN = '12353215';
export const heardKey = (t: string) => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h.toString(36).slice(-5); };
