import { createContext, useContext, useLayoutEffect } from 'react'
import { ArrowRight } from 'lucide-react'
import type { Pair, Side } from './tour'

export type PartyMatch = {
  names: Pair<string>
  avatars?: Pair<string>
  turn: Side
  seed: number
  finish: (scores: Pair<number>, winner?: number | null) => void
  back: () => void
}
export const PartyContext = createContext<PartyMatch | null>(null)
export const useParty = () => useContext(PartyContext)

// Commit on the game's result screen, including when someone leaves via the grid button.
export function PartyFinish({ scores, winner, className }: {
  scores: Pair<number>; winner?: number | null; className: string
}) {
  const party = useParty()!
  const [a,b] = scores
  useLayoutEffect(() => party.finish([a,b], winner), [party, a, b, winner])
  return <button className={className} onClick={party.back}>Back to train <ArrowRight/></button>
}
