import { useEffect, useRef, useState } from 'react'
import { Parameter, clock } from './Parameter'
import RAPIER from '@dimforge/rapier3d-compat'
import { LayoutGrid, Activity, ArrowDownToLine, ChevronDown, ChevronUp, ChevronsUp, CircleHelp, Clock3, Eye, EyeOff, Footprints, Focus, Gauge, Layers, Maximize, Minimize, Pause, PawPrint, PersonStanding, Play, RotateCcw, SlidersHorizontal, StepForward, Users, Volleyball, X } from 'lucide-react'
import { Lab } from './lab'
import { defaults, initialStats, type Settings } from './simulation'

const fields = [
  ['gravity', 'Gravity', ArrowDownToLine, -30, 30, .01, 'm/s²', 'Positive gravity pulls down. Negative gravity sends the crowd skyward. Try a jump at 1.62 for Moon gravity.'],
  ['friction', 'Ground friction', Layers, 0, 2, .01, '', 'Try 0.1 for ice. Blue tracks show where people slid. Use 0.8 for pavement or 2 for sticky ground. At zero they can’t push off.'],
  ['bounce', 'Bounciness', Volleyball, 0, 1, .01, '', 'Above 0.25, collisions get an extra spring kick. Above 0.7, hard hits can launch both walkers into the air.'],
  ['speed', 'Walking speed', Footprints, 0, 30, .05, 'm/s', 'Target pace. Pedestrians need time and enough grip to reach it. Each has a slightly different natural pace.'],
  ['population', 'Population', Users, 1, 1000, 1, '', 'Number of walkers. Each arrival makes room for a new person. Will twice as many people finish twice as many trips?'],
] as const

