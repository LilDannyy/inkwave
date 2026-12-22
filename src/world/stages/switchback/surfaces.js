// The old court has been resurfaced several times. Its soft, patchy finish
// contrasts with the long folded metal sheets and the dry walkway above it.
export const SURF = { court: 79, walkway: 80, cladding: 81 };

const court = {
  scale: 4.8, detail: 0.65, tint: true, mask: true, alpha: false,
  mode: 2, sym: 7, hr: [-0.005, 0.002], ao: 0.34,
  prep: `f[0] = FB(uv, ivec2(3), 4, 0.58, 7901u);
    f[1] = FB(uv, ivec2(19), 3, 0.54, 7903u);
    f[2] = FB(uv, ivec2(113), 2, 0.5, 7907u);
    w[0] = WO(uv, ivec2(138), 1.0, 7911u);
    w[1] = WO(uv, ivec2(4), 0.85, 7919u);`,
  surf: /* glsl */`
  // Stone chips, rubber crumbs and runs of bitumen along old cracks.
  // Cell-pair selection keeps the repair on both sides of the joint.
  float grit = smoothstep(0.11,0.35,c[0].y-c[0].x);
  float chip = grit * smoothstep(0.68,0.85,c[0].z);
  float gum = grit * (1.0-smoothstep(0.12,0.25,c[0].z));
  float repair = step(0.58,fract((c[1].z+c[1].w)*21.0));
  float edge = (c[1].y-c[1].x)*0.60;
  float tar = (1.0-aa(0.016+0.008*n[1],edge))*repair*smoothstep(-0.28,0.2,n[0]);
  float wash = smoothstep(-0.35,0.48,n[0]+0.19*n[1]);
  float tone = 0.63+0.20*wash+0.09*n[1]+0.12*n[2]-0.24*gum;
  s.a = tone*(1.0-tar)*(1.0-chip*0.24);
  s.alb = mix(lin(vec3(0.82,0.79,0.73))*chip*0.24,lin(vec3(0.26,0.26,0.29)),tar);
  s.h = 0.0007*n[2]+0.0008*grit-0.002*tar;
  s.rough = 0.86-0.15*wash-0.28*tar+0.06*n[1];`,
};

const walkway = {
  scale: 2.8, detail: 0.5, tint: true, mask: true, alpha: false,
  mode: 1, sym: 3, hr: [-0.009, 0.004], ao: 0.38,
  prep: `f[0] = FB(uv,ivec2(3),4,0.53,8009u);
    f[1] = FB(uv,ivec2(12),3,0.53,8011u);
    f[2] = FB(uv,ivec2(88),2,0.5,8017u);`,
  surf: /* glsl */`
  // Moulded resin panels with fine dimples, rows of drain slots and
  // stainless edge strips. The existing wayfinding paint goes on last.
  vec2 d = vec2(jd(P.x,1.4),jd(P.y,0.7));
  float gap = 1.0-aa(0.008,min(d.x,d.y));
  float strip = 1.0-aa(0.046,d.x);
  float slot = 1.0-aa(0.0,sdRB(vec2(d.x-0.092,jd(P.y-0.07,0.14)),vec2(0.016,0.039),0.014));
  float dotR = length(mod(P,0.07)-0.035);
  float bump = (1.0-smoothstep(0.009,0.019,dotR))*smoothstep(0.13,0.15,d.x);
  float wear = smoothstep(-0.20,0.42,n[0]+n[1]*0.31);
  float tone = 0.78 + 0.09*n[1] + 0.056*n[2] - 0.16*bump*(1.0-wear) - 0.1*wear;
  s.a = tone*(1.0-max(strip,max(gap,slot)));
  s.alb = mix(lin(vec3(0.48,0.52,0.54))*strip,vec3(0.035),max(gap,slot));
  s.h = 0.0018*bump + 0.0003*n[2] - 0.007*gap - 0.006*slot + 0.001*strip;
  s.metal = 0.67 * strip * (1.0-gap);
  s.rough = 0.75 - 0.17*wear - 0.25*strip;`,
};

const cladding = {
  scale: 3.0, detail: 0.43, tint: true, mask: true, alpha: false,
  mode: 0, sym: 0, hr: [-0.009, 0.005], ao: 0.41,
  prep: `f[0] = FB(uv,ivec2(5),3,0.53,8101u);
    f[1] = FB(uv,ivec2(47,4),3,0.5,8111u);
    f[2] = FB(uv,ivec2(86),2,0.5,8117u);`,
  surf: /* glsl */`
  // Deep folded standing seams. Sheets fade independently and chalk
  // collects under the rail, with small galvanised screw caps.
  float d = jd(P.x,0.5);
  float crease = 1.0-aa(0.006,d);
  float fold = 1.0-smoothstep(0.014,0.038,d);
  float lap = 1.0-aa(0.012,jd(P.y,1.5));
  float r = length(vec2(d-0.064,jd(P.y-0.085,0.75)));
  float cap = 1.0-aa(0.016,r);
  float faded = hf(wrp(ivec2(floor(P/vec2(0.5,1.5))),ivec2(6,2)),8119u);
  float chalk = smoothstep(0.1,0.62,n[1]+0.13*n[2])*(1.0-smoothstep(0.05,0.68,1.5-mod(P.y,1.5)));
  float mask = max(cap,max(crease,lap));
  s.a = (0.68+0.26*faded+0.065*n[0]+0.05*n[1]-0.21*fold)*(1.0-mask);
  s.alb = mix(vec3(0.018),lin(vec3(0.77,0.76,0.7)),cap)*mask + vec3(0.043,0.044,0.04)*chalk;
  s.h = 0.004*fold-0.008*max(lap,crease)+0.004*cap+0.00032*n[2];
  s.rough = 0.52+0.16*chalk+0.09*n[1]-0.16*cap;
  s.metal = 0.15+0.54*cap;`,
};

export const SURFACES = [
  { slot: SURF.court, name: 'court', mat: court, onWall: SURF.cladding },
  { slot: SURF.walkway, name: 'walkway', mat: walkway, onWall: SURF.cladding },
  { slot: SURF.cladding, name: 'cladding', mat: cladding, onTop: SURF.walkway },
];
