'use strict';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const el = (h, c = '') => { const d = document.createElement('div'); d.className = c; d.innerHTML = h; return d };
const RU = { A: [0, 1, 3], B: [0, 1, 4, 6], C: [0, 2, 7, 8, 11], D: [0, 1, 5, 7, 8, 10] };
const pairs = m => { m = [...m].sort((a, b) => a - b); return m.flatMap((a, i) => m.slice(i + 1).map(b => [a, b, b - a])) };
const say = (f, t, c = '') => { f.textContent = t; f.className = 'fb ' + c };
const btn = (t, fn, p) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = t; b.onclick = fn; p.append(b); return b };

/* Ruler drawing: marks can be tapped (tap), dragged (drag), added at empty places (add). */
function Ruler(host, o) {
  const U = (o.len || Math.max(...o.marks)) > 15 ? 44 : 60, P = 30, box = el('', 'rw'); host.append(box);
  const R = { marks: [...o.marks], len: o.len || Math.max(...o.marks), sel: [], arcs: [], pos: 0 };
  R.draw = () => {
    const focus = box.contains(document.activeElement) && document.activeElement.dataset.k, L = R.len, W = L * U + P * 2;
    const top = o.arcs ? (o.strip ? 165 : 100) : o.strip ? 75 : 10, H = top + 105, X = v => P + v * U;
    let s = `<svg class="ruler" viewBox="0 0 ${W} ${H}" style="max-width:${W}px;min-width:${Math.min(W, L * 46)}px" role="group" aria-label="Ruler with marks ${R.marks.join(', ')}">
    <rect x="${P - 14}" y="${top}" width="${L * U + 28}" height="90" rx="7" fill="${o.fill || '#FFF0BC'}" stroke="#1F3F52" stroke-width="2.5"/>`;
    R.arcs.forEach(([a, b], i) => { const h = 18 + (b - a) * (65 / L), m = (X(a) + X(b)) / 2; s += `<path class="arc" pathLength="1" style="animation-delay:${i * .5}s" d="M${X(a)} ${top} Q${m} ${top - h * 2} ${X(b)} ${top}"/><text x="${m}" y="${top - h - 4}">${b - a}</text>` });
    if (o.add) for (let v = 1; v < L; v++)if (!R.marks.includes(v)) s += `<g class="slot" data-add="${v}" data-k="${v}" tabindex="0" role="button" aria-label="Add a mark at ${v}"><rect x="${X(v) - 22}" y="${top}" width="44" height="90" fill="transparent"/><circle cx="${X(v)}" cy="${top + 35}" r="9"/><text x="${X(v)}" y="${top + 75}" style="font-size:12px;opacity:.55">${v}</text></g>`;
    R.marks.forEach(v => { const d = o.drag && o.drag(v); s += `<g class="mk${R.sel.includes(v) ? ' sel' : ''}${d ? ' drag' : ''}" data-m="${v}" data-k="${v}" tabindex="0" role="button" aria-label="Mark ${v}${d ? ', use arrow keys to move' : ''}"><rect x="${X(v) - 22}" y="${top + 2}" width="44" height="86" rx="8"/><line x1="${X(v)}" y1="${top + 4}" x2="${X(v)}" y2="${top + 52}"/><text x="${X(v)}" y="${top + 75}">${v}</text></g>` });
    if (o.strip) s += `<g class="strip" tabindex="0" role="slider" data-k="s" aria-label="${o.strip} unit strip, use arrow keys" aria-valuemin="0" aria-valuemax="${L - o.strip}" aria-valuenow="${R.pos}" style="transform:translateX(${R.pos * U}px)"><rect x="${P}" y="15" width="${o.strip * U}" height="46" rx="4"/><text x="${P + o.strip * U / 2}" y="44">${o.strip} unit${o.strip > 1 ? 's' : ''}</text><path d="M${P} 8V${top + 4}M${P + o.strip * U} 8V${top + 4}" stroke="#1F3F52" stroke-width="2" stroke-dasharray="4"/></g>`;
    box.innerHTML = s + '</svg>';
    if (focus) { const f = $(`[data-k="${focus}"]`, box); f && f.focus({ preventScroll: true }) }
    $$('.strip,.drag', box).forEach(n => n.addEventListener('touchstart', e => e.preventDefault(), { passive: false }));
    if (o.strip) strip(U);
  };
  function strip(U) {
    const g = $('.strip', box), svg = $('svg', box), max = R.len - o.strip;
    const set = (p, done, dy = 0) => {
      p = Math.max(0, Math.min(max, p)); R.pos = p; g.style.transform = `translate(${p * U}px,${dy}px)`; g.setAttribute('aria-valuenow', p);
      if (done) { const fit = R.marks.includes(p) && R.marks.includes(p + o.strip); g.classList.toggle('fit', fit); o.onStrip && o.onStrip(p, fit) }
    };
    const unit = e => e.clientX * svg.viewBox.baseVal.width / svg.getBoundingClientRect().width / U;
    g.onpointerdown = e => {
      e.preventDefault(); g.setPointerCapture(e.pointerId); g.classList.add('live'); const off = unit(e) - R.pos, y0 = e.clientY;
      g.onpointermove = v => set(unit(v) - off, false, Math.max(-12, Math.min(40, v.clientY - y0)));
      g.onpointerup = g.onpointercancel = () => { g.onpointermove = null; g.classList.remove('live'); set(Math.round(R.pos), true) }
    };
    g.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); set(Math.round(R.pos) + d, true) } };
  }
  const move = (a, b) => { if (b < 1 || b >= R.len || R.marks.includes(b)) return; R.marks = R.marks.map(v => v == a ? b : v).sort((x, y) => x - y); R.sel = []; R.arcs = []; R.draw(); o.change && o.change(); const f = $(`[data-k="${b}"]`, box); f && f.focus({ preventScroll: true }) };
  const act = g => {
    if (g.dataset.add) { R.marks = [...R.marks, +g.dataset.add].sort((a, b) => a - b); R.arcs = []; R.draw(); o.change && o.change(); return }
    const v = +g.dataset.m;
    if (o.remove && v > 0 && v < R.len) { R.marks = R.marks.filter(m => m != v); R.arcs = []; R.draw(); o.change && o.change(); return }
    if (!o.pair) return;
    if (R.sel.includes(v)) R.sel = []; else R.sel.push(v);
    if (R.sel.length == 2) { const [a, b] = [...R.sel].sort((x, y) => x - y); R.arcs = [[a, b]]; R.sel = []; R.draw(); o.pair(a, b) } else { R.arcs = []; R.draw() }
  };
  let held = null, x0 = 0;
  box.onpointerdown = e => { const g = e.target.closest('.drag'); if (!g) return; held = +g.dataset.m; x0 = e.clientX; box.setPointerCapture(e.pointerId) };
  box.onpointerup = e => {
    if (held === null) return; const v = held, svg = $('svg', box), r = svg.getBoundingClientRect(); held = null;
    if (Math.abs(e.clientX - x0) < 8) { const g = $(`[data-m="${v}"]`, box); act(g) } else move(v, Math.round(((e.clientX - r.left) * svg.viewBox.baseVal.width / r.width - P) / U))
  };
  box.onpointercancel = () => held = null;
  box.onclick = e => { const g = e.target.closest('[data-m],[data-add]'); if (g && !g.classList.contains('drag')) act(g) };
  box.onkeydown = e => {
    const g = e.target.closest('[data-m],[data-add]'); if (!g) return;
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d && g.classList.contains('drag')) { e.preventDefault(); move(+g.dataset.m, +g.dataset.m + d) }
    else if (e.key == 'Enter' || e.key == ' ') { e.preventDefault(); act(g) }
  };
  R.draw(); return R;
}