/** Original crowd sandbox with a return route to the selector. */
export function Shibuya({ leave }: { leave: () => void }): React.ReactElement {
  const canvas = useRef<HTMLDivElement>(null)
  const lab = useRef<Lab | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [settings, setSettings] = useState(defaults)
  const [stats, setStats] = useState(initialStats)
  const [paused, setPaused] = useState(false)
  const [rate, setRate] = useState(1)
  const [hidden, setHidden] = useState(false)
  const [full, setFull] = useState(Boolean(document.fullscreenElement))
  const [panel, setPanel] = useState(window.innerWidth >= 860)
  const [expanded, setExpanded] = useState(false)
  const [help, setHelp] = useState(false)

  useEffect(() => {
    let disposed = false
    RAPIER.init().then(() => {
      if (disposed || !canvas.current) return
      lab.current = new Lab(canvas.current, setStats)
      setReady(true)
    }).catch(e => setError(String(e)))
    const fullscreen = () => setFull(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', fullscreen)
    return () => {
      disposed = true
      document.removeEventListener('fullscreenchange', fullscreen)
      lab.current?.dispose()
    }
  }, [])

  function configure(next: Settings) {
    setSettings(next)
    lab.current?.configure(next)
  }
  function toggle() {
    const next = !lab.current?.paused
    lab.current?.pause(next)
    setPaused(next)
  }

  useEffect(() => { lab.current?.resize(panel && !hidden) }, [ready, panel, hidden])
  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.metaKey || event.ctrlKey || event.altKey) return
      if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) { event.preventDefault(); toggle() }
      if (event.code === 'KeyH') setHidden(v => !v)
      if (event.code === 'KeyM' && !event.repeat) lab.current?.stomp()
      if (event.code === 'KeyJ') lab.current?.jump()
      if (event.code === 'Escape') { setHelp(false); setHidden(false) }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [])

  const metrics = [
    ['Pedestrians', stats.count], ['Crossings', stats.crossed], ['Avg. speed', stats.speed.toFixed(2) + ' m/s'],
    ['Airborne', stats.airborne], ['Collisions / s', stats.collisions],
    ['Avg. crossing', stats.averageTime ? stats.averageTime.toFixed(1) + ' s' : '—'],
    ['Top speed', stats.peak.toFixed(1) + ' m/s'], ['Kinetic energy', (stats.energy / 1000).toFixed(1) + ' kJ'],
  ]
  return <main>
    <div ref={canvas} id="city" />
    {!ready ? <div className="loading surface">{error || 'Building Shibuya…'}<button className="defaults" onClick={leave}>All simulations</button></div> :
    hidden ? <button className="show surface" title="Show interface (H)" onClick={() => setHidden(false)}><Eye/></button> :
    <>
      <header className="surface">
        <button className="logo" title="All simulations" aria-label="All simulations" onClick={leave}><LayoutGrid/></button>
        <h1>Shibuya <b>Scramble</b></h1>
        <div className={'light ' + (stats.green ? 'walk' : 'wait')}><PersonStanding size={19} strokeWidth={2.6}/>{stats.green ? 'Walk' : 'Wait'} <strong>{stats.remaining}s</strong></div>
      </header>

      <nav className="surface">
        <button title="Camera controls and experiments" onClick={() => setHelp(true)}><CircleHelp/></button>
        <button title="Reset camera" onClick={() => lab.current?.home()}><Focus/></button>
        <button title="Hide interface (H)" onClick={() => setHidden(true)}><EyeOff/></button>
        {document.fullscreenEnabled && <button title="Toggle fullscreen" onClick={() => full ? document.exitFullscreen() : document.documentElement.requestFullscreen()}>{full ? <Minimize/> : <Maximize/>}</button>}
      </nav>

      <section className={'surface controls ' + (panel ? 'open' : '')}>
        <button className="heading" onClick={() => setPanel(!panel)} aria-expanded={panel}>
          <SlidersHorizontal/> Physics controls {panel ? <ChevronUp/> : <ChevronDown/>}
        </button>
        {panel && <div className="settings">
          {fields.map(f => <Parameter key={f[0]} field={f} value={settings[f[0]]}
            change={v => configure({ ...settings, [f[0]]: Number(v.toFixed(2)) })}/>)}
          <button className="defaults" onClick={() => configure(defaults)}><RotateCcw size={15}/>Reset physics</button>
        </div>}
      </section>

      <aside className={'surface stats ' + (expanded ? 'expanded' : '')}>
        <button className="heading" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
          <Activity/> Live stats <span className="fps">{stats.fps} FPS</span>{expanded ? <ChevronDown/> : <ChevronUp/>}
        </button>
        <dl>{metrics.slice(0, expanded ? metrics.length : 4).map(([label,value]) =>
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </aside>

      <footer className={'surface ' + (panel ? 'shift' : '')}>
        <button className="play" title={paused ? 'Play (Space)' : 'Pause (Space)'} onClick={toggle}>
          {paused ? <Play fill="currentColor"/> : <Pause fill="currentColor"/>}
        </button>
        <button title="Advance one physics step" onClick={() => { setPaused(true); lab.current?.step() }}><StepForward/></button>
        <button title="Reset simulation" onClick={() => lab.current?.reset(settings)}><RotateCcw/></button>
        <span className="clock"><Clock3 size={15}/>{clock(stats.time)}</span>
        <div className="rates">{[.25, 1, 2, 5].map(v => <button key={v} aria-pressed={rate === v} onClick={() => { setRate(v); if (lab.current) lab.current.rate = v }}>{v}×</button>)}</div>
        <button className="jump" title="Make the crowd jump (J)" onClick={() => lab.current?.jump()}><ChevronsUp/>Jump</button>
        <button className="stomp" aria-label="Monster stomp" title="Monster stomp (M)" disabled={stats.stomping}
          onClick={() => lab.current?.stomp()}><PawPrint/>Stomp</button>
      </footer>
      {help && <div className="veil" onClick={() => setHelp(false)}>
        <article className="surface" role="dialog" aria-label="Lab guide" onClick={e => e.stopPropagation()}>
          <button title="Close" onClick={() => setHelp(false)}><X/></button>
          <h2><Gauge/> Lab guide</h2>
          <p>Drag to orbit, right-drag to pan and scroll to zoom. On a touchscreen, use two fingers to pan or pinch.</p>
          <p><b>Space</b> plays or pauses. <b>J</b> makes everyone jump. <b>H</b> hides or shows the controls.</p>
          <p>Press <b>M</b> or click <b>Stomp</b> to send a giant foot crashing down. Anyone under the foot falls flat. The shockwave throws nearby walkers up and out. The closer they are, the farther they fly.</p>
          <h3>How far will they bounce?</h3>
          <p>Compare head-on bumps at 0.1, 0.6 and 1. The lighter person gets more speed from the same push. Above 0.25 we add extra energy, like a spring. Above 0.7 a hard hit can trigger a jump.</p>
          <h3>Who stops first?</h3>
          <p>Try friction at 0.1, 0.8 and 2. Once people are moving, set walking speed to zero. Predict how far they’ll slide. On ice they struggle to brake or turn. Above 0.8 we add drag to model sticky ground.</p>
          <h3>How high on the Moon?</h3>
          <p>Predict how much longer a jump will last if gravity drops from 9.81 to 1.62 m/s². Keep bounciness low and try both. Watch the airborne count.</p>
          <p>Each jump adds 6 m/s upwards. Gravity takes that speed away a little at a time. Weaker gravity means a longer climb and a longer fall.</p>
        </article>
      </div>}
    </>}
  </main>
}
