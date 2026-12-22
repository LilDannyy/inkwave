// Shared shapes. Only the moving bands and silhouettes need special materials.
import * as THREE from 'three';
import { G } from '../core/ctx.js';
const Z = new THREE.Vector3(0, 0, 1);
const ball = new THREE.IcosahedronGeometry(1, 2);
const dart = new THREE.ConeGeometry(0.17, 0.62, 10).rotateX(Math.PI / 2);
const rim = new THREE.RingGeometry(0.94, 1, 64).rotateX(-Math.PI / 2);
const materials = new Map();
function mesh(geo, color, opacity = 1) {
  const key = color.getHexString() + '/' + opacity;
  if (!materials.has(key)) materials.set(key, new THREE.MeshBasicMaterial({
    color, transparent: opacity < 1, opacity, depthWrite: opacity === 1, side: THREE.DoubleSide, toneMapped: false
  }));
  return new THREE.Mesh(geo, materials.get(key));
}
const white = new THREE.Color(0xffffff);

// Use the opponent's own animated skin and skeleton. Only fragments behind opaque depth show.
const scan = new THREE.MeshBasicMaterial({ color: 0xffffff, depthFunc: THREE.GreaterDepth,
  depthWrite: false, transparent: true, opacity: 0.94, fog: false, toneMapped: false });
export function silhouettes(s, foes) {
  for (const [e, parts] of s.scans) {
    if (foes.includes(e) && parts[0]?.parent === e.character.kid) continue;
    for (const part of parts) part.removeFromParent();
    s.scans.delete(e);
  }
  for (const e of foes) {
    if (s.scans.has(e)) continue;
    const ch = e.character, parts = [];
    for (const src of ch._tierSet(2).list) {
      const m = new THREE.SkinnedMesh(src.geometry, scan);
      m.bind(ch.skeleton, src.bindMatrix);
      m.boundingSphere = src.boundingSphere;
      m.renderOrder = 9;
      ch.kid.add(m);
      parts.push(m);
    }
    s.scans.set(e, parts);
  }
}

// Local z runs from the nozzle to the tip. The vortex coils travel back towards the user.
export function stream(sys, a, suction) {
  const group = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { ink: { value: a.color }, time: { value: 0 }, mouth: { value: 1 }, endR: { value: 1 }, vac: { value: +suction } },
    vertexShader: `
      uniform float mouth, endR;
      varying vec2 v;
      void main(){
        v = vec2(uv.x,position.z);
        vec3 p = position;
        p.xy *= mix(mouth,endR,position.z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
      }`,
    fragmentShader: `
      uniform vec3 ink;
      uniform float time, vac;
      varying vec2 v;
      void main(){
        float spiral = sin(6.283185 * (3. * v.x + 4. * v.y + 2.8 * time));
        float ridge = smoothstep(.62,1.,spiral);
        float wave = pow(max(0.,cos(v.y * 110. - time * 18.)),8.);
        float k = mix(wave,ridge,vac);
        gl_FragColor = vec4(mix(ink,vec3(1.),.13 + .56*k), (.065 + k*.52) * mix(1.,1.-smoothstep(.8,1.,v.y),vac));
        #include <colorspace_fragment>
      }`
  });
  const bands = new THREE.Mesh(sys.beamGeo, mat);
  group.add(bands);
  const core = mesh(sys.beamGeo, a.color, 0.78), hot = mesh(sys.beamGeo, white, 0.8);
  if (!suction) group.add(core, hot);
  const spark = mesh(ball, a.color, 0.78);
  group.add(spark);
  group.addEventListener('removed', () => {
    mat.dispose();
    if (!suction && a.specialActive?.scans) silhouettes(a.specialActive, []);
  });
  sys._add(group);
  group.visible = false;
  return {
    draw(s) {
      group.visible = s.live || !!s.held || s.phase === 'ready';
      if (!group.visible) return;
      group.position.copy(s.origin);
      group.quaternion.setFromUnitVectors(Z, s.dir);
      const length = Math.max(0.01, s.length);
      const u = mat.uniforms;
      u.time.value = G.time;
      u.mouth.value = suction ? s.def.mouth : s.radius;
      u.endR.value = suction ? s.def.mouth + length * s.def.spread : s.radius;
      bands.visible = core.visible = hot.visible = s.live;
      bands.scale.z = length;
      if (!suction) core.scale.set(s.def.radius, s.def.radius, length);
      hot.scale.set(0.072, 0.072, length);
      spark.scale.setScalar(suction ? 0.22 + 0.32 * s.tank / s.def.capacity : 0.32 * Math.min(1, s.held / s.def.delay));
    },
    dispose() { sys._remove(group); }
  };
}

export function payload(sys, w, missile) {
  const ink = w.owner.color, body = new THREE.Group();
  const tip = mesh(missile ? dart : ball, ink);
  const glow = mesh(ball, white, 0.68);
  if (missile) {
    glow.scale.set(0.08, 0.08, 0.5);
    glow.position.z = -0.53;
  } else {
    tip.scale.setScalar(0.43); glow.scale.setScalar(0.47);
  }
  body.add(tip, glow);
  const marker = new THREE.Group();
  const edge = mesh(rim, ink, 0.85), inner = mesh(rim, white, 0.65);
  inner.scale.setScalar(0.91);
  marker.add(edge, inner);
  if (!missile) marker.add(mesh(ball, ink, 0.14));
  sys.scene.add(body, marker);
  marker.visible = body.visible = false;
  return {
    draw() {
      body.visible = w.t >= 0;
      body.position.copy(w.pos);
      if (missile && w.vel.lengthSq()) body.quaternion.setFromUnitVectors(Z, w.vel.clone().normalize());
      marker.visible = missile || w.landed;
      marker.position.copy(w.to);
      marker.position.y += 0.06;
      // The small moving ring tracks the predicted impact. Expand on final approach.
      const final = !missile || w.locked;
      marker.scale.setScalar(final ? w.radius : 0.46);
      inner.visible = final;
      inner.scale.setScalar(missile ? Math.max(0.06, (w.flight - w.t) / w.commit) : 0.81 + 0.09 * Math.sin(G.time * 12));
    },
    dispose() { sys.scene.remove(body, marker); }
  };
}