/* Steps: each calls next() when solved. */
const quiz = (q, opts, ans, why, hint) => (h, next) => {
  h.append(el(`<b>${q}</b>`)); const w = el('', 'chips'), f = el('', 'fb'); h.append(w, f);
  opts.forEach((t, i) => btn(t, e => { if (i == ans) { say(f, 'Yes! ' + why, 'ok'); $$('button', w).forEach(b => b.disabled = true); e.target.classList.add('on'); next() } else say(f, 'Not yet. ' + hint, 'no') }, w));
};
const findPairs = (marks, text, tally) => (h, next) => {
  h.append(el(text)); const got = new Set(), all = pairs(marks), len = Math.max(...marks), f = el('', 'fb'), t = el('', 'chips');
  const show = () => { t.innerHTML = Array.from({ length: len }, (_, i) => { const p = all.filter(x => x[2] == i + 1 && got.has(x[0] + '-' + x[1])); return `<span class="chip ${p.length > 1 && tally ? 'rep' : p.length ? 'ok' : ''}">${i + 1}<br><small>${p.map(x => tally ? '|' : x[0] + ' to ' + x[1]).join(tally ? '' : ', ') || '–'}</small></span>` }).join('') };
  Ruler(h, {
    marks, arcs: 1, pair: (a, b) => {
      const k = a + '-' + b; if (got.has(k)) return say(f, `You already used ${a} and ${b}. Try another pair.`, 'no'); got.add(k); show();
      say(f, `${b} − ${a} = ${b - a}. Pairs found: ${got.size} of ${all.length}.`, 'ok'); if (got.size == all.length) { say(f, `All ${all.length} pairs checked!`, 'ok'); next() }
    }
  });
  say(f, 'Tap two marks. Tip: start at 0 and pair it with every mark to its right.'); h.append(f, t); show();
};
const design = (inner, text, done) => (h, next) => {
  h.append(el(text)); const f = el('', 'fb'); let ok = false;
  const R = Ruler(h, {
    marks: [0, 6], fill: '#D9ECF2', add: 1, remove: 1, drag: v => v > 0 && v < 6, change: () => {
      const d = pairs(R.marks).map(x => x[2]), n = new Set(d).size, n_in = R.marks.length - 2;
      say(f, `Marks ${R.marks.join(', ')}. Distances: ${d.join(', ')}. Different lengths: ${n}.`);
      if (!ok && n_in == inner && done(R.marks, d)) { ok = true; f.className = 'fb ok'; next() } else if (!ok && n_in == inner) { f.textContent += ' Not yet. Check each new position and try moving one mark.'; f.className = 'fb no' }
    }
  });
  say(f, 'Tap a dotted circle to add a mark. Tap the mark again to remove it, or drag it.'); h.append(f);
};
const fix = (h, next) => {
  h.append(el('Keep 0, 1 and 6. <b>Drag the mark at 3</b> to a new whole number so no distance repeats.')); const f = el('', 'fb'); let ok = false;
  const R = Ruler(h, {
    marks: [0, 1, 3, 6], fill: '#FCE0E5', drag: v => !ok && v != 0 && v != 1 && v != 6, change: () => {
      const d = pairs(R.marks).map(x => x[2]);
      if (new Set(d).size == 6) { ok = true; R.draw(); say(f, 'Repaired! 0, 1, 4, 6 gives all six lengths once.', 'ok'); next() } else say(f, `Distances ${d.join(', ')} still have a repeat. Try another place.`, 'no')
    }
  });
  say(f, 'Drag the mark, or select it and use the arrow keys.'); h.append(f);
};
const slide = (h, next) => {
  h.append(el('Drag the pink strip along ruler A until <b>both ends meet a mark</b>.')); const f = el('', 'fb');
  Ruler(h, { marks: RU.A, strip: 2, onStrip: (p, fit) => { if (fit) { say(f, 'It fits from 1 to 3. 3 − 1 = 2. You did not need to start at 0!', 'ok'); next && next() } else say(f, `The ends are at ${p} and ${p + 2}. Slide until both are on marks.`, 'no') } });
  say(f, 'Try starting somewhere other than zero.'); h.append(f);
};
const write = (label) => (h, next) => {
  h.append(el(`<b>${label}</b>`)); const t = document.createElement('textarea'); t.setAttribute('aria-label', label); h.append(t);
  const f = el('', 'fb'); btn('I have written it', () => { if (t.value.trim().length < 10) return say(f, 'Write a full sentence first.', 'no'); say(f, 'Now ask your partner to test your rule.', 'ok'); next() }, h); h.append(f)
};

