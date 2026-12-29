export const stops = [
  { name: 'Sensō-ji', city: 'Tokyo', kanji: '浅草寺', image: new URL('./tokyo.webp', import.meta.url).href },
  { name: 'Kiyomizu-dera', city: 'Kyoto', kanji: '清水寺', image: new URL('./kyoto.webp', import.meta.url).href },
  { name: 'Tōdai-ji', city: 'Nara', kanji: '東大寺', image: new URL('./nara.webp', import.meta.url).href },
]
export const temples = [
  stops[0],
  { name: 'Kōtoku-in', city: 'Kamakura', kanji: '高徳院', image: new URL('./kamakura.webp', import.meta.url).href },
  stops[1], stops[2],
  { name: 'Byōdō-in', city: 'Uji', kanji: '平等院', image: new URL('./uji.webp', import.meta.url).href },
]
