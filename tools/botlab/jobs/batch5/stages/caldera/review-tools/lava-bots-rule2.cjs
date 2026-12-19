// [b5-bluestone] JOB-39c helper (Mac mini): a second patch on the TEMP COPY made by lava-bots-rule.cjs — ruling 1 as the
// lead corrected it (Highmark lead notes, Fix round A4 item 4, head f5650561): an escape death is a lava death, between a
// rise's warning and its end, of a bot that was on a floor this rise covers at or after the warning and has NOT since
// stood 0.5 s on a floor the rise does not cover (the flag does not matter); every other lava death is a fight death.
// Tracked per frame: the last covered-floor contact in the window (in the lava region, static, below HIGH - 0.02 — as
// lava-bots-rule.cjs's cov), the current dry spell (grounded on static floor the rise does not cover; airborne or on a
// rider ends it), and the longest dry spell since that contact. Each death gains rule2 (escape by the corrected ruling)
// and dryMax (s); the scenario lines gain ruleEscapeDeaths2 / onLine2 (dryMax 0.3..0.7 s); shelfsp's line gains
// escapeDeathsByRule2, fightDeathsByRule2, onLine2, a compact list of every death, and up to 3 deaths with trails.
// Usage: node lava-bots-rule2.cjs <copy already patched by lava-bots-rule.cjs>   (exit 1 if an anchor is missing)
const fs = require('fs');
const f = process.argv[2];
let s = fs.readFileSync(f, 'utf8');
const put = (a, b, before) => { const n = s.split(a).length - 1; if (n !== 1) { console.error(`lava-bots-rule2: anchor found ${n} times: ${a.slice(0, 80)}`); process.exit(1); } s = s.replace(a, before ? b + a : a + b); };
put('    const cov = crew.map(() => null), escSp = crew.map(() => 0), spOn = crew.map(() => null);   // [temp copy]\n',
  '    const wetW = crew.map(() => null), dryA = crew.map(() => null), dryMax = crew.map(() => 0);   // [temp copy] ruling 1 as corrected (Fix round A4 item 4)\n');
put('        const wr = b.weaponRunner, gb = b.ground?.block >= 0 ? lvl.blocks[b.ground.block] : null;\n',
  `        { const W2 = winAt(Lv.clock.t), t2 = Lv.clock.t;   // [temp copy] ruling 1 as corrected: covered contact / dry spells
          if (!b.grounded) dryA[k] = null;
          else { const gb4 = b.ground?.block >= 0 ? lvl.blocks[b.ground.block] : null, gy4 = lvl.groundHeight(b.pos.x, b.pos.z, b.pos.y + 0.3), dyn = !!(gb4 && gb4.dynamic);
            const covd = !dyn && W.inRegion(b.pos.x, b.pos.z) && gy4 > -Infinity && gy4 < Lv.sched.high - 0.02;
            if (covd && W2.w) { wetW[k] = W2.w[0]; dryA[k] = null; dryMax[k] = 0; }
            else if (covd || dyn) dryA[k] = null;
            else { if (dryA[k] == null) dryA[k] = t2; dryMax[k] = Math.max(dryMax[k], t2 - dryA[k]); } } }
`, true);
put('escEver: escAt[k] > -9, ', 'rule2: !!(W1.w && wetW[k] === W1.w[0] && dryMax[k] < 0.5), dryMax: r2(dryMax[k]), ', true);
put('ruleEscapeDeaths: all.filter((d) => d.rule || d.esc).length, ', 'ruleEscapeDeaths2: all.filter((d) => d.rule2).length, onLine2: all.filter((d) => d.win && d.win.w && d.dryMax >= 0.3 && d.dryMax < 0.7).length, ', true);
put('escapeDeathsByRule: rule.length, ', 'escapeDeathsByRule2: all.filter((d) => d.rule2).length, fightDeathsByRule2: all.filter((d) => !d.rule2).length, onLine2: all.filter((d) => d.win && d.win.w && d.dryMax >= 0.3 && d.dryMax < 0.7).length, list2: all.map((d) => [d.trial, d.who, d.t, d.rule2 ? "escape" : "fight", d.dryMax, d.sp || "-", d.at]), ', true);
{ const a = 'deaths: (rule.length ? rule : all).slice(0, 2)'; if (s.split(a).length !== 2) { console.error('lava-bots-rule2: no shelfsp deaths list'); process.exit(1); } s = s.replace(a, 'deaths: [...all.filter((d) => d.rule2), ...all.filter((d) => !d.rule2)].slice(0, 3)'); }
fs.writeFileSync(f, s);
console.log('lava-bots-rule2: patched ' + f);