/* Sequence: show one step at a time. */
function seq(h, steps, done) {
  let i = 0; const run = () => { const s = el('', 'view'); h.append(s); let solved = false; steps[i](s, () => { if (solved) return; solved = true; i++; if (i < steps.length) btn('Next stage', e => { e.target.remove(); run() }, s); else done() }) }; run();
}
/* Picker: a row of locked or open activities. */
function picker(h, title, list, locked) {
  h.append(el(`<h2>${title}</h2>`)); const nav = el('', 'chips'), body = el('', 'box'), done = new Set(), panels = []; h.append(nav, body);
  const open = i => {
    $$('button', nav).forEach((b, j) => b.classList.toggle('on', i == j)); panels.forEach((p, j) => p && (p.hidden = i != j));
    if (!panels[i]) {
      const p = panels[i] = el(`<h2>${list[i][0]}</h2>`); body.append(p); seq(p, list[i][1], () => {
        done.add(i); const b = $$('button', nav); b[i].textContent = `${i + 1} ✓`; if (b[i + 1]) b[i + 1].disabled = false; p.append(el('Well done!', 'hand')); const word = locked ? 'mission' : 'puzzle';
        if (i < list.length - 1) btn('Next ' + word, () => { open(i + 1); h.scrollIntoView() }, p); else if (locked) btn('Go to Puzzles & Practice', () => go('practice'), p)
      })
    }
  };
  list.forEach((_, i) => btn(i + 1, () => open(i), nav).disabled = locked && i > 0); open(0);
}

