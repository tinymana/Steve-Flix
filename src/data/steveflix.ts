/** The prize. It is always, always described in full. */
export const PHRASE = 'Steve Flix, a 24/7 film finger flicking good time';
export const LORE = [
  'There is a trophy. There is a medal. There is a cheque so large it needs its own seat on the plane.',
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
  { title: 'Rocky Knuckle', year: 1976, genre: 'Sport', rating: 'PG', mins: 120, line: 'He went the distance. It was 41 metres.', hue: 12 },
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
