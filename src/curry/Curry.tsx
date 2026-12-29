import { PartyFinish, useParty } from '../party/context'
import { useEffect, useReducer, useRef, useState } from 'react'
import {
  Check, ChevronDown, Crosshair, Gauge, Hourglass, LayoutGrid, MicVocal, Music2, Pause, Play, RotateCcw, SlidersHorizontal,
  Soup, Square, Volume2, VolumeX, X,
} from 'lucide-react'
import { Parameter, clock } from '../Parameter'
import { Rival } from './Rival'
import { bindings, countIn, defaults, keys, kilo, lanes, Race, sides, songBeats, type Lane, type Settings, type Side } from './race'
import { songIds, songs, type Song } from './songs'
import { CurrySound } from './sound'
import './curry.css'

const fields = [
  ['bpm', 'Starting tempo', Music2, 80, 160, 5, 'BPM', 'Sets the count-in and opening speed for both players.'],
  ['boost', 'Tempo increase', Gauge, 0, 90, 5, 'BPM', 'Extra BPM for the last quarter of the race. The leading bowl or song progress sets the pace. Set to zero for a steady beat.'],
  ['window', 'Timing window', Crosshair, 70, 180, 5, 'ms', 'How early or late each tap can land. Aim for the centre for a Perfect.'],
  ['penalty', 'Tummy ache', Hourglass, .5, 3, .5, 'beats', 'How long a miss stops you eating. The other player can keep going.'],
  ['bite', 'Spoon size', Soup, 15, 40, 5, 'g', 'Grams eaten per hit. If the song ends first, the emptier bowl wins.'],
] as const