const predict = (h, next) => {
  h.append(el('<b>Predict first: which length do you think will be tricky?</b>')); const w = el('', 'chips'), f = el('', 'fb'); h.append(w, f);
  [1, 2, 3, 4, 5, 6].forEach(n => btn(n, e => { $$('button', w).forEach(b => b.classList.toggle('on', b == e.target)); say(f, `You picked ${n}. Now test it!`, 'ok'); next() }, w))
};
const MISSIONS = [
  ['Where is the missing 2?', [slide, findPairs(RU.A, 'Now find every length on ruler A. Use each pair just once.'), quiz('How many different lengths did you find?', ['2', '3', '4'], 1, 'They are 1, 2 and 3.', 'Count the filled boxes.')]],
  ['Four marks, six lengths?', [predict, findPairs(RU.B, 'Find a pair on ruler B for every length from 1 to 6.'), quiz('Which lengths could you measure from zero?', ['1, 4 and 6', '2, 3 and 5', 'All six'], 0, '2, 3 and 5 need a different start.', 'Look at the pairs that begin with 0.'), quiz('How did you find the 5-unit gap?', ['From 0 to 4', 'From 1 to 6', 'From 4 to 6'], 1, '6 − 1 = 5.', 'Subtract the smaller mark from the larger one.')]],
  ['Which length repeats?', [quiz('Someone moved a mark on ruler B. It now reads 0, 1, 3, 6. Which distance appears twice?', ['2', '3', '5'], 1, '0 to 3 and 3 to 6 are both 3.', 'List the gaps from 0, then from 1, then from 3.'), fix, quiz('The three distances using the moved mark were 3, 2, 3. What are they now?', ['4, 3, 2', '3, 3, 2', '4, 2, 3'], 0, 'One moved mark changed three distances.', 'Measure from 0, from 1 and to 6.')]],
  ['A ruler with a gap', [quiz('Ruler C has five marks. How many pairs can you make?', ['8', '10', '11'], 1, '4 + 3 + 2 + 1 = 10.', 'Add 4 + 3 + 2 + 1.'), findPairs(RU.C, 'Find all the distances. Each one crosses off a length from 1 to 11.'), quiz('Which length is left over?', ['6', '9', '10'], 2, 'No pair measures 10.', 'Find the box that is still empty.'), quiz('What is ruler C?', ['A perfect Golomb ruler', 'A Golomb ruler, but not perfect', 'Not a Golomb ruler'], 1, 'No distance repeats, but 10 is missing.', 'Check for repeats and for gaps separately.')]],
  ['Turn it end for end', [design(2, 'Turn ruler B (0, 1, 4, 6) halfway round, so its 6 sits at the left. <b>Copy the turned marks</b> onto the blank strip.', m => m.join() == '0,2,5,6'), findPairs([0, 2, 5, 6], 'Now find each length on your turned ruler.'), quiz('Why does turning the ruler keep the distances the same?', ['The marks stay just as far from each other', 'The numbers on the marks never change', 'The ruler gets longer'], 0, 'Turning moves the marks together, so the gaps stay.', 'Think about the paper: does any gap stretch?')]]];

