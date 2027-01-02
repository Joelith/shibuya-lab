import { lazy, Suspense, useEffect, useState, type ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, MapPin, Maximize, Minimize, TrainFront, UserRound, Users } from 'lucide-react'
import './style.css'
import './menu.css'

const Kaiju = lazy(() => import('./kaiju/Kaiju').then(module => ({ default: module.Kaiju })))
const Nara = lazy(() => import('./nara/Nara').then(module => ({ default: module.Nara })))
const Flip = lazy(() => import('./flip/Flip').then(module => ({ default: module.Flip })))
const Sushi = lazy(() => import('./sushi/Sushi').then(module => ({ default: module.Sushi })))
const Curry = lazy(() => import('./curry/Curry').then(module => ({ default: module.Curry })))
const Monkey = lazy(() => import('./monkey/Monkey').then(module => ({ default: module.Monkey })))
const Trials = lazy(() => import('./trials/Trials').then(module => ({ default: module.Trials })))
const Torii = lazy(() => import('./torii/Torii').then(module => ({ default: module.Torii })))
const Topple = lazy(() => import('./topple/Topple').then(module => ({ default: module.Topple })))
const Metro = lazy(() => import('./metro/Metro').then(module => ({ default: module.Metro })))
const Vending = lazy(() => import('./vending/Vending').then(module => ({ default: module.Vending })))
const Drift = lazy(() => import('./drift/Drift').then(module => ({ default: module.Drift })))
const Party = lazy(() => import('./party/Party'))
const simulations = { shibuya: Kaiju, nara: Nara, flip: Flip, sushi: Sushi, curry: Curry, monkey: Monkey, trials: Trials, torii: Torii, topple: Topple, metro: Metro, vending: Vending, drift: Drift }
const experiments = [
  {
    id: 'shibuya', title: 'Kaiju Crossing', location: 'Tokyo', japanese: '東京',
    image: new URL('./covers/shibuya.webp', import.meta.url).href,
    description: 'Race across Shibuya or stomp your rival. Swap sides and beat their score.',
    mode: '2 players', icon: Users,
  },
  {
    id: 'nara', title: 'Nara Deer Chase', location: 'Nara', japanese: '奈良',
    image: new URL('./covers/nara.webp', import.meta.url).href,
    description: 'Dodge the deer and hold on to the biscuit the longest.',
    mode: '1–2 players', icon: Users,
  },
  {
    id: 'flip', title: 'Temple Flip Out', location: 'Japan', japanese: '日本',
    image: new URL('./covers/flip.webp', import.meta.url).href,
    description: 'Try a solo flip or play Flip Chicken. Land safely or risk another rotation.',
    mode: '1–2 players', icon: Users,
  },
  {
    id: 'sushi', title: 'Sushi Showdown', location: 'Osaka', japanese: '大阪',
    image: new URL('./covers/sushi.webp', import.meta.url).href,
    description: 'Race to fill your table’s orders on a shared sushi belt.',
    mode: '2 players', icon: Users,
  },
  {
    id: 'curry', title: '1 kg Curry Challenge', location: 'Tokyo', japanese: '東京',
    image: new URL('./covers/curry.webp', import.meta.url).href,
    description: 'Tap to the beat and finish a kilo of curry before your rival.',
    mode: '2 players', icon: Users,
  },
  {
    id: 'monkey', title: 'Monkey Mayhem', location: 'Arashiyama', japanese: '嵐山',
    image: new URL('./covers/monkey.webp', import.meta.url).href,
    description: 'Race to feed the macaques before Big Dave barges in.',
    mode: '2 players', icon: Users,
  },
  {
    id: 'trials', title: 'Samurai Trials', location: 'Japan', japanese: '日本',
    image: new URL('./covers/trials.webp', import.meta.url).href,
    description: 'Spin once, then take three shots with stars, arrows and a festival pellet gun.',
    mode: '2–4 players', icon: Users,
  },
  {
    id: 'torii', title: 'Torii Tumble', location: 'Kyoto', japanese: '京都',
    image: new URL('./covers/torii.webp', import.meta.url).href,
    description: 'Carry a tower of suitcases through the gates without tipping it over.',
    mode: '2 players · Co-op', icon: Users,
  },
  {
    id: 'topple', title: 'Sky Scrapper', location: 'Tokyo Bay', japanese: '東京湾',
    image: new URL('./covers/topple.webp', import.meta.url).href,
    description: 'Shatter the skyline in one push. Bring down the observation tower for 1,000 points.',
    mode: '1 player', icon: UserRound,
  },
  {
    id: 'metro', title: 'Tokyo Metro Dash', location: 'Tokyo', japanese: '東京',
    image: new URL('./covers/metro.webp', import.meta.url).href,
    description: 'Switch lines and race your rival to the next station before time runs out.',
    mode: '2 players', icon: Users,
  },
  {
    id: 'vending', title: 'Vending Quake', location: 'Yokohama', japanese: '横浜',
    image: new URL('./covers/vending.webp', import.meta.url).href,
    description: 'Catch flying drinks and dodge bird poo as a vending machine shakes itself empty.',
    mode: '2 players', icon: Users,
  },
  {
    id: 'drift', title: 'Pangers Drift', location: 'Osaka', japanese: '大阪',
    image: new URL('./covers/drift.webp', import.meta.url).href,
    description: 'Slide three-wheel trucks through Osaka Port and chase your rival’s ghost.',
    mode: '2 players', icon: Users,
  },
] as const

