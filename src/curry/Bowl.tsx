import { memo } from 'react'
import { kilo } from './race'

const rice = '#fffbee', sauce = '#bd4a10', gravy = '#792812'

/** The curry pile recedes faster than the rim, revealing the eater behind it. */
const Mountain = memo(function Mountain() {
  return <>
    <g fill="none" stroke="#fff8dd" strokeWidth="7" opacity=".72">
      {[145, 201, 335].map((x,i) => <path key={x} className="kgSteam" style={{ animationDelay: -i * .63 + 's' }}
        d={'M' + x + ' ' + (i === 1 ? 283 : 302) + 'q-16-12 0-29t-4-33'}/>)}
    </g>
    <path fill="#f2d1a8" d="M38 378Q24 360 51 351Q48 334 72 333Q71 315 96 319Q92 299 118 302Q123 284 148 287Q157 265 180 275Q189 255 212 261Q223 244 246 256Q266 241 288 259Q308 250 324 270Q345 261 361 285Q383 278 392 299Q412 292 423 315Q448 310 450 331Q473 329 472 351Q495 354 482 377Q411 413 258 411Q116 413 38 378Z"/>
    <path fill={rice} stroke="none" d="M40 374Q26 361 55 353Q52 336 76 336Q76 318 101 322Q96 301 122 305Q126 286 152 290Q159 268 183 278Q194 254 225 270L247 263L411 325Q460 353 460 369Q247 407 40 374Z"/>
    <g stroke="#e4c59d" strokeWidth="5">
      {Array.from({ length: 38 }, (_,i) => {
        const y = 286 + i * 23 % 95
        const x = 430 - y + i * 37 % 91
        return <path key={i} transform={'translate('+ x +' '+ y +') rotate('+ (i*121%180) +')'} d="M0 0l7 1"/>
      })}
    </g>
    <path d="M106 381Q83 361 126 353Q111 337 148 328Q134 314 173 302Q154 291 199 280Q191 264 229 264Q226 245 259 253Q278 239 298 256Q331 248 341 272Q369 258 379 285Q413 276 415 302Q446 294 444 319Q485 322 469 342Q516 362 474 381Q283 439 106 381Z" fill={gravy}/>
    <path stroke="none" fill={sauce} d="M102 366Q107 358 132 355Q120 337 155 330Q141 315 179 305Q161 292 204 283Q194 269 235 267Q227 249 260 256Q282 243 298 259Q331 252 340 276Q369 263 378 289Q410 280 412 306Q442 299 441 323Q478 325 465 346Q499 361 468 372Q421 388 379 382Q341 396 318 388Q286 379 258 396Q202 404 163 387Q102 387 102 366Z"/>
    <g stroke={gravy} strokeWidth="4">
      {[[236,292,9],[347,314,-14],[182,357,-5],[303,363,10],[418,349,15],[291,269,6],[224,332,-12],[392,306,-8],[120,369,10]].map(([x,y,a],i) =>
        <g key={x} transform={'translate('+x+' '+y+') rotate('+a+') scale('+(i<4 ? 1 : .66)+')'}>
          <path d="M-28 6L-13-19L12-23L27-3L18 14L-16 18Z" fill={['#ffac18','#ff651b','#93401a'][i%3]}/>
          <path d="M-24 5L-12-16L10-19L15-4L-2 3L-17 12Z" fill={['#ffd350','#ff9a26','#cb652e'][i%3]} stroke="none"/>
          <path d="M-13-6l5-6 9-2" stroke="#fff0a2" strokeWidth="4" fill="none"/>
        </g>)}
    </g>
    <g fill="#ef3427" stroke="#981c20" strokeWidth="3.5">
      {Array.from({length:12},(_,i) => <path key={i} transform={'translate('+(61+i*19%73)+' '+(360+i*11%23)+') rotate('+(i*127%180)+')'} d="M-14 0L-6-7L12-4L8 9Z"/>)}
    </g>
    <path d="M151 320l9-6m32-16 8-3m-5 46 12-5m46-10q8-6 21-4m39-31 7-1m57 62 10-3m-137 29 11-2m47-111 7 1M156 376l8 1" stroke="#ffcf64" fill="none" strokeWidth="5"/>
    <g fill="#5e922f" stroke="#364a25" strokeWidth="2">
      {[0,1,2,3,4,5,6].map(i=><path key={i} transform={'translate('+(147+i*19%68)+' '+(297+i*11%39)+') rotate('+(i*53)+')'} d="M-6 0L0-5L7 0L0 4Z"/>)}
    </g>
  </>
})

export function Bowl({ left }: { left: number }) {
  const amount = left / kilo
  const height = .4 * Math.sqrt(amount) + 1.27 * amount ** 1.5
  const scale = .44 + .62 * Math.sqrt(amount)
  return <g className="kgBowl" transform={'translate(260 494) scale('+scale+') translate(-260 -494)'}>
    <ellipse cx="260" cy="490" rx="207" ry="22" fill="#3e141b" opacity=".4" stroke="none"/>
    <path d="M151 456L154 489Q260 519 366 489L369 456Z" fill="#e8c9ab"/>
    <path d="M6 366Q43 496 260 489Q478 496 514 366Z" fill="#fff7da"/>
    <path d="M38 423Q90 462 268 460Q431 464 482 420Q424 491 261 486Q91 487 38 423Z" fill="#efc29f" stroke="none"/>
    <path d="M16 388Q257 470 505 388L481 423Q272 496 38 423Z" fill="var(--bowl)" stroke="none"/>
    <path d="M42 405Q263 477 479 405" stroke="#ffe8ac" fill="none" strokeWidth="11" strokeDasharray="14 18" strokeLinecap="butt"/>
    <ellipse cx="260" cy="365" rx="254" ry="56" fill="#fff6d9"/>
    <ellipse cx="260" cy="365" rx="237" ry="43" fill="#ecc6ab" strokeWidth="3"/>
    <path d="M48 377Q257 321 472 378Q290 427 48 377Z" fill="#fffae7" stroke="none"/>
    {amount > 0 && <g transform={'translate(260 385) scale('+ Math.pow(amount,.32)+' '+height+') translate(-260 -385)'}>
      <Mountain/>
    </g>}
    <path d="M35 394Q260 461 485 394" fill="none" strokeWidth="3"/>
  </g>
}