const PUZZLES = [
  ['Could three marks be enough?', [design(1, 'Keep 0 and 6. <b>Add one mark</b> and count the different lengths.', () => true), quiz('What is the most different lengths three marks can make?', ['3', '4', '6'], 0, 'Three marks make only 2 + 1 = 3 pairs.', 'Count the pairs.'), design(2, 'Now use <b>two inside marks</b>. Measure all six lengths, each exactly once.', (m, d) => new Set(d).size == 6), quiz('Is four the fewest number of marks for six lengths?', ['Yes, three marks give only 3 pairs', 'No, three marks can work'], 0, 'Only 0, 1, 4, 6 and its turned twin 0, 2, 5, 6 work with four.', 'Six lengths need at least six pairs.')]],
  ['Think like a computer', [quiz('You check the ruler using a list of mark positions. Which detail can you leave out?', ['The colour of the paper', 'Where the marks are', 'The last mark'], 0, 'Colour does not change any distance.', 'Which one never changes a gap?'), quiz('What must you check before you say a ruler passes as a Golomb ruler?', ['Only the pairs from 0', 'Every pair, with no repeats', 'Only the longest pair'], 1, 'One repeat is enough to rule it out.', 'A repeat could hide in any pair.'), write('Write a rule your partner can test.')]],
  ['Every length, but how often?', [findPairs(RU.D, 'Ruler D: tap every pair. Each one adds a tally under its distance.', true), quiz('Which distances appear more than once?', ['1, 2, 3, 5, 7', '1, 4, 6, 8', '2, 5, 10'], 0, 'Each of these has two tallies.', 'Look for two tallies.'), quiz('Your partner says: “I can measure all ten lengths, so this is a perfect Golomb ruler.” What is right?', ['Both parts', 'All ten can be measured, but it is not a Golomb ruler', 'Neither part'], 1, 'Repeats rule it out.', 'A Golomb ruler has no repeats.')]],
  ['One last puzzle', [findPairs([0, 1, 4, 9, 11], 'Make the distance list for 0, 1, 4, 9, 11.'), quiz('Is there a repeat?', ['Yes', 'No'], 1, 'All ten distances are different.', 'Check the boxes: does any hold two pairs?'), quiz('Which length from 1 to 11 is missing?', ['6', '8', '10'], 0, 'So it is a Golomb ruler, but not perfect.', 'Find the empty box.')]]];

