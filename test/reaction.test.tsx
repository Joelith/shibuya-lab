import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { Reaction } from '../src/flip/Reaction'

test('only S gets the cheering crowd, camera flashes and confetti', () => {
  const crowd = renderToStaticMarkup(<Reaction rank="S"/>)
  expect(crowd).toContain('すごいっ！')
  expect(crowd).toContain('わああ〜！')
  expect(crowd).toContain('celebrate')
  expect(crowd.match(/snapLight/g)).toHaveLength(2)
  expect(crowd).not.toContain('tearDrop')
  for (const rank of ['C', 'B', 'A']) {
    expect(renderToStaticMarkup(<Reaction rank={rank}/>)).toBe('')
  }
})

test('a crash gets tears without celebration effects', () => {
  const result = renderToStaticMarkup(<Reaction rank={null}/>)
  expect(result).toContain('うえ〜ん！')
  expect(result).toContain('tearDrop')
  expect(result).not.toContain('snapLight')
  expect(result).not.toContain('celebrate')
})
