// The old viaduct uses shell limestone. The newer arcade repeats its warm
// stone in the paving, set with green glass and little brass inlays.
export const SURF = { promenade: 76, glaze: 77, limestone: 78 };

const ceramic = {
  detail: 0.35, tint: true, mask: true, alpha: false, mode: 1, sym: 7,
  hr: [-0.008, 0.003], ao: 0.33,
  prep: `f[0] = FB(uv, ivec2(4), 3, 0.52, 7601u);
    f[1] = FB(uv, ivec2(18), 3, 0.55, 7607u);
    f[2] = FB(uv, ivec2(74), 2, 0.5, 7611u);
    w[0] = WO(uv, ivec2(96), 1.0, 7613u);`,
};

const promenade = {
  ...ceramic, scale: 3.6,
  surf: /* glsl */`
  // Cut the corners off each 90 cm terrazzo slab. Set a green lozenge
  // into the resulting space, with a thin brass rim on alternating rows.
  vec2 d = vec2(jd(P.x,0.9),jd(P.y,0.9));
  float corner = (d.x+d.y-0.155)*0.707107;
  float edge = min(abs(corner), max(min(d.x,d.y),-corner));
  vec2 pr = edgeProf(edge,0.009,0.022,0.003,0.006);
  float insertTile = 1.0 - aa(0.0,corner);
  float band = step(0.5,mod(floor(P.x/0.9+0.5)+floor(P.y/0.9+0.5),2.0));
  float rim = (1.0-aa(0.009,abs(corner+0.029)))*band;
  float fleck = smoothstep(0.16,0.36,c[0].y-c[0].x)*step(0.64,c[0].z);
  float id = hf(wrp(ivec2(floor(P/0.9)),ivec2(4)),7621u);
  float tone = 0.70+0.19*id+0.07*n[0]+0.06*n[1]+0.05*n[2];
  tone += fleck*(fract(c[0].z*53.0)-0.5)*0.52;
  float patina = 1.0 - smoothstep(0.01,0.065,edge);
  vec3 inlay = mix(lin(vec3(0.24,0.49,0.46)),lin(vec3(0.92,0.68,0.30)),rim);
  s.alb = mix(inlay*insertTile,lin(vec3(0.43,0.38,0.34)),pr.y);
  s.a = tone*(1.0-0.14*patina)*(1.0-insertTile)*(1.0-pr.y);
  s.h = pr.x+0.00024*n[2]+0.001*rim;
  s.rough = 0.59 + 0.07*n[0] + 0.23*pr.y - 0.24*insertTile;
  s.metal = 0.67*rim;`,
};

const glaze = {
  ...ceramic, scale: 2.4, sym: 1,
  surf: /* glsl */`
  // Horizontal hand-glazed tiles. A pair of shell arcs is stamped into
  // occasional tiles before firing. Keep the grout warm even on blue walls.
  float row = floor(P.y/0.24);
  vec2 q = vec2(P.x+mod(row,2.0)*0.20,P.y);
  vec2 p = mod(q,vec2(0.40,0.24))-vec2(0.20,0.12);
  ivec2 cell = wrp(ivec2(floor(q/vec2(0.40,0.24))),ivec2(6,10));
  float id = hf(cell,7703u);
  float edge = -sdRB(p,vec2(0.20,0.12),0.019);
  vec2 pr = edgeProf(edge,0.005,0.019,0.003,0.005);
  float border = 1.0-smoothstep(0.008,0.042,edge);
  float radius = length(vec2(p.x, p.y+0.087));
  float shell = (1.0-aa(0.006,min(abs(radius-0.132),abs(radius-0.087))))
    * step(0.77,id)*smoothstep(-0.075,-0.053,p.y);
  float stain = 0.65 + 0.29*id + 0.05*n[0] + 0.055*n[1] - 0.15*border;
  s.a = stain*(1.0-pr.y)*(1.0-0.38*shell);
  s.alb = lin(vec3(0.85,0.81,0.72))*pr.y + lin(vec3(0.98,0.89,0.64))*shell*0.38;
  s.h = pr.x+0.00064*n[1]+0.0013*shell;
  s.cav = 1.0 - 0.22*pr.y;
  s.rough = mix(0.26+0.14*id+0.05*n[1],0.89,pr.y);`,
};

const limestone = {
  ...ceramic, scale: 3.2, sym: 1,
  surf: /* glsl */`
  // Alternating courses of bridge stone, chipped mortar and shell fragments.
  float row = floor(P.y/0.4);
  vec2 q = vec2(P.x+0.4*mod(row,2.0),P.y);
  ivec2 cell = wrp(ivec2(floor(q/vec2(0.8,0.4))),ivec2(4,8));
  float tone = hf(cell,7801u);
  float edge = min(jd(q.x,0.8),jd(q.y,0.4)) + 0.009*n[1] + 0.006*n[2];
  vec2 pr = edgeProf(edge,0.009,0.022,0.004,0.007);
  float chip = step(0.81,c[0].z)*smoothstep(0.15,0.36,c[0].y-c[0].x);
  float strata = sin(P.y*31.41593 + n[0]*5.0 + 0.7*n[1]);
  float worn = 1.0-smoothstep(0.008,0.058,edge);
  float stone = 0.67+0.23*tone+0.07*n[0]+0.06*n[2]+0.036*strata-0.10*worn;
  s.a = stone*(1.0-pr.y)*(1.0-chip*0.42);
  s.alb = mix(lin(vec3(0.97,0.91,0.76))*chip*0.42,lin(vec3(0.43,0.38,0.32)),pr.y);
  s.h = pr.x+0.001*n[1]+0.0006*n[2]-0.0009*chip;
  s.rough = 0.74+0.09*n[0]+0.12*worn;`,
};

export const SURFACES = [
  { slot: SURF.promenade, name: 'promenade', mat: promenade, onWall: SURF.limestone },
  { slot: SURF.glaze, name: 'glaze', mat: glaze, onTop: SURF.promenade },
  { slot: SURF.limestone, name: 'limestone', mat: limestone },
];