function learn(h) {
  h.append(el('<h2>Learn</h2>')); const body = el('', 'box'), nav = el('', 'center'); h.append(body, nav); let i = 0;
  const arcs = (t, m, a) => b => { b.append(el(t)); const R = Ruler(b, { marks: m, arcs: 1 }); R.arcs = a; R.draw(); btn('Play again', () => R.draw(), b) };
  const S = [slide,
    arcs('<h2>How far apart?</h2>Subtract the smaller mark from the larger mark. Here 6 − 4 = 2.', RU.B, [[4, 6]]),
    arcs('<h2>Check every pair</h2>Start at 0 and pair it with every mark to its right.', RU.B, [[0, 1], [0, 4], [0, 6]]),
    arcs('<h2>Move one mark along</h2>From 1 we get 3 and 5.', RU.B, [[1, 4], [1, 6]]),
    arcs('<h2>The last pair</h2>From 4 we get 2. That is 3 + 2 + 1 = 6 pairs, with lengths 1, 2, 3, 4, 5 and 6.', RU.B, [[4, 6]]),
    b => b.append(el('<h2>Golomb ruler</h2><p>A Golomb ruler is a ruler with marks placed in such a way that the distance between any two pairs of marks is always different.</p><h2>Perfect Golomb ruler</h2><p>A perfect Golomb ruler is one in which every whole-number distance, from 1 up to the ruler\'s full length, can be measured.</p>')),
    b => { b.append(el('<h2>Look back at ruler A</h2>')); Ruler(b, { marks: RU.A, arcs: 1, pair: () => { } }); quiz('Is ruler A perfect too? Tap pairs of marks to prove it.', ['Yes', 'No'], 0, '0 to 1 is 1, 1 to 3 is 2, and 0 to 3 is 3.', 'Can you measure 1, 2 and 3?')(b, () => { }) },
    b => b.append(el('<h2>Think like a computer</h2><p><b>Decomposition:</b> check one starting mark at a time, looking only to the right.</p><p><b>Pattern:</b> each new mark makes one pair with every earlier mark.</p><p><b>Algorithm:</b> subtract, then tick the length. A second tick means a repeat.</p>'))];
  const show = () => { body.innerHTML = ''; const s = el('', 'view'); body.append(s); S[i](s); nav.innerHTML = ''; btn('Back', () => { i--; show() }, nav).disabled = !i; nav.append(`Step ${i + 1} of ${S.length}`); btn(i < S.length - 1 ? 'Next' : 'Go to the Lab', () => { if (i < S.length - 1) { i++; show() } else go('lab') }, nav) }; show();
}

