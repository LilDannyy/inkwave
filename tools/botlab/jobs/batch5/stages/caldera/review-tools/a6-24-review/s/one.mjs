// one.mjs: SCENE='<json of one scene as boss-push leap names it, full precision>' HZ=: that leap frame by frame under trace.mjs (SCRIPT=./one.mjs)
import { run, B, r } from './lab.mjs';
const o = JSON.parse(process.env.SCENE), hz = +(process.env.HZ || 60); B.bt = 100; B._pushN = B._heldN = 0;
for (const push of ['on', 'off']) { const q = run({ hz, boss: o.boss, at: o.at, yaw: o.dir, pitch: o.pitch, mot: { v: o.mot[0], w: o.mot[1] }, weapon: 'mitts', T: o.hold + 2.3, offAt: push === 'on' ? undefined : o.hold - 1e-6, drive: (it, t) => { if (t < o.hold && o.stick) it.move.set(o.stick[0], 0, o.stick[1]); it.fire = t > 0.03 && t < o.hold; it.jump = t > 0.06 && t < o.hold; } }); console.log('push', push, 'lava', q.lava, 'end', q.end, 'hand', q.hand); }
process.exit(0);
