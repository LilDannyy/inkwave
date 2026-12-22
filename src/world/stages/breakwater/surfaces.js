// Salt spray bleaches the enamel on the exposed decks. Steel shows through
// along raised edges and rust collects around the recessed hardware.
export const SURF = { plate: 73, tread: 74, casing: 75 };

const steel = {
  tint: true, mask: true, alpha: false, detail: 0.55, mode: 1, sym: 3,
  hr: [-0.009, 0.006], ao: 0.48,
  prep: `f[0] = FB(uv, ivec2(3), 4, 0.55, 7301u);
    f[1] = FB(uv, ivec2(15), 3, 0.5, 7303u);
    f[2] = FB(uv, ivec2(110), 2, 0.5, 7307u);
    f[3] = FB(uv, ivec2(43, 6), 3, 0.5, 7311u);`,
};

const plate = {
  ...steel, scale: 3.6,
  surf: /* glsl */`
  // Staggered deck plates. A welded lip and two rows of recessed fixings
  // straddle the long joint. The circular inserts sit flush with the deck.
  float row = floor(P.y / 1.2);
  vec2 q = vec2(P.x + row * 0.6, P.y);
  vec2 d = vec2(jd(q.x, 1.8), jd(q.y, 1.2));
  float e = min(d.x, d.y);
  float joint = 1.0 - aa(0.010, e);
  float weld = 1.0 - smoothstep(0.006, 0.019, abs(e - 0.028));
  float r = length(vec2(jd(q.x - 0.225, 0.45), d.y - 0.085));
  float head = 1.0 - aa(0.021, r);
  float ring = 1.0 - aa(0.035, r);
  float oxide = smoothstep(0.19, 0.56, n[1] + 0.18 * n[2] + 0.18 * n[0])
    * (1.0 - smoothstep(0.025, 0.18, min(e, r))) * (1.0 - ring);
  float panel = hf(wrp(ivec2(floor(q / vec2(1.8, 1.2))), ivec2(2,3)), 7321u);
  float gloss = smoothstep(-0.25, 0.45, n[0] + 0.2 * n[3]);
  float rim = weld * (0.44 + 0.21 * n[2]);
  float mask = max(max(joint, ring), max(rim, oxide));
  vec3 trim = mix(lin(vec3(0.14,0.18,0.22)), lin(vec3(0.71,0.75,0.76)), max(weld, head));
  trim = mix(trim, lin(vec3(0.60,0.32,0.17)), oxide);
  s.alb = trim * mask;
  s.a = (1.0 - mask) * (0.71 + 0.19 * panel + 0.09 * n[0] + 0.07 * n[1] + 0.06 * n[2]);
  s.h = -0.007 * joint + 0.0023 * weld - 0.004 * ring + 0.006 * head + 0.00045 * n[2];
  s.cav = 1.0 - 0.33 * joint - 0.29 * (ring - head);
  s.rough = 0.69 - 0.26 * gloss + 0.12 * oxide - 0.18 * head;
  s.metal = 0.13 + 0.59 * max(rim, head);`,
};

const tread = {
  ...steel, scale: 1.92, sym: 7,
  surf: /* glsl */`
  // Raised pairs of lozenges alternate across the service walks.
  vec2 cell = floor(P / 0.16);
  vec2 q = mod(P, 0.16) - 0.08;
  q.x *= 2.0 * mod(cell.x + cell.y, 2.0) - 1.0;
  vec2 p = vec2(q.x + q.y, q.x - q.y) * 0.707107;
  float lug = 1.0 - smoothstep(-0.002, 0.006, sdRB(vec2(p.x, abs(p.y)-0.021), vec2(0.063,0.010),0.009));
  float border = min(jd(P.x,1.92), jd(P.y,1.92));
  float joint = 1.0 - aa(0.009, border);
  float lip = 1.0 - aa(0.045, border);
  float wear = lug * smoothstep(-0.36,0.32,n[0] + 0.32*n[2]) * (1.0-lip);
  s.a = (0.71 + 0.07*n[1] + 0.08*n[2] - 0.12*lip) * (1.0-wear) * (1.0-joint);
  s.alb = lin(vec3(0.70,0.73,0.75)) * wear + vec3(0.04) * joint;
  s.h = 0.004*lug*(1.0-lip) - 0.007*joint + 0.0004*n[2];
  s.rough = 0.74 - 0.38 * wear;
  s.metal = 0.16 + 0.63 * wear;`,
};

const casing = {
  ...steel, scale: 2.4, sym: 0,
  surf: /* glsl */`
  // Enamel access panels with pressed corners and runoff below the screws.
  vec2 q = mod(P, 1.2) - 0.6;
  float edge = -sdRB(q, vec2(0.6), 0.04);
  float seam = 1.0 - aa(0.01, edge);
  float recess = 1.0 - smoothstep(-0.012,0.012,sdRB(q,vec2(0.46,0.48),0.07));
  float ridge = 1.0 - aa(0.009, abs(edge-0.052));
  vec2 pin = abs(q) - 0.516;
  float screw = 1.0 - aa(0.026, length(pin));
  float drain = (1.0 - smoothstep(0.005,0.058,abs(pin.x))) * smoothstep(0.16,0.51,q.y);
  float rust = clamp(drain * (0.45 + 0.6*n[3]) + ridge*smoothstep(0.08,0.4,n[1]),0.0,1.0);
  s.a = (0.82 + 0.045*n[0] + 0.05*n[3] - 0.11*recess - 0.14*ridge)
    * (1.0-seam)*(1.0-screw)*(1.0-rust);
  s.alb = mix(lin(vec3(0.55,0.26,0.13))*rust,vec3(0.36),screw) + vec3(0.025)*seam;
  s.h = -0.007*seam - 0.004*recess + 0.0015*ridge + 0.004*screw + 0.00022*n[2];
  s.rough = 0.47 + 0.18*rust + 0.11*n[0];
  s.metal = 0.08 + 0.68*screw;`,
};

export const SURFACES = [
  { slot: SURF.plate, name: 'plate', mat: plate, onWall: SURF.casing },
  { slot: SURF.tread, name: 'tread', mat: tread, onWall: SURF.casing },
  { slot: SURF.casing, name: 'casing', mat: casing, onTop: SURF.plate },
];
