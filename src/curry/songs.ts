// Each song has five four-bar phrases. Digits are lanes, dashes are rests.
// Columns are eighth notes. Swing delays the second eighth of each pair.
export const songIds = ['swing', 'fever', 'taiko'] as const
export type Song = typeof songIds[number]

type Track = {
  title: string
  style: string
  bpm: number
  offbeat: number
  bars: string[]
  lyrics: [string, string][]
}

export const songs: Record<Song, Track> = {
  swing: {
    title: 'Lantern Swing', style: 'Jazz · Vibraphone & walking bass', bpm: 100, offbeat: .6,
    bars: [
      '1---0-2-', '1-0---1-', '2---1-0-', '1-2---0-',
      '1-0-2-0-', '1--20---', '2-1-0-1-', '2--01---',
      '0--12-1-', '2--10-1-', '0-2-1-0-', '1--02-1-',
      '2-10--2-', '1-02--1-', '0--21-0-', '2-1-0---',
      '0-12--1-', '2-10--1-', '0--12-0-', '1-2-1---',
    ],
    lyrics: [
      ['夜の屋台で', 'Yo ru no ya ta i de !'],
      ['灯りゆらゆら', 'A ka ri yu ra yu ra !'],
      ['甘い香りが', 'A ma i ka o ri ga !'],
      ['スプーンが踊る', 'Su pū n ga o do ru !'],
      ['最後のひと口', 'Sai go no hi to ku chi !'],
    ],
  },
  fever: {
    title: 'Curry Fever', style: 'Pop · Synth bells & disco drums', bpm: 120, offbeat: .5,
    bars: [
      '0-1-2---', '2-1-0---', '0-1-0-2-', '1---2-1-',
      '0-0-1-2-', '2-1-2---', '1-0-1-2-', '2---1-0-',
      '0-12--1-', '2-10--1-', '0-1-2-1-', '2-10-12-',
      // Default bowls take 50 hits. Start the faster pairs before that finish.
      '0-1-20--', '21-0-12-', '01-2-10-', '1-0-2-1-',
      '0-12-01-', '2-10-21-', '0-1-20-1', '2-01-2--',
    ],
    lyrics: [
      ['カレーライス、大好き！', 'Ka rē rai su dai su ki !'],
      ['もぐもぐ、おいしい！', 'Mo gu mo gu oi shi i !'],
      ['まだまだ、いける！', 'Ma da ma da i ke ru !'],
      ['おかわり、ください！', 'O ka wa ri ku da sai !'],
      ['ラストだ、がんばれ！', 'Ra su to da gan ba re !'],
    ],
  },
  taiko: {
    title: 'Taiko Rush', style: 'Festival · Taiko drums & flute', bpm: 145, offbeat: .5,
    bars: [
      '2-0-1-0-', '2---10--', '0-2-1-2-', '0---12--',
      '1-02--1-', '1-20--1-', '2-0-2-1-', '0-1-21--',
      '01-2-10-', '21-0-12-', '0-21-0-1', '2-01-2--',
      '1-02-10-', '1-20-12-', '01-21-0-', '2-1-0-1-',
      '20-1-02-', '02-1-20-', '1-20-12-', '0-1-21--',
    ],
    lyrics: [
      ['太鼓を鳴らせ！', 'Ta i ko o na ra se !'],
      ['祭りのカレーだ！', 'Ma tsu ri no ka rē da !'],
      ['辛さに負けるな！', 'Ka ra sa ni ma ke ru na'],
      ['一気に食べるぞ！', 'Ik ki ni ta be ru zo !'],
      ['勝利は誰の手に？', 'Shō ri wa da re no te ni'],
    ],
  },
}