const MM = 11.35; // one unit on paper, same as the printed ruler kit
function printRuler(marks, len, strip) {
  let out = `<h2>My ruler: ${len} units</h2><p>Print at 100%. Cut out. Tape long pieces where the end numbers match.</p>`;
  const piece = (a, b, isStrip) => {
    const w = (b - a) * MM, x = v => 3 + (v - a) * MM;
    let s = `<svg width="${w + 6}mm" height="${isStrip ? 14 : 22}mm" viewBox="0 0 ${w + 6} ${isStrip ? 14 : 22}">`;
    if (isStrip) return s + `<rect x="3" y="1" width="${w}" height="12" fill="#E5788B" stroke="#1F3F52" stroke-width=".3"/><text x="${3 + w / 2}" y="8.5">${a ? 'continued' : strip + ' units'}</text></svg>`;
    s += `<rect x=".3" y=".3" width="${w + 5.4}" height="21" fill="#FFF0BC" stroke="#1F3F52" stroke-width=".5"/>`;
    [...new Set([a, ...marks.filter(v => v > a && v < b), b])].forEach(v => { s += marks.includes(v) ? `<path d="M${x(v)} 1V12" stroke="#1F3F52" stroke-width=".6"/><text x="${x(v)}" y="18">${v}</text>` : `<text x="${x(v)}" y="18" opacity=".4">(${v})</text>` });
    return s + '</svg>'
  };
  for (let a = 0; a < len; a += 15)out += '<div>' + piece(a, Math.min(len, a + 15)) + '</div>';
  out += '<p>My measuring strip</p>';
  for (let a = 0; a < strip; a += 15)out += '<div>' + piece(a, Math.min(strip, a + 15), true) + '</div>';
  $('#print').innerHTML = out; window.print();
}
function lab(h) {
  h.append(el('<h2>Try It Lab: the Ruler Workbench</h2><p>Pick a ruler or build your own. Choose a strip size, then drag it onto the ruler.</p>'));
  const pick = el('', 'chips'), own = el('<label>Ruler length <input id="len" type="number" min="2" max="100" value="12"></label>', 'center'), size = el('<label>Strip size <input id="size" type="number" min="1" value="2"></label>', 'center'), body = el('', 'box'), tools = el('', 'center'), f = el('', 'fb'), t = el('', 'chips');
  h.append(pick, own, size, body); let R, o, kind; const sz = $('input', size), ln = $('input', own);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v) || a));
  const table = () => {
    const p = pairs(R.marks); t.innerHTML = Array.from({ length: R.len }, (_, i) => { const n = p.filter(x => x[2] == i + 1).length; return `<span class="chip ${n > 1 ? 'rep' : n ? 'ok' : ''}">${i + 1}<br><small>${n > 1 ? n + ' times' : n ? 'once' : 'missing'}</small></span>` }).join('');
    const g = new Set(p.map(x => x[2])).size == p.length; say(f, `Marks ${R.marks.join(', ')}. ${!g ? 'A distance repeats, so this is not a Golomb ruler.' : p.length == R.len ? 'Perfect Golomb ruler!' : 'Golomb ruler, but some lengths are missing.'}`, g ? 'ok' : 'no')
  };
  const load = (k, marks) => {
    kind = k; body.innerHTML = ''; const c = k == 'Custom'; own.hidden = !c;
    const len = c ? clamp(ln.value, 2, 100) : Math.max(...RU[k]); ln.value = c ? len : ln.value; sz.max = len; sz.value = clamp(sz.value, 1, len);
    o = {
      marks: c ? [0, ...(marks || []).filter(v => v > 0 && v < len), len] : RU[k], strip: +sz.value, arcs: 1, fill: c ? '#D9ECF2' : '', add: c, remove: c, drag: c && (v => v > 0 && v < len), change: table, pair: (a, b) => say(f, `${b} − ${a} = ${b - a}`, 'ok'),
      onStrip: (p, fit) => say(f, fit ? `The strip fits: ${p + o.strip} − ${p} = ${o.strip}.` : `Ends are at ${p} and ${p + o.strip}. Both must meet marks.`, fit ? 'ok' : 'no')
    };
    R = Ruler(body, o); body.append(tools, f, t); table(); $$('button', pick).forEach(b => b.classList.toggle('on', b.textContent.endsWith(k)))
  };
  ['A', 'B', 'C', 'D', 'Custom'].forEach(k => btn(k == 'Custom' ? k : 'Ruler ' + k, () => load(k), pick));
  ln.onchange = () => load('Custom', R.marks);
  sz.onchange = () => { o.strip = +(sz.value = clamp(sz.value, 1, R.len)); R.pos = Math.min(R.pos, R.len - o.strip); R.draw() };
  btn('Check every pair', () => { R.arcs = pairs(R.marks); R.draw(); table() }, tools);
  btn('Turn end for end', () => { R.marks = R.marks.map(v => R.len - v).reverse(); R.arcs = []; R.draw(); table() }, tools);
  btn('Print this ruler', () => printRuler(R.marks, R.len, o.strip), tools);
  load('A');
}

const Q = [ // question, options, answer, hint, why
  ['Which two marks on ruler A (0, 1, 3) measure 2?', ['0 and 1', '1 and 3', '0 and 3'], 1, 'You do not have to start at 0.', '3 − 1 = 2.'],
  ['On ruler B (0, 1, 4, 6), which pair measures 5?', ['0 and 4', '1 and 6', '4 and 6'], 1, 'Subtract smaller from larger.', '6 − 1 = 5.'],
  ['How many pairs do four marks make?', ['4', '6', '8'], 1, 'Add 3 + 2 + 1.', '3 + 2 + 1 = 6.'],
  ['In a Golomb ruler, the distances between pairs of marks are…', ['all different', 'all equal', 'all even'], 0, 'Think about repeats.', 'No distance appears twice.'],
  ['Which distance repeats on 0, 1, 3, 6?', ['1', '2', '3'], 2, 'Try 0 to 3 and 3 to 6.', 'Both are 3.'],
  ['Where should the mark at 3 move to repair it?', ['2', '4', '5'], 1, 'Test all six pairs.', '0, 1, 4, 6 has no repeat.'],
  ['Which length can ruler C (0, 2, 7, 8, 11) not measure?', ['4', '9', '10'], 2, 'Ten pairs cannot fill eleven lengths.', '10 is missing.'],
  ['Ruler B turned end for end has marks at…', ['0, 2, 5, 6', '0, 1, 4, 6', '0, 3, 5, 6'], 0, 'Take each mark away from 6.', '6 − 6, 6 − 4, 6 − 1, 6 − 0.'],
  ['You add a sixth mark to a five-mark ruler. How many new pairs appear?', ['1', '5', '6'], 1, 'The new mark pairs with every earlier mark.', 'There are five earlier marks.'],
  ['Ruler D measures every length from 1 to 10. Is it a perfect Golomb ruler?', ['Yes', 'No, some distances repeat'], 1, 'A Golomb ruler has no repeats.', '1, 2, 3, 5 and 7 appear twice.']];
