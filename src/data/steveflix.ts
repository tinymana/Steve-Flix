/** The prize. It is always, always described in full. */
export const PHRASE = 'Steve Flix, a 24/7 film finger flicking good time';
export const LORE = [
  'There is a trophy. There is a medal. There is a check so large it needs its own seat on the plane.',
  'None of that is why they do it.',
  `Whoever takes the legendary world record, and keeps it, is granted lifetime access to ${PHRASE}.`,
  'Lifetime, in this case, means until somebody flicks further.',
  'No finger has ever cancelled. Many have been cancelled.',
];
export interface Film { title: string; year: number; genre: string; rating: string; mins: number; line: string; hue: number; needs?: 'wr' | 'replay' }
export const FILMS: Film[] = [
  { title: 'The Flickfather', year: 1972, genre: 'Crime', rating: 'PG-Finger', mins: 175, line: 'He made them an offer they could not pick.', hue: 20 },
  { title: 'Nail Hard', year: 1988, genre: 'Action', rating: 'R (Ring)', mins: 132, line: 'One finger. Forty floors. No gloves.', hue: 210 },
  { title: 'Snot Wars: A New Cope', year: 1977, genre: 'Space', rating: 'PG', mins: 121, line: 'In a sinus far, far away.', hue: 48 },
  { title: 'Jurassic Pick', year: 1993, genre: 'Adventure', rating: 'PG-Finger', mins: 127, line: 'They were so busy asking if they could dig.', hue: 95 },
  { title: 'Flickanic', year: 1997, genre: 'Romance', rating: 'PG-Finger', mins: 194, line: 'There was room on the tissue.', hue: 200 },
  { title: 'The Silence of the Hands', year: 1991, genre: 'Thriller', rating: 'R (Ring)', mins: 118, line: 'It puts the lotion on the cuticle.', hue: 340 },
  { title: 'Forrest Thumb', year: 1994, genre: 'Drama', rating: 'PG', mins: 142, line: 'Life is like a box of tissues.', hue: 160 },
  { title: 'Rocky Knuckle', year: 1976, genre: 'Sport', rating: 'PG', mins: 120, line: 'He went the distance. It was 41 meters.', hue: 12 },
  { title: 'Boogie Nostrils', year: 1997, genre: 'Drama', rating: 'Ask a grown-up', mins: 155, line: 'Everyone is blessed with one special thing.', hue: 300 },
  { title: 'Indiana Bones and the Temple of Phlegm', year: 1984, genre: 'Adventure', rating: 'PG', mins: 118, line: 'That belongs in a hanky.', hue: 36 },
  { title: 'Schnozzfellas', year: 1990, genre: 'Crime', rating: 'R (Ring)', mins: 146, line: 'As far back as he could remember, he always wanted to be a finger.', hue: 0 },
  { title: 'The Good, the Bad and the Bubbly', year: 1966, genre: 'Western', rating: 'PG', mins: 161, line: 'Two fingers. One nose. High noon.', hue: 30 },
];
export const ORIGINALS: Film[] = [
  { title: 'STEVE: The Record', year: 2026, genre: 'Documentary', rating: 'Everybody', mins: 0, line: 'Starring you. Directed by gravity.', hue: 85, needs: 'wr' },
  { title: 'Keeping Up With the Knuckles', year: 2026, genre: 'Reality', rating: 'PG', mins: 22, line: 'Twelve seasons. Nobody has learned anything.', hue: 320 },
  { title: 'Bob Mucus: One Man, One Nose', year: 2025, genre: 'Comedy special', rating: 'PG', mins: 61, line: 'Recorded live in a room that emptied.', hue: 180 },
  { title: 'Ivan Watches Paint', year: 2024, genre: 'Slow TV', rating: 'Everybody', mins: 480, line: 'He does not blink. Neither will you.', hue: 220 },
];
export const REVOKED = 'Your access to Steve Flix, a 24/7 film finger flicking good time, has been revoked. Somebody flicked further. They are watching your profile right now.';
/** Losing a career record. The password itself is global, so this never mentions it. */
export const DETHRONED = 'Somebody in this career flicked further. The Federation would like its plaque back. And the good tissues.';
/** Every title is a short film acted out live by the cast. */
export const REELS: Record<string, { venue: string; anim: string; lines: string[] }> = {
  "The Flickfather": { venue: 'rooftop', anim: 'sulk', lines: ["You come to me, on this, the day of my tissue's wedding.", "And you ask me to flick for free.", "Leave the nail. Take the cannoli."] },
  "Nail Hard": { venue: 'rooftop', anim: 'stare', lines: ["Forty floors. No shoes. Well. Shoes.", "Yippee-ki-yay, mother knuckler.", "He was on the wrong roof the whole time."] },
  "Snot Wars: A New Cope": { venue: 'arena', anim: 'pull', lines: ["Use the forefinger, Steve.", "I find your lack of phlegm disturbing.", "Luke, I am your pinky."] },
  "Jurassic Pick": { venue: 'backyard', anim: 'lookAround', lines: ["Welcome... to the garden gnome.", "Nostrils, uh, find a way.", "Objects in handkerchief are larger than they appear."] },
  "Flickanic": { venue: 'beach', anim: 'podium', lines: ["I'm the king of the hand!", "There was room on the tissue, Rose.", "There was so much room."] },
  "The Silence of the Hands": { venue: 'gym', anim: 'stare', lines: ["Hello, Clarice.", "It puts the lotion on the cuticle.", "He just wanted soft skin. That was the twist."] },
  "Forrest Thumb": { venue: 'park', anim: 'run', lines: ["Mama always said life is like a box of tissues.", "So I started flicking. And I just kept flicking.", "And that's all I have to say about snot."] },
  "Rocky Knuckle": { venue: 'gym', anim: 'warmup', lines: ["Yo, Adrian!", "He trained in a meat locker. It was a lunchbox.", "He went the distance. It was 41 meters."] },
  "Boogie Nostrils": { venue: 'arena', anim: 'strut', lines: ["Everyone is blessed with one special thing.", "His was his face. The front of it.", "This one runs long."] },
  "Indiana Bones and the Temple of Phlegm": { venue: 'tropical', anim: 'jog', lines: ["That belongs in a hanky!", "Boogers. Why did it have to be boogers.", "He went back for the hat."] },
  "Schnozzfellas": { venue: 'fair', anim: 'shrug', lines: ["As far back as I can remember, I always wanted to be a finger.", "Funny how? Funny like I'm a thumb?", "He was picked. Everybody got picked."] },
  "The Good, the Bad and the Bubbly": { venue: 'beach', anim: 'stare', lines: ["Two kinds of fingers in this world, my friend.", "Those who pick...", "...and those who say they don't."] },
  "Keeping Up With the Knuckles": { venue: 'college', anim: 'shrug', lines: ["I'm literally shaking.", "Pinky, that was MY tissue.", "Next time, on Knuckles."] },
  "Bob Mucus: One Man, One Nose": { venue: 'gym', anim: 'celebrate', lines: ["So I said to Carol...", "...no, wait, she's here. Hello, Carol.", "Carol has left."] },
  "Ivan Watches Paint": { venue: 'snow', anim: 'stare', lines: ["...", "......", "It is dry now. It was good."] },
  "STEVE: The Record": { venue: 'olympic', anim: 'hero', lines: ["They said a finger could not dream.", "They were technically correct. He did it anyway.", "The flick heard around the world."] },
};
