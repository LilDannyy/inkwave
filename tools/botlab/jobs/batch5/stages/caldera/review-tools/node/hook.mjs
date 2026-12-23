import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`
const root = 'file://' + ${JSON.stringify(process.env.ROOT)} + '/';
export async function resolve(spec, ctx, next) {
  if (spec === 'three') return next(root + 'vendor/three/build/three.module.js', ctx);
  if (spec.startsWith('three/addons/')) return next(root + 'vendor/three/jsm/' + spec.slice(13), ctx);
  return next(spec, ctx);
}`));
