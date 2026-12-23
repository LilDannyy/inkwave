// an idle kid put down where the stopped one stands, the boss moving on as in the scene: how long is IT deep?
import { run, r } from './lib.mjs';
const T = [['5025: the end of its dash', [-9.95, -6.68], [-9.133, -3.708, 2.62], 0, 1.75], ['5025: frame 24', [-10.05, -7.26], [-9.133, -3.708, 2.82], 0, 1.75], ['5025: at the start, no press', [-11.136, -5.995], [-9.133, -3.708, 2.118], 0, 1.75], ['6622: never pressed', [-11.548, -31.452], [-13.187, -26.392, 2.919], 3.8, 0], ['6622: where it was held', [-11.38, -31.24], [-12.97, -27.34, 2.92], 3.8, 0]];
for (const [n, at, boss, v, w] of T) for (const hz of [30, 60, 144]) { const q = run({ hz, T: 2.2, boss, mot: { v, w }, bodies: [{ at }] })[0]; console.log(n, hz + 'Hz idle: longest over 0.3 m deep', r(q.maxRun), 'deepest', r(q.maxD), 'lava', q.lava, q.end); }
process.exit(0);