function practice(h) {
  h.append(el('<h2>Practice</h2>')); const b = el('', 'box'); h.append(b); let i = 0, score = 0;
  const show = () => {
    b.innerHTML = ''; if (i == Q.length) { b.append(el(`<h2>Your score: ${score} out of ${Q.length}</h2><p class="hand">${score > 7 ? 'Super ruler detective!' : 'Good work. Try again to beat your score.'}</p>`, 'center view')); btn('Try again', () => { i = score = 0; show() }, b); return }
    const [q, o, a, hint, why] = Q[i], w = el('', 'chips'), f = el('', 'fb'); let first = true; b.append(el(`Question ${i + 1} of ${Q.length}. Score ${score}<p><b>${q}</b></p>`), w, f);
    o.forEach((t, j) => btn(t, e => { if (j == a) { if (first) score++; say(f, 'Correct! ' + why, 'ok'); $$('button', w).forEach(x => x.disabled = true); e.target.classList.add('on'); btn('Next', () => { i++; show() }, b).focus() } else { first = false; say(f, 'Not yet. ' + hint, 'no') } }, w));
    btn('Hint', () => say(f, hint), b)
  }; show();
}

function downloads(h) {
  h.append(el('<h2>Downloads</h2><p>Printed rulers and templates. Print at 100% so the lengths stay true.</p><a class="btn" href="golomb-ruler-kit.pdf" download>Ruler kit</a><a class="btn" href="golomb-ruler-templates.pdf" download>Fill-in templates</a>', 'panel'));
}
function both(h) {
  const nav = el('', 'chips'), a = el(''), b = el(''); h.append(nav, a, b); picker(a, 'Puzzles', PUZZLES); practice(b);
  const show = i => { a.hidden = i != 0; b.hidden = i != 1; $$('button', nav).forEach((x, j) => x.classList.toggle('on', i == j)) };
  btn('Puzzles', () => show(0), nav); btn('10 questions', () => show(1), nav); show(0);
}
function home(h) {
  h.append(el('<p class="hand">The 2 has rubbed off your ruler…</p><h1>Golomb\'s Ruler</h1><p>Can you still measure a strip that is exactly two units long?</p>', 'center'));
  const b = el('', 'box'); h.append(b); slide(b); const c = el('', 'center'); h.append(c); btn('Start', () => go('learn'), c).classList.add('on');
}

const V = { home: ['Home', 'M3 11l9-8 9 8v10H3z', home], learn: ['Learn', 'M4 4h13v16H4zM8 8h5', learn], lab: ['Try It Lab', 'M3 8h18v8H3zM7 8v4M12 8v4M17 8v4', lab], missions: ['Missions', 'M5 21V4h13l-3 4 3 4H5', h => picker(h, 'Missions', MISSIONS, true)], practice: ['Puzzles & Practice', 'M4 12l5 5L20 6', both], downloads: ['Downloads', 'M12 3v12M7 10l5 5 5-5M4 21h16', downloads] };
const made = {};
function go(k) {
  if (!made[k]) { made[k] = el('', 'view'); $('main').append(made[k]); V[k][2](made[k]) }
  for (const n in made) made[n].hidden = n != k;
  $$('.tab').forEach(t => t.dataset.go == k ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current'));
  scrollTo(0, 0);
}
$('nav').innerHTML = Object.entries(V).map(([k, v]) => `<button class="tab" data-go="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${v[1]}"/></svg>${v[0]}</button>`).join('');
$$('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
go('home');