function SongPicker({ settings, sound, select, muted }: {
  settings: Settings; sound: CurrySound; select: (s: Settings) => void; muted: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [preview, setPreview] = useState<Song | null>(null)
  function stop() {
    sound.stop()
    setPreview(null)
  }
  function listen(song: Song, bpm: number) {
    if (preview === song) return stop()
    setPreview(song)
    sound.preview(song,bpm,stop)
  }
  function close() {
    stop()
    dialog.current?.close()
  }
  function choose(song: Song) {
    close()
    if (song !== settings.song) select({ ...settings, song, bpm: songs[song].bpm })
  }
  return <>
    <button className="kgSong kgPick" aria-haspopup="dialog" title="Choose song"
      aria-label={'Choose song, ' + songs[settings.song].title}
      onClick={() => dialog.current?.showModal()}>
      <Music2/><b>{songs[settings.song].title}</b><i/>
      <span>{settings.bpm}{settings.boost > 0 && ' → ' + (settings.bpm + settings.boost)} BPM</span>
      <ChevronDown/>
    </button>
    <dialog className="kgDialog kgSongs" ref={dialog} aria-labelledby="kgSongTitle" onCancel={stop}>
      <div className="row"><h2 id="kgSongTitle"><Music2/>Choose song</h2>
        <button aria-label="Close song picker" onClick={close}><X/></button>
      </div>
      {songIds.map(id => {
        const song = songs[id]
        const active = id === settings.song
        const bpm = active ? settings.bpm : song.bpm
        const listening = id === preview
        return <div className="kgChoice" key={id}>
          <button className="kgPreview" disabled={muted} aria-label={(listening ? 'Stop preview of ' : 'Preview ') + song.title}
            onClick={() => listen(id,bpm)}>
            {listening ? <Square fill="currentColor"/> : <Play fill="currentColor"/>}
          </button>
          <button className="kgChoose" aria-pressed={active} onClick={() => choose(id)}>
            <strong>{song.title}{active && <Check size={16}/>}</strong>
            <small>{song.style}</small>
            <span>{bpm}{settings.boost > 0 && ' → ' + (bpm + settings.boost)} BPM</span>
          </button>
        </div>
      })}
      {muted && <p>Unmute the game to preview songs.</p>}
    </dialog>
  </>
}

function SettingsButton({ settings, apply }: { settings: Settings; apply: (s: Settings) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState(settings)
  return <>
    <button aria-label="Race settings" title="Race settings" onClick={() => {
      setDraft(settings)
      dialog.current?.showModal()
    }}><SlidersHorizontal/><span>Settings</span></button>
    <dialog className="kgDialog" ref={dialog} aria-labelledby="kgSettings">
      <div className="row"><h2 id="kgSettings"><SlidersHorizontal/>Race settings</h2>
        <button aria-label="Cancel" onClick={() => dialog.current?.close()}><X/></button></div>
      <div className="settings">
        {fields.map(field => <Parameter key={field[0]} field={field} value={draft[field[0]]}
          change={v => setDraft({ ...draft, [field[0]]: v })}/>)}
        <div className="kgActions">
          <button onClick={() => setDraft({ ...defaults, song: settings.song, bpm: songs[settings.song].bpm })}><RotateCcw/>Reset</button>
          <button className="kgPrimary" onClick={() => { dialog.current?.close(); apply(draft) }}>Done<Check/></button>
        </div>
      </div>
    </dialog>
  </>
}

type Phase = 'ready' | 'playing' | 'paused' | 'finished'
type Press = (side: Side, lane: Lane) => void
const travel = 3.5
const hitLine = 88
const position = (beats: number) => hitLine * (1 - beats / travel) + '%'

function Track({ race, side, phase, press }: { race: Race; side: Side; phase: Phase; press: Press }) {
  const p = race.players[side]
  const ready = phase === 'ready'
  const beat = ready ? -.55 : race.beat
  const ache = p.result === 'Miss' && beat < p.recoverBeat
  const first = Math.ceil(beat - .4)
  return <div className={'kgTrack' + (ache ? ' ache' : '')}>
    <div className="kgCombo">{ready ? 'Player ' + (side + 1) : <>{p.combo} <span>combo</span></>}</div>
    <div className="kgRoad">
      {Array.from({length:5}, (_,i) =>
        <i className={'kgLine' + ((first+i) % 4 ? '' : ' bar')} key={first+i} style={{top:position(first+i-beat)}}/>)}
      <div className="kgStrike" style={{top:hitLine+'%'}}/>
      {lanes.map(lane => <div key={lane} className={'kgStrip key'+lane}>
        <button className={'kgPad' + (p.lastLane === lane && race.time - p.lastTime < .13 ? ' pressed' : '')}
          disabled={phase !== 'playing' || ache} style={{top:hitLine+'%'}}
          aria-label={'Player ' + (side+1) + ' ' + keys[side][lane]}
          onPointerDown={e => { if (!e.button) press(side,lane) }}
          onClick={e => { if (!e.detail) press(side,lane) }}>{keys[side][lane]}</button>
        {race.notes.slice(p.next,p.next+9).map(n => n.lane !== lane || n.beat > race.end || n.beat-beat > travel+.3 ? null :
          <div aria-hidden="true" key={n.beat} className="kgNote" style={{ top:position(n.beat-beat) }}>
            {keys[side][lane]}
          </div>)}
      </div>)}
    </div>
  </div>
}

function Diner({ race, side, phase, press }: { race: Race; side: Side; phase: Phase; press: Press }) {
  const p = race.players[side]
  const party = useParty()
  const done = phase === 'finished'
  const outcome = !done ? undefined : race.winner === side || race.winner === 'draw' ? 'won' : 'lost'
  const ache = !done && p.result === 'Miss' && race.beat < p.recoverBeat
  return <section className={'kgLane kgSide' + side + ' ' + (outcome ?? '')} aria-label={'Player '+(side+1)}>
    <div className="kgBanner">
      <b>{party?.names[side] ?? 'Player '+(side+1)}</b>
      <strong>{p.left.toLocaleString('en-US')} g left</strong>
      <div><i style={{width:100*(1-p.left/kilo)+'%'}}/></div>
    </div>
    <Rival player={p} time={race.time} side={side} outcome={outcome} cramp={ache} beat={race.beat}/>
    {ache && <div className="kgOuch">Miss! <span lang="ja">イテテ!</span></div>}
    {!done && p.result && p.result !== 'Miss' && race.time - p.lastTime < .35 &&
      <div key={p.lastTime} className={'kgCall ' + p.result}>{p.result}!</div>}
    {done ? <div className="kgStats">{p.perfect} Perfect · Best combo {p.best}</div> :
      <Track race={race} side={side} phase={phase} press={press}/>}
    {outcome === 'won' && <div className="kgConfetti" aria-hidden="true">{Array.from({length:42},(_,i) =>
      <i key={i} style={{left:(i*37%100)+'%', animationDelay: -(i*.47%2.5)+'s', animationDuration:(2.1+i%5*.24)+'s'}}/>)}</div>}
  </section>
}

// Each syllable lights up on a quarter note.
function Karaoke({ beat, song }: { beat: number; song: Song }) {
  const lyrics = songs[song].lyrics
  if (beat < 0) return <div className="kgCount" key={Math.ceil(-beat)}>Get ready! <b>{Math.ceil(-beat)}</b></div>
  const [jp, words] = lyrics[Math.min(4, Math.floor(beat/16))]
  return <div className="kgLyrics">
    <span lang="ja">{jp}</span>
    <div>{words.split(' ').map((word,i) =>
      <b className={i <= beat%8 ? 'sung' : ''} key={i}>{word}</b>)}</div>
  </div>
}

export function Curry({ leave }: { leave: () => void }) {
  const party = useParty()
  const [race, setRace] = useState(() => new Race())
  const [phase, setPhase] = useState<Phase>('ready')
  const [sound] = useState(() => new CurrySound())
  const [muted, setMuted] = useState(false)
  const [, redraw] = useReducer(n => n + 1, 0)
  const ready = phase === 'ready', playing = phase === 'playing', done = phase === 'finished'
  const paused = phase === 'paused'

  function setup(settings: Settings) {
    sound.stop()
    setRace(new Race(settings))
    setPhase('ready')
  }
  function toggleSound() {
    sound.mute(!muted)
    setMuted(!muted)
  }
  function toggle() {
    if (done && party) return
    if (playing) {
      sound.stop()
      setPhase('paused')
    } else {
      const next = done ? new Race(race.settings) : race
      setRace(next)
      sound.start(next, muted)
      setPhase('playing')
    }
  }

  function update(input?: [Side,Lane]) {
    const before = race.players.map(p => p.lastTime)
    sound.tick(race)
    if (input) race.press(...input)
    for (const side of sides) {
      const p = race.players[side]
      if (p.lastTime !== before[side]) sound.effect(side,p.result === 'Miss')
    }
    if (race.winner !== null) {
      sound.stop()
      setPhase('finished')
    }
    redraw()
  }
  function press(side: Side, lane: Lane) {
    if (playing) update([side,lane])
  }

  useEffect(() => () => sound.close(), [sound])
  useEffect(() => {
    if (!playing) return
    let id = 0
    function tick() {
      update()
      if (race.winner === null) id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [playing, race])

  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.kgDialog[open]')) return
      if (e.code === 'Space' || (e.code === 'Escape' && (playing || paused))) {
        e.preventDefault()
        if (!e.repeat) toggle()
      } else if (bindings[e.code] && playing) {
        e.preventDefault()
        if (!e.repeat) press(...bindings[e.code])
      }
    }
    function pause() {
      if (playing && race.winner === null) {
        sound.stop()
        setPhase('paused')
      }
    }
    window.addEventListener('keydown', keyboard)
    window.addEventListener('blur', pause)
    document.addEventListener('visibilitychange', pause)
    return () => {
      window.removeEventListener('keydown', keyboard)
      window.removeEventListener('blur', pause)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [phase, race, muted, sound])

  return <main className={'kgGame ' + phase}>
    <div className="kgTop">
      <button title="All simulations" aria-label="All simulations" onClick={leave}><LayoutGrid/></button>
      <h1>1 kg Curry Challenge <span lang="ja">カレー対決</span></h1>
      {!party && (ready || done) ? <SongPicker settings={race.settings} sound={sound} select={setup} muted={muted}/> :
        <div className="kgSong"><Music2/>{songs[race.settings.song].title}<i/>
          <span key={race.bpm} className={race.bpm > race.settings.bpm ? 'kgFaster' : ''}>{race.bpm} BPM</span>
        </div>}
      <button className="kgAudio" title={muted ? 'Unmute' : 'Mute'} aria-label={muted ? 'Unmute' : 'Mute'} onClick={toggleSound}>
        {muted ? <VolumeX/> : <Volume2/>}
      </button>
      {ready || done ? !party && <SettingsButton settings={race.settings} apply={setup}/> :
        <button aria-label="Pause race" onClick={toggle}><Pause/></button>}
    </div>
    <div className="kgArena">
      {sides.map(side => <Diner key={side} race={race} side={side} phase={phase} press={press}/>)}
      <div className="kgVs">{done ? '★' : 'VS'}</div>
    </div>
    <div className="kgDeck">
      {ready && <>
        <div className="kgGuide"><strong>Tap on the beat</strong><small>Press when the falling keys overlap the pads.</small></div>
        <button className="kgPrimary" onClick={toggle}><Play fill="currentColor"/>Start race<kbd>Space</kbd></button>
        <div className="kgGuide"><strong>Finish your kilo first</strong><small>Miss a beat and your tummy cramps up!</small></div>
      </>}
      {done && <div className="kgActions">
        <strong role="status">{race.winner === 'draw' ? 'It’s a draw!' : (party?.names[Number(race.winner)] ?? 'Player ' + (Number(race.winner)+1)) + ' wins!'}</strong>
        {party ? <PartyFinish className="kgPrimary" scores={[kilo-race.players[0].left, kilo-race.players[1].left]}
          winner={race.winner === 'draw' ? null : race.winner}/> :
          <button className="kgPrimary" onClick={toggle}><RotateCcw/>Rematch</button>}
      </div>}
      {!ready && !done && <>
        <div className="kgMic"><MicVocal/> KARAOKE</div>
        <Karaoke beat={race.beat} song={race.settings.song}/>
        <div className="kgTime">{clock(Math.ceil(race.remaining))}
          <div>{[0,1,2,3].map(i => <i key={i} className={(Math.floor(race.beat)+countIn)%4 === i ? 'lit' : ''}/>)}</div>
        </div>
        <div className="kgProgress" style={{width: Math.max(0,race.beat)/songBeats*100+'%'}}/>
      </>}
    </div>
    {paused && <div className="kgCover"><div className="kgPause" role="dialog" aria-label="Paused">
      <h2>Race paused</h2>
      <div className="kgActions">
        <button onClick={() => setup(race.settings)}><RotateCcw/>Back to setup</button>
        <button className="kgPrimary" onClick={toggle}><Play/>Resume</button>
      </div>
    </div></div>}
  </main>
}
