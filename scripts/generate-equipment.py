"""Original vector illustrations for the fictional VOLT catalog. No external assets."""
from pathlib import Path
out=Path('public/equipment');out.mkdir(parents=True,exist_ok=True)
variants=[('compact','#a9b5b4','#e8efeb','D20'),('business','#b9ce7a','#e2edbc','D50'),('pro','#9badab','#dce5e2','D100'),('industrial','#526460','#91a79b','D200'),('container','#bec9c3','#e5ece6','D300')]
for name,color,top,model in variants:
    vents=''.join(f'<path d="M190 {186+i*10} l98 17" stroke="#233632" stroke-width="5" opacity=".8"/>' for i in range(10))
    ridges=''.join(f'<path d="M{x} {148+(x-150)*.18} v196" stroke="#53675d" stroke-width="5" opacity=".24"/>' for x in range(175,520,20)) if name=='container' else ''
    sidevents=''.join(f'<path d="M{568+i*12} {231-i*6.8} v118" stroke="#112b23" stroke-width="6" opacity=".55"/>' for i in range(8))
    svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
<defs><linearGradient id="front" x2="0" y2="1"><stop stop-color="{color}"/><stop offset="1" stop-color="{color}" stop-opacity=".87"/></linearGradient><linearGradient id="side" x2="1" y2="1"><stop stop-color="#576b60"/><stop offset="1" stop-color="#253d32"/></linearGradient><filter id="blur"><feGaussianBlur stdDeviation="13"/></filter></defs>
<ellipse cx="405" cy="426" rx="268" ry="27" fill="#142a22" opacity=".15" filter="url(#blur)"/>
<path d="M146 356 L538 426 L697 337 L697 356 L538 448 L146 377Z" fill="#1f302c"/>
<path d="M166 375 v20 l40 7 v-20 M465 430 v17 l40 6 v-17 M651 382 v-17 l27-16 v17" fill="#233d31"/>
<path d="M150 140 L540 210 L690 125 L300 55Z" fill="{top}"/>
<path d="M150 140 L540 210 L540 426 L150 356Z" fill="url(#front)" stroke="#253e32" stroke-opacity=".23"/>
<path d="M540 210 L690 125 L690 342 L540 426Z" fill="url(#side)"/>
<path d="M154 144 L538 213 M543 214 L687 131" stroke="white" stroke-opacity=".42" stroke-width="3"/>
<path d="M168 158 L322 186 L322 368 L168 340Z M338 189 L522 222 L522 402 L338 369Z" fill="none" stroke="#1c3429" stroke-opacity=".3" stroke-width="2"/>
{vents}{ridges}{sidevents}
<path d="M358 220 l121 22 v74 l-121-22Z" fill="#20372c" stroke="#92a18d" stroke-width="3"/>
<path d="M370 231 l54 10 v32 l-54-10Z" fill="#a9c999"/>
<circle cx="444" cy="259" r="7" fill="#d4deca"/><circle cx="462" cy="263" r="5" fill="#c45444"/>
<path d="M371 283 l44 8" stroke="#869b85" stroke-width="4"/>
<path d="M504 306 v28" stroke="#263e31" stroke-width="7" stroke-linecap="round"/>
<path d="M297 263 v28" stroke="#263e31" stroke-width="6" stroke-linecap="round"/>
<g transform="translate(356 342) skewY(10)"><text font-family="Arial,sans-serif" font-size="29" fill="#193427" font-weight="900" letter-spacing="1">VOLT</text><text x="88" font-family="Arial,sans-serif" font-size="15" fill="#294635">{model}</text></g>
<path d="M325 79 l210 37 l-66 37 l-211-37Z" fill="#11291f" opacity=".08"/>
<path d="M335 76 v-16 l30-17 l17 4 v17" fill="none" stroke="#3e5749" stroke-width="6"/>
<path d="M550 115 v-16 l30-17 l17 4 v17" fill="none" stroke="#3e5749" stroke-width="6"/>
<g fill="#d9e3d3" stroke="#365241" stroke-width="1"><circle cx="162" cy="154" r="3"/><circle cx="528" cy="221" r="3"/><circle cx="162" cy="346" r="3"/><circle cx="528" cy="410" r="3"/></g></svg>'''
    (out/f'{name}.svg').write_text(svg)
svg='''<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#566b61"/><stop offset="1" stop-color="#1c3025"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="12"/></filter></defs><ellipse cx="405" cy="424" rx="260" ry="24" opacity=".15" filter="url(#b)"/><path d="M139 350 L535 422 L690 336 L690 365 L535 455 L139 380Z" fill="#22382b"/><path d="M164 355 L532 420 L660 348 L294 280Z" fill="#455c4b"/><path d="M184 254 L355 285 L355 375 L184 344Z" fill="#a6bc75"/><path d="M184 254 L264 207 L436 237 L355 285Z" fill="#c8dca1"/><path d="M355 285 L436 237 V328 L355 375Z" fill="#779655"/><g fill="url(#a)" stroke="#162e21" stroke-width="2"><path d="M330 213 L500 244 V359 L330 328Z"/><path d="M330 213 L428 158 L598 189 L500 244Z"/><path d="M500 244 L598 189 V304 L500 359Z"/></g><g stroke="#8ba291" stroke-width="12"><path d="M360 221 V174 l80-45 M396 227 V180 l80-45 M433 234 V187 l80-45 M468 240 V193 l80-45"/></g><path d="M557 133 L658 151 V327 L557 309Z" fill="#263d30" stroke="#74917d" stroke-width="7"/><g stroke="#728d76" stroke-width="3">'''+''.join(f'<path d="M570 {160+i*9} l75 14"/>' for i in range(16))+'''</g><path d="M430 151 V98 l55-31" fill="none" stroke="#334b39" stroke-width="18"/><path d="M245 321 l30 6" stroke="#233c29" stroke-width="15"/><path d="M166 345 V173 L302 95 L680 164 V342 M166 173 L544 242 L680 164 M544 242 V421" fill="none" stroke="#9eb578" stroke-width="12"/><text transform="translate(210 299) skewY(10)" font-family="Arial" font-weight="900" font-size="25" fill="#30472a">VOLT</text></svg>'''
(out/'open.svg').write_text(svg)
Path('public/favicon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#183c2b"/><path d="M36 8 16 35h15l-4 22 22-30H34Z" fill="#ceee9b"/></svg>')