type Screen = '' | 'party' | keyof typeof simulations

function Menu({ select }: { select: (id: Screen) => void }): ReactElement {
  const [full, setFull] = useState(Boolean(document.fullscreenElement))
  useEffect(() => {
    const changed = () => setFull(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', changed)
    return () => document.removeEventListener('fullscreenchange', changed)
  }, [])
  return <main className="menu">
    <div className="mast">
      <div className="brand">
        <span className="sun" aria-hidden="true"/>
        Japan Lab <span lang="ja">日本ラボ</span>
      </div>
      {document.fullscreenEnabled && <button className="fullscreen" onClick={() =>
        full ? document.exitFullscreen() : document.documentElement.requestFullscreen()}>
        {full ? <Minimize/> : <Maximize/>}{full ? 'Exit fullscreen' : 'Fullscreen'}
      </button>}
    </div>
    <div className="selection">
      <div className="menu-choice"><h1>Choose a simulation<span lang="ja">シミュレーション選択</span></h1>
        <button className="party-link" onClick={() => select('party')}><TrainFront/>Party Mode <ArrowRight/></button>
      </div>
      <div className="posters">
        {experiments.map(({ id, title, image, description, location, japanese, mode, icon: Icon }, index) =>
          <button className="poster" key={id} onClick={() => select(id)}>
            <span className="cover">
              <img src={image} alt=""/>
              <span className="serial">EXP. {String(index + 1).padStart(2, '0')}</span>
            </span>
            <span className="caption">
              <span className="destination"><MapPin/>{location} <span lang="ja">{japanese}</span></span>
              <strong>{title}</strong>
              <span className="description">{description}</span>
              <span className="mode"><Icon/>{mode}</span>
              <span className="launch"><ArrowRight/></span>
            </span>
          </button>
        )}
      </div>
      <footer className="menu-copyright">© 2027 Jobalakai Enterprises</footer>
    </div>
  </main>
}

function App(): ReactElement {
  const [screen, select] = useState<Screen>('')
  const leave = () => select('')
  const play = (id: keyof typeof simulations, back: () => void) => {
    const Game = simulations[id]
    return <Game leave={back}/>
  }
  return <Suspense fallback={<div className="loading surface">Loading…</div>}>
    {screen === 'party' ? <Party games={experiments} play={play} leave={leave}/> :
      screen ? play(screen, leave) : <Menu select={select}/>}
  </Suspense>
}

const root = document.getElementById('root')
if (root) createRoot(root).render(<App/>)
