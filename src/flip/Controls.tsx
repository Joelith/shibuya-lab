import { useRef, type ReactElement } from 'react'
import { ArrowDown, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUp, Bird, Clock3, Gauge, Hourglass, RotateCcw, SlidersHorizontal, X } from 'lucide-react'
import { Parameter } from '../Parameter'
import { arrows, defaults, type Difficulty, type Direction } from './attempt'

const fields = [
  ['barTime', 'Bar time', Clock3, .5, 2, .1, '×', 'Higher values give you longer to hit the green zone on each pass.'],
  ['between', 'Time between bars', Hourglass, .5, 2, .1, '×', 'Increase the time from a successful press to the next timing bar.'],
  ['gravity', 'Gravity', ArrowDownToLine, .5, 2, .1, 'g', 'Lower gravity keeps Sebastian airborne longer. Higher gravity speeds up the flip and falls.'],
  ['speed', 'Game speed', Gauge, .5, 1.5, .1, '×', 'Speed up or slow down everything, including the bars and distractions.'],
  ['distractions', 'Distractions', Bird, 0, 3, 1, '', 'How many moves have a distraction. The timer keeps going while the view is blocked. Zero turns them off.'],
] as const

/** Edit the next attempt without intercepting the game's movement keys in the dialog. */
export function DifficultyControls({ settings, change }: {
  settings: Difficulty; change: (next: Difficulty) => void
}): ReactElement {
  const modal = useRef<HTMLDialogElement>(null)
  return <>
    <button className="flipIcon flipSettings" aria-label="Difficulty" title="Difficulty" aria-haspopup="dialog"
      onClick={() => modal.current?.showModal()}><SlidersHorizontal/><span>Difficulty</span></button>
    <dialog ref={modal} className="flipDialog" aria-labelledby="difficultyTitle">
      <div className="row">
        <h2 id="difficultyTitle"><SlidersHorizontal/>Difficulty</h2>
        <button aria-label="Close difficulty" onClick={() => modal.current?.close()}><X/></button>
      </div>
      <div className="settings">
        {fields.map(f => <Parameter key={f[0]} field={f} value={settings[f[0]]}
          change={value => change({ ...settings, [f[0]]: Number(value.toFixed(1)) })}/>)}
        <label className="flipToggle">Random target positions
          <input type="checkbox" checked={settings.randomTargets}
            onChange={e => change({ ...settings, randomTargets: e.target.checked })}/>
        </label>
        <label className="flipToggle">Fake bar &amp; selfie tourist
          <input type="checkbox" checked={settings.fakeOuts}
            onChange={e => change({ ...settings, fakeOuts: e.target.checked })}/>
        </label>
        <div className="row">
          <button className="flipAlt" onClick={() => change(defaults)}><RotateCcw/>Reset</button>
          <button className="flipGo" onClick={() => modal.current?.close()}>Done</button>
        </div>
      </div>
    </dialog>
  </>
}

const icons = { ArrowLeft, ArrowUp, ArrowDown, ArrowRight }

/** Preview the tuck direction before the meter starts moving. */
export function ArrowCue({ direction, preview }: { direction: Direction; preview: boolean }): ReactElement {
  const Icon = icons[direction]
  return <span className="arrowCue" role="status">
    <Icon strokeWidth={3}/>{preview ? 'Next' : 'Tuck'} · {direction.slice(5)}
  </span>
}

/** Pointer and touch players make the same four-way choice as keyboard players. */
export function ArrowPad({ direction, preview, press }: {
  direction: Direction; preview: boolean; press: (key: Direction) => void
}): ReactElement {
  return <div className="arrowPad" role="group" aria-label="Tuck direction">
    {arrows.map(key => {
      const Icon = icons[key]
      return <button key={key} disabled={preview} aria-label={key.slice(5) + ' arrow'}
        className={direction === key ? 'requested' : ''}
        onPointerDown={e => { if (e.isPrimary && e.button === 0) press(key) }}
        onClick={e => { if (e.detail === 0) press(key) }}>
        <Icon strokeWidth={3}/>
      </button>
    })}
  </div>
}
