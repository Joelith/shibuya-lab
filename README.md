# Japan Lab

Japan-inspired games and simulations in one browser app, built with TypeScript, Three.js, React and Vite. Pick a destination from the illustrated menu. The grid button in the upper left returns to the menu and ends the current simulation. The 3D scenes and the jointed flip animation run locally. Only Shibuya loads Rapier.

## Run locally

Use Bun 1.3 or newer and a recent Node.js installation for Vite. Run these commands in this directory.

```sh
bun install
bun run dev
```

Open the local address printed by Vite, normally http://127.0.0.1:5173. Use a browser with WebGL 2 and hardware acceleration. If Bun isn't on your Mac's PATH, use `~/.bun/bin/bun` in its place.

```sh
bun test
bun run build
bun run preview
```

The build type-checks the app and writes a static site to `dist/`. Serve that directory over HTTP. For hosting below a path, use `bun run build --base=/shibuya-lab/` with the correct path for your host. The physics module includes WebAssembly. The initial download can be larger than Vite's default chunk warning threshold.

## GitHub Pages

The target site is [Japan Lab](https://joelith.github.io/shibuya-lab/). The Pages workflow runs on pushes to `main` or a manual run from **Actions**. It installs from `package-lock.json`, runs the Bun tests, type-checks the app and builds with the base path supplied by GitHub Pages. Only `dist/` is published.

### First deployment from the original project folder

1. Create an [empty repository](https://github.com/new) named `shibuya-lab` under `Joelith`. Leave the README, licence and .gitignore options unchecked. Choose public visibility if you want the source to be public.
2. Under **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
3. From the project folder, run the following once. The local artwork originals in `generated_images/` and standalone builds in `offline/` stay on your machine. The web app uses the assets in `src/`.

   ```sh
   git init -b main
   git remote add origin https://github.com/Joelith/shibuya-lab.git
   git add .github/workflows/pages.yml .gitignore README.md index.html package.json package-lock.json tsconfig.json src test
   git commit -m "feat: add Japan Lab and GitHub Pages deployment"
   git push -u origin main
   ```

4. Check **Actions → Deploy Japan Lab to GitHub Pages** for the published URL. If Pages was enabled after the first push, use **Run workflow** on `main`.

### Preview the Pages build locally

Run these commands with Node.js and Bun installed, then open [the local preview](http://127.0.0.1:4173/shibuya-lab/).

```sh
npm ci
bun test
npm run build -- --base=/shibuya-lab/
npm run preview -- --base=/shibuya-lab/
```

## Party Mode

Choose **Party Mode** on the Japan Lab menu for a local tournament with 2–8 passengers. Enter names or use the numbered defaults. The train automatically assigns unique animal avatars. Pick a trip length or use **Play all games** for the shortest balanced itinerary that includes the whole collection.

Each stop is a round. Pairs take turns at one keyboard. A complete circuit takes one fewer stop than the number of players in an even group. With odd groups it takes one stop per player, with a different passenger resting at each stop. Each pair meets once per circuit. Return circuits swap starting sides. The route is a stylised tour of Japan from Kagoshima to Sapporo.

Win a match for 2 points, draw for 1 or lose for 0. Sky Scrapper gives each player one attempt at the same challenge. Temple Flip Out runs a simultaneous five-temple Flip Chicken match. Torii Tumble is optional when the schedule can give everyone the same number of team games and still leave enough competitive rounds. Both players get 2 points for bringing home 10 or more suitcases, 1 for 1–9 and 0 for none. Most points wins, then most competitive wins. Players still tied share the title.

The game saves the schedule and each completed result in the current browser, including the first attempt of a score chase. Leaving a game early returns to the train to retry that unfinished match. Choose **New party** to set up another trip or clear the saved party.

## Pangers Drift

Take turns driving three-wheel delivery trucks through Osaka Port. Each run lasts 60 seconds by default. Player 1 sets the ghost on South Quay and Player 2 chases it. On Crane Alley, Player 2 sets a new ghost and Player 1 chases it. Each driver’s two scores are added together. Party Mode records the totals as one match, with equal scores earning a draw.

Use **← / →** or **A / D** to steer. Hold one direction for 0.2 seconds to drift. Quick taps let you weave through tight gaps without drifting. Hold **↓** or **S** while steering to tip onto two wheels. The truck accelerates automatically with a default acceleration of 1.5× and a top speed of 250 km/h. Watch for narrowing rails, oil and moving traffic from the opening stretch. Hold the opposite direction for another 0.2 seconds to chain drifts. Slide close to containers for bonuses and release to bank points. Crashing costs the current combo. Once steering returns, you have three seconds of immunity. You can steer and begin a drift during the countdown. Points and combo progress resume when it ends. The last ten seconds of a standard run pay double, and any remaining combo banks at the finish.

Press **Space** to start each run and **Escape** to pause or resume. Tuning sets the same run length, handling and obstacle settings for all four runs.

Outside Party Mode, open **Debug** in the upper right to adjust drift delay, acceleration and top speed while driving. **Retry run** restarts the current driver on the same course with those values. **Reset** restores the three defaults. Closing the panel keeps the settings until you leave Pangers Drift.

## Vending Quake

Two players share one street in Yokohama. Move Player 1 with **A / D** and Player 2 with **← / →**, or hold the on-screen buttons. Catch drinks automatically by sliding underneath them. The nearest palm gets the item, and exact ties alternate. Missed items cost nothing.

Soda earns 10 points, ramune 20 and gold cans 50. Bird poo costs 25 points. Watch the coloured landing rings as the machine speeds up to eight times its opening pace. The higher score wins.

Press **Space** to start or replay and **Escape** to pause or resume. The sliders adjust the round length, bird poo frequency and game speed. Party Mode uses the default 45-second round and the passengers’ names.

## Tokyo Metro Dash

Race a friend to the gold star on a simplified Tokyo map. Each new target is at least four map stops from both players. Land on it first to score one point and reveal the next target. A simultaneous arrival gives both players a point. The most points after 90 seconds wins.

| Action | P1 | P2 |
| --- | --- | --- |
| Change line at a large circle | A | ← |
| Reverse direction | S | ↓ |
| Board while the train is stopped | D | → |

Find your portrait on the map, or your animal avatar in Party Mode. Red dashes for P1 and blue dots for P2 move towards the landing ring as each train arrives. A Local travels one stop, a Rapid three and a Shinkansen five. All take 1.4 seconds. Trains stop at the end of a line and turn around automatically. Passing through the star earns nothing. The five lines omit intermediate stations, and the trains follow arcade rules. Press Space to start, pause or resume.

## Sky Scrapper

Start with an outer tower in Tokyo Bay. Drag to aim, or tap an interior tower to aim towards it. Tap the 1,000-point marker to aim towards the observation tower. The bullseye shows the first direct hit. Tap **View** to rotate the city. The left and right arrows adjust aim in 5° steps, or 1° with Shift. Press **Push** or Space to start. Escape pauses or resumes.

The 9×7 grid has 28 perimeter starts and four to six interior parks. The four gold offices and the observation tower all sit inside the perimeter, with their centres more than 220 m apart. Aim for the gap between golds to land a shockwave near the next one.

When a falling office tower hits a standing tower it breaks into halves, or thirds for towers at least 160 m high. Sections can fly over shorter buildings and hit towers on neighbouring streets. Shockwaves spread from the roof landing and can combine to knock over a swaying tower.

| Roof | Shockwave radius |
| --- | --- |
| Normal | None |
| Bronze | 100 m |
| Silver | 160 m |
| Gold | 220 m |

The city planner counts towers as they land. He starts serious, goes red with rage and finally bursts into tears. Clear every tower to see him tear up the plans.

Your starting tower earns no points. Each other office tower scores its height in metres, plus 50 points if a shockwave tips it. The red-and-white observation tower scores a flat 1,000 points. Its fall plays in slow motion, and the final landing plays at quarter speed.

**Try again** keeps the layout and aim. **New city** changes the buildings and parks. Both players in a Party Mode match get the same district. The browser saves your best score locally. The music note toggles the original backing track and the speaker mutes all audio. Open `offline/Sky-Scrapper.html` to play this game by itself.

## Torii Tumble

Two players share a stack of 20 suitcases in Kyoto. Player 1 steers with A and D. Player 2 steers with ← and →. You can also hold the on-screen buttons. Tap Space to start. Space or Escape pauses and resumes.

Move together in short bursts, then release to brake. A quick solo tap can fine-tune your position. Holding a direction alone rocks the stack and can tip it. Pulling in opposite directions also throws off your balance before the earthquake hits. Get the white pointer between the yellow brackets and keep the tower clear of the posts. The guide turns green when the whole team fits. The default 60-second course has 30 gates, with the interval dropping from 3.15 to about 1.15 seconds.

A gate hit costs one to three bags. A hard stop at the edge or a topple costs two. Pulling in opposite directions for 1.2 seconds triggers an earthquake and drops three. Every suitcase left at the end scores one point for the team. Losing the last one ends the run early.

Use the sliders beside **Start run** to change the duration, gate speed, tower sway and earthquake delay. The standalone version opens directly from `offline/Torii-Tumble.html`.

## Samurai Trials

Two to four players share the screen. Choose player names, wheel intensity and optional fly-bys. Each person plays three shots in a row, and the starting player rotates each round. Before each turn, spin once to lock in Sake, Sugar Rush, Brain Freeze or Wasabi for all three shots. Select **Take aim** when ready. The ten-second clock runs only during aiming. The same shot number in each round gets a bird fly-by for every player if enabled.

Aim with the mouse, a finger, WASD or the arrow keys. Shift slows keyboard aim. Escape pauses or resumes. Leaving the window pauses the round.

With **Sake**, two overlapping targets sway even on normally stationary shots. Each shot randomly assigns the scoring centre to the left or right. At impact, the exact midpoint earns 75 points. Picking a centre can earn 100 or 25–50 points, while the far edge of the decoy can miss entirely.

With **Sugar Rush**, moving targets travel at 1.8× normal speed at 100% wheel intensity. Your sight jitters even on stationary shots. The bow draws faster and projectiles fly faster too.

With **Brain Freeze**, moving targets keep their normal speed while your aim lags. A blue ring fills before your hand locks and shivers. At 100% intensity the lock lasts 0.44 seconds every 1.65 seconds. You can still fire during a freeze.

With **Wasabi**, tears pull the sight down and alternately left and right. Every 1.6 seconds the whole screen turns solid dark blue for 0.56 seconds. The clock and targets keep moving. You can shoot blind or wait for the view to clear. Higher wheel intensity increases the pull and lengthens the Brain Freeze lock.

| Round | Controls | Technique |
| --- | --- | --- |
| Shuriken | Click, tap or Space | Throw ahead of the moving board. |
| Kyūdō | Hold down the mouse button, touch or Space, then release | The gold dot tracks the arrow's landing point. Compensate for wind and drop before your arm shakes. |
| Festival pellet gun | Click, tap or Space | Lead the moving daruma and knock it off the shelf. |

The rings score 10, 25, 50, 75 and 100 from outside in, for a possible 900 points. A bullseye brings out the sensei, archer or festival vendor. A complete miss brings out the crying crowd. Tied leaders each shoot one arrow with all four effects. Closest to the centre wins, with equal distances sharing victory. Sound starts on **Start tournament**. The music button toggles the backing track and the speaker mutes all audio. Both controls are available on the setup, wheel and pause screens. A chime signals full draw. All sound runs locally with Web Audio.

## Arashiyama Monkey Mayhem

Two players share one screen and keyboard. Aim for a gold ring on a hand or mouth. Each ring shows its value before multipliers. Tap or hold fire. Each player has an independent 250 ms cooldown between shots. Adjust it under **Settings → Time between shots**. Tap fire three times to dislodge a clinging monkey.

| Player | Aim | Fire |
| --- | --- | --- |
| Blue | WASD | Space |
| Pink | Arrows | Enter |

**Versus** lasts 90 seconds by default. Chain 3, 6, 10 or 15 hits for 1.5×, 2×, 3× or 5× points. The first player to feed a monkey gets the points. The other keeps their streak if they hit the same target within 200 ms. During Big Dave's visit, fill his shared quota to earn a 100-point bonus for the top contributor. The last ninth of the match (10 seconds by default) awards double points. You can disable distractions in Settings.

**Co-op** ends when shared rage reaches 100%. Feed visitors before they leave. **Accuracy** gives each player 30 shots with no timer, distractions or boss. Escape pauses or resumes, and leaving the window pauses the game.

The music note in the lobby or pause menu toggles the backing track. The speaker mutes everything. Music, occasional monkey calls and Big Dave’s deeper hoot are generated locally with Web Audio. The track resumes at the current round time.

## 1 kg Curry Challenge

Select the song title at the top to change tracks. Press the play icon beside a song for a two-bar preview.

| Song | Sound | Default tempo |
| --- | --- | --- |
| Lantern Swing | Vibraphone, walking bass and swung offbeats | 100 → 180 BPM |
| Curry Fever (default) | Synth bells and disco drums | 120 → 200 BPM |
| Taiko Rush | Festival drums, flute and quick runs | 145 → 225 BPM |

Choose **Start race** or press Space. After four count-in clicks, match the falling notes to the pads at the bottom of your three lanes. Tap the pads directly or use the keyboard.

| Rival | Pink | Gold | Blue |
| --- | --- | --- | --- |
| Player 1, red tiger | A | S | D |
| Player 2, blue panda | ← | ↓ | → |

Good and Perfect hits each take one bite. A wrong key or missed note breaks your combo and gives you a short tummy ache. Notes during recovery are skipped for you alone. Each song has its own note pattern and Japanese karaoke lines. Both players follow the same rhythm.

The first empty bowl wins. If the song ends first, whoever ate more wins. Finishing on the same note or eating the same amount goes to the player with more Perfect hits. Equal Perfect counts give a draw.

The music, lyrics and falling notes speed up together at the start of each four-beat bar. The race follows whichever is further along, the leading player’s bowl or the song. Choosing a different track sets its starting tempo and keeps your other settings. The final quarter runs at full speed with quick pairs of taps on alternating lanes. The timer estimates the remaining song time and the timing window stays in milliseconds.

Use **Settings** to adjust starting tempo, tempo increase, timing window, tummy ache duration and spoon size. Set **Tempo increase** to zero for a steady beat. A rematch keeps the settings and shuffles later phrases. The speaker mutes music and effects together. Space or Escape pauses and resumes the race. Switching windows pauses it automatically.

## Sushi Showdown

Two players share one conveyor belt in Osaka. Each table starts with five picture orders. Match both the sushi shape and colour. Both players can aim at the same plate, but only the first grab counts. An empty plate costs nothing.

| Table | Move left / right | Grab |
| --- | --- | --- |
| Player 1, top | A / D | S |
| Player 2, bottom | ← / → | ↑ |

Tap the on-screen buttons or use the keyboard. Your chopsticks follow a plate until you change targets or it leaves the belt. Hold a movement key to skip across several plates. Move past either edge to wrap around. Press Space to start, pause, resume or rematch. Esc toggles pause. Switching windows pauses play.

The speaker button toggles sound effects. Player 1’s chopsticks have a slightly higher pitch. Holding a key softens the ticks. Each grab makes a pop, followed by a rising chime for a match, a falling tone for a wrong pick or a longer sparkle for gold. An empty plate makes just the pop.

An exact match earns 10 points. The wrong dish costs 8 points and an expired order costs 3. Filled and expired orders are replaced automatically. Either player can grab the sparkling gold sushi for 30 bonus points without using up a ticket. Highest score wins, and equal scores are a draw.

Open **Settings** before the round to change belt speed (0.6–2.4×), visible plates (5–12), round length (15–180 seconds), orders per table (3–6) and timeout (10–40 seconds). Defaults are 1×, eight plates, 60 seconds, five orders and 18 seconds. The first batch has staggered deadlines. Every new order gets the full timeout. Rematch keeps your settings.

## Nara Deer Chase

Choose **2 players** for a shared keyboard or **1 player** to face the computer. Player 1 uses the arrow keys and starts with the round biscuit. Player 2 uses WASD. Each runner has a coloured ring, and the biscuit appears next to the holder’s name.

Without the biscuit, run into your rival’s path to block them. The holder can sidestep around you. The computer also tries to intercept you in solo play.

Deer wander until they smell the biscuit. A tag on the holder passes it to the other runner. Nearby deer scatter and the new holder has 0.85 seconds of protection. Only the holder scores. Each turn adds to your previous time. The highest total wins when the clock runs out.

Each deer gets faster the longer it goes without eating. By default, the average chase speed climbs from 3.6 to 7.2 m/s over 12 seconds, overtaking a runner at 6 m/s. Hunger builds even while wandering. Only the deer that tags the holder slows back down. If several reach the holder together, the closest one eats. Adjust **Starting speed** and **Time to top speed** to change the chase.

The default match lasts 45 seconds. Choose 10–300 seconds before starting. Press Space to pause or resume. While paused, adjust the number of deer (1–48), starting speed, time to top speed, scent range and player speed without losing your scores. Switching away pauses the match. Rematch keeps your settings and starts a fresh round.

## Temple Flip Out

### Flip Chicken · 2 players

Both players start together at Sensō-ji, Kōtoku-in, Kiyomizu-dera, Tōdai-ji and Byōdō-in. Each gets one jump per temple. Both face the same sequence of targets, directions and distractions for each rotation, even if they play at different speeds.

| Move | Player 1 | Player 2 |
| --- | --- | --- |
| Take off or spin, then extend | Q | Enter |
| Tuck | Shown WASD key | Shown arrow |
| Land | A | ← |
| Risk another rotation | D | → |

Time three presses per flip in green or yellow. After each rotation, land to bank 100, 250, 500, 900 or 1,500 points for the jump, or risk another faster rotation. Waiting three seconds banks the current value. The fifth flip lands automatically. A crash loses the current jump only. Highest total wins after five temples. Equal scores are a draw.

Press Space to start or advance to the next temple. Escape pauses or resumes. Open **Difficulty** to change settings for both players before a match.

### Single player

Choose **Single player** to play the solo temple tour through Sensō-ji in Tokyo, Kiyomizu-dera in Kyoto and Tōdai-ji in Nara. Select a stop using the temple arrows, then choose **Start flip** or press Space.

The flip slows down for **Takeoff**, **Tuck** and **Landing**. Take off and land with Space or a tap. For the tuck, watch for the random arrow after takeoff. When the second bar moves, press that arrow key or tap its matching button. The marker travels up and back down. Either pass counts. Green is perfect and yellow keeps you in the air. A wrong key, a red hit or missing both passes ends the attempt with a cartoon tumble.

Each flip shuffles three target heights, one low, one middle and one high. Watch the fixed bar on the right. The green and yellow bands stay put for both passes of a move, then shift for the next move.

Open **Difficulty** before a flip or on the result screen. The settings carry over across retries and temples until you leave the tour.

| Slider | Effect |
| --- | --- |
| Bar time | Adjust the duration of each sweep. Higher values give you more time to react. |
| Time between bars | Adjust the gap after a successful takeoff or tuck. |
| Gravity | Lower gravity stretches airtime and falls. The timing bar stays at the same speed. |
| Game speed | Scale the speed of the entire attempt, including timing checks. |
| Distractions | Pick 0–3 moves per attempt for a distraction. The default is one. Inputs still count and the return pass stays clear. |
| Random target positions | Switch off to keep the target in the middle for all three moves. |
| Fake bar & selfie tourist | Mix a bird carrying a swinging decoy meter and a tourist taking a selfie into the existing bird and fan distractions. Only the fixed meter determines your score. |

Land all three moves to earn a rank. Three greens earn S, two earn A, one earns B and three yellows earn C. Only S brings out the cheering tourists, camera flashes and confetti. A crash brings out a crying spectator. Try again or move on to the next temple. Each stop keeps its best rank until you leave the experiment. Press Escape to pause or resume. Leaving the window also pauses the game.

## Shibuya Scramble

The scene starts in the middle of a walk signal with 100 people, some already on the stripes.

- Drag to orbit, right-drag to pan and scroll to zoom. Use two fingers to pan or pinch on touchscreens. The focus icon resets the camera.
- Press Space to pause or resume, or use the playback controls. Step advances 1/60 of a simulated second and pauses. The clock shows elapsed simulation time.
- Press J or click Jump to give everyone on the ground an upward impulse. If paused, step or resume to see the result.
- Press M or click Stomp to bring a monster foot down on the intersection. Walkers scatter as the shadow grows. Anyone caught under the sole falls over for a few seconds, then gets up. The expanding shockwave launches grounded walkers upwards and outwards once as it reaches them. The kick fades to zero at 23 m from the centre. Try it at 0.25× speed or with Moon gravity. The fall is animated and the underlying Rapier capsule stays upright.
- Use H to hide or show the interface. The question mark opens a short guide.
- Use a slider or type a value. Hover or focus a question mark beside a parameter to see what it does. Reset physics restores the five defaults. The circular arrow by playback starts a fresh run with the current settings and the same starting seed.
- Expand Live stats for more measurements. A completed trip counts when a walker reaches the far side on the ground. The average crossing time excludes walkers who started on the road. Collision rate counts new walker-to-walker contacts over the last simulated second. Speed includes vertical motion. Total kinetic energy sums the walkers' translational energy.

## Try an experiment

Make a prediction first. Change one setting, restart the run, then compare.

1. **Earth vs Moon.** Set bounciness to zero. Jump at 9.81 m/s² and time the flight using slow motion. Try again at 1.62 m/s². The same launch speed takes longer to fall to zero under weaker gravity. At the top of the arc, vertical kinetic energy has become gravitational potential energy. For a jump from level ground, flight time is roughly 2 × launch speed ÷ gravity.
2. **Can you brake on ice?** Get everyone moving. Try friction at 0.1, 0.8 and 2. Set walking speed to zero and compare how far people slide. Finally try zero friction while the crowd is already moving. With no grip, feet cannot supply the force needed to brake. Momentum (mass × velocity) persists until something else pushes back. Restore friction and compare.
3. **Where does the bounce go?** Compare a jump at bounciness 0 and 1. An elastic collision returns the speed along the impact direction. In an inelastic collision some kinetic energy changes form. Rapier approximates these contacts in small time steps.
4. **Twice the speed.** Kinetic energy is ½ × mass × speed². Predict what happens to total energy when you double walking speed. Why might the measured result differ? The walkers need time to accelerate, stop for lights and avoid one another.
5. **Rush hour.** Compare 100 and 300 walkers over a minute. Do lanes appear without anyone organising them? Local steering and collisions can produce crowd-wide patterns.

## Simulation boundaries

- Rapier integrates gravity, impulses and contact forces on upright dynamic capsules above a flat floor. A larger walker has more mass. No per-frame position or velocity overrides are used.
- Walking is an approximation. Desired velocity comes from a route and nearby neighbours. Each tick uses an impulse based on force = mass × acceleration. The slider combines surface effects. Below 0.8, walkers have less grip and weaker braking and steering. Foot force is capped at min(friction, 0.8) × mass × downward gravity. Rapier also applies sliding friction at ground contact. Above 0.8, an extra horizontal force opposes motion in proportion to speed, like trudging through mud. This extra drag is a sandbox approximation. High shoe grip alone would not normally slow a walker. Jump adds 6 m/s upwards using an impulse proportional to mass. At zero gravity there is no traction in this model.
- On slippery ground, walkers make exaggerated alternating sideways pushes while trying to walk. The same traction limit still applies. Their balancing pose is animated, and blue skate marks trace roughly two seconds of actual movement, up to 4.5 m. These marks have no effect on the physics.
- Bounciness controls ordinary Rapier restitution. For extra cartoon impact above 0.25, grounded pedestrians also get a spring boost on new hits. The faster they approach each other along the line of impact, the stronger the boost, up to a cap. Equal and opposite impulses preserve horizontal momentum. Above 0.7 a hard impact can also launch both people upwards. These bonuses add energy, so use a solo walker to study ordinary floor rebounds.
- Four perimeter crossings and one diagonal share a 20-second walk and 10-second wait cycle. Walkers already committed keep going. High speeds and poor traction can cause overshoots. New walkers replace arrivals and people leaving the world bounds, including those flying above 60 m. Scenery, kerbs and stopped cars are visual only. The layout is stylised and the crowd model is for play, not real-world planning.
- Physics runs at 60 fixed steps per simulated second. Rendering follows the display. Catch-up work is capped, so 1,000 walkers or 5× speed may run slower than requested. The crowd is drawn as one instanced mesh, static shapes are batched, and neighbours are queried using a spatial grid.

## Project map

| File | Responsibility |
| --- | --- |
| `src/layout.ts` | Crossing geometry and seeded random numbers |
| `src/behaviour.ts` | Trip choice, waiting and local avoidance |
| `src/physics.ts` | Surface response, walking impulses and signal timing |
| `src/simulation.ts` | Rapier bodies, fixed ticks, impulses and measurements |
| `src/city.ts`, `src/signs.ts` | Streets, scenery, signals and billboard artwork |
| `src/view.ts`, `src/skids.ts` | Camera, lighting, instanced figures and skid trails |
| `src/stomp.ts`, `src/monster.ts` | Stomp timing, escape behaviour, footprint and 3D effects |
| `src/lab.ts` | Simulation clock and interface commands |
| `src/main.tsx`, `src/menu.css`, `src/covers/` | Selection screen and travel posters |
| `src/Parameter.tsx`, `src/style.css` | Shared sliders, numeric inputs and interface styles |
| `src/Shibuya.tsx` | Crossing controls and live dashboard |
| `src/nara/match.ts` | Fixed-step movement, deer behaviour, CPU and scoring |
| `src/nara/park.ts` | Instanced scenery, runners, deer and camera |
| `src/nara/Nara.tsx`, `src/nara/nara.css` | Match controls, input, timer and scoreboard |
| `src/flip/duel.ts`, `src/flip/Chicken.tsx`, `src/flip/temples.ts` | Flip Chicken match, controls and five-temple tour |
| `src/flip/attempt.ts`, `src/flip/motion.ts` | Flip timing, grades, joint poses and ragdoll physics |
| `src/flip/Flip.tsx`, `src/flip/Controls.tsx`, `src/flip/flip.css` | Tour controls, difficulty settings and prompts |
| `src/flip/Athlete.tsx`, `src/flip/Distraction.tsx`, `src/flip/Reaction.tsx` | Animated athlete, bird, folding fan and spectators |
| `src/sushi/sound.ts` | Live Web Audio effects for chopstick moves, grabs and outcomes |
| `src/sushi/round.ts` | Shared plates, order deadlines, bonuses and scoring |
| `src/sushi/Sushi.tsx`, `src/sushi/sushi.css` | Two-player controls, belt, tickets, reactions and settings |
| `src/sushi/Food.tsx`, `src/sushi/Diner.tsx` | Sushi, saucers and animated diners |
| `src/SoundBank.ts`, `src/curry/sound.ts` | Stereo effects and the beat-synchronised curry instrumentals |
| `src/curry/songs.ts` | Song titles, tempos, note patterns and lyrics |
| `src/curry/race.ts` | Rhythm judgement, recovery, combos and finish order |
| `src/curry/Curry.tsx`, `src/curry/curry.css` | Falling notes, karaoke, race controls and celebrations |
| `src/curry/Rival.tsx`, `src/curry/Bowl.tsx` | Animated rivals, spoon motions and shrinking curry portions |
| `src/torii/` | Co-op steering, tower balance, gate collisions, effects and rendering |
| `src/trials/` | Tournament rules, wheel, player handoffs, shooting ranges and audio |
| `src/monkey/` | Shared feeding gallery, controls, round logic, canvas drawing and Kyoto backdrop |
| `src/drift/` | Port rendering, drift physics, ghost replays and turn scoring |
| `src/vending/` | Drink trajectories, two-player catches, scoring and street artwork |
| `src/metro/` | Tokyo network, train timetables, platform views and arrival scoring |
| `test/` | Behaviour and physics checks using Bun |

Future experiments can add commands to the lab and apply forces or impulses in the simulation. Keep graphics in the view so physics tests still run without a browser.
