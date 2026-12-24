// A small model-making kit: boxes, tubes and balls glued into one mesh, lit by a lamp in each room's ceiling.
import * as T from '../vendor/three.js';
export const NR = 17;
export const shared = {
  uBox: { value: Array.from({ length: NR }, () => new T.Vector4(0, 0, 1, 1)) }, uLamp: { value: Array.from({ length: NR }, () => new T.Vector3(1, 1, 1)) },
  uHaze: { value: 0 }, uFrost: { value: 0 }, uHeat: { value: 0 }, uTime: { value: 0 }, uFlow: { value: 1 }, uPick: { value: -1 }, uDim: { value: 0 },
  uSun: { value: new T.Vector3(.4, .8, .5) }, uSunCol: { value: new T.Vector3(1, .9, .8) }, uSky: { value: new T.Vector3(.5, .4, .3) }, uHorizon: { value: new T.Vector3(.7, .5, .35) }, uFog: { value: .0015 },
};
export const LIGHT = `
uniform vec4 uBox[${NR}]; uniform vec3 uLamp[${NR}]; uniform float uHaze,uFrost,uHeat,uTime,uFlow,uPick,uDim,uFog; uniform vec3 uSun,uSunCol,uSky,uHorizon;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 finish(vec3 c){c=max(c,0.);c=c*(1.+c*.12)/(1.+c*.55);return pow(c,vec3(1./2.2));}
vec3 outside(vec3 a,vec3 n,vec3 w){float d=max(dot(n,uSun),0.);vec3 c=a*(uSunCol*d+uSky*(.55+.45*n.y));float f=1.-exp(-max(-w.z,0.)*uFog);return mix(c,uHorizon,f);}
vec3 inside(vec3 a,vec3 n,vec3 w,int r,float glow){
  vec4 b=uBox[r];vec3 lamp=uLamp[r];float px=clamp(w.x,b.x-b.z+1.2,b.x+b.z-1.2);
  vec3 L=vec3(px,b.y+b.w-.25,-3.4)-w;float d2=dot(L,L);L/=sqrt(d2);
  float dif=max(dot(n,L)*.8+.2,0.)*1.9/(1.+d2*.07);
  vec3 q=vec3(b.z-abs(w.x-b.x),w.y-b.y,w.z+7.);float ce=b.y+b.w-w.y;
  float ao=mix(1.,smoothstep(-.3,1.5,q.x),.5*(1.-abs(n.x)))*mix(1.,smoothstep(-.35,1.4,q.y),.55*(1.-abs(n.y)))*mix(1.,smoothstep(-.3,1.8,q.z),.45*(1.-abs(n.z)))*mix(1.,smoothstep(-.3,1.,ce),.3*(1.-abs(n.y)));
  vec3 c=a*(lamp*(dif+.42)*ao+vec3(.035,.04,.06)*(1.+uDim));
  c=mix(c,vec3(.75,.85,1.)*(dot(lamp,vec3(.33))*.8+.05),uFrost*clamp(.35+n.y*.4+fbm(w.xy*1.4)*.7-smoothstep(0.,2.2,q.x)*.25,0.,.92));
  c*=mix(vec3(1.),vec3(1.25,.72,.5),uHeat);
  float hz=uHaze*(.55+.45*fbm(w.xy*.28+vec2(uTime*.05,0.)));c=mix(c,vec3(.36,.4,.22)*(dot(lamp,vec3(.33))*.9+.04),clamp(hz*(.45-w.z*.09),0.,.88));
  return c+a*glow*lamp;}
`;
const VERT = `attribute float aRoom;attribute vec3 aCol;attribute float aGlow;varying vec3 vW,vN,vC;varying float vR,vG;
void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
p=modelMatrix*p;vW=p.xyz;vN=normalize(mat3(modelMatrix)*n);vC=aCol;vR=aRoom;vG=aGlow;gl_Position=projectionMatrix*viewMatrix*p;}`;
const FRAG = `precision highp float;varying vec3 vW,vN,vC;varying float vR,vG;${LIGHT}
void main(){int r=int(vR+.5);vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=r==0?outside(vC,n,vW)+vC*vG:inside(vC,n,vW,r,vG);
if(uPick>0.&&abs(uPick-vR)<.5)c*=1.12;gl_FragColor=vec4(finish(c),1.);}`;
export const paint = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: shared, side: T.DoubleSide });
export const paintFn = extra => new T.ShaderMaterial({ vertexShader: extra.vert || VERT, fragmentShader: `precision highp float;varying vec3 vW,vN,vC;varying float vR,vG;${LIGHT}\n${extra.frag}`, uniforms: { ...shared, ...(extra.uniforms || {}) }, side: T.DoubleSide, transparent: !!extra.transparent, depthWrite: extra.depthWrite ?? true });

const M = new T.Matrix4(), QQ = new T.Quaternion(), EU = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), C = new T.Color(), cache = {};
const geo = (k, f) => cache[k] || (cache[k] = f().toNonIndexed ? toSoup(f()) : f());
function toSoup(g) { const n = g.index ? g.toNonIndexed() : g; return n; }
export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.r = []; this.g = []; }
  add(g, x, y, z, sx, sy, sz, col, room, o = {}) {
    C.set(col); EU.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ'); QQ.setFromEuler(EU); M.compose(P.set(x, y, z), QQ, S.set(sx, sy, sz));
    const a = g.attributes.position, b = g.attributes.normal, e = M.elements, v = new T.Vector3(), N3 = M.clone().invert().transpose().elements;
    for (let i = 0; i < a.count; i++) {
      const X = a.getX(i), Y = a.getY(i), Z = a.getZ(i); this.p.push(e[0] * X + e[4] * Y + e[8] * Z + e[12], e[1] * X + e[5] * Y + e[9] * Z + e[13], e[2] * X + e[6] * Y + e[10] * Z + e[14]);
      const nx = b.getX(i), ny = b.getY(i), nz = b.getZ(i); v.set(N3[0] * nx + N3[4] * ny + N3[8] * nz, N3[1] * nx + N3[5] * ny + N3[9] * nz, N3[2] * nx + N3[6] * ny + N3[10] * nz).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(C.r, C.g, C.b); this.r.push(room); this.g.push(o.glow || 0);
    } return this;
  }
  box(x, y, z, w, h, d, col, room, o) { return this.add(geo('box', () => new T.BoxGeometry(1, 1, 1)), x, y + h / 2, z, w, h, d, col, room, o); }           // y is the underside
  leaf(x, y, z, w, h, col, room, o) { return this.add(geo('leaf', () => { const g = new T.BufferGeometry(), v = [0, -.5, 0, .5, -.02, .12, 0, .5, 0, 0, -.5, 0, 0, .5, 0, -.5, -.02, .12]; g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; }), x, y + h / 2, z, w, h, w, col, room, o); }
  cyl(x, y, z, r, h, col, room, o = {}) { return this.add(geo('cyl' + (o.seg || 14), () => new T.CylinderGeometry(1, 1, 1, o.seg || 14)), x, y + (o.rx || o.rz ? 0 : h / 2), z, r, h, r, col, room, o); }
  cone(x, y, z, r, h, col, room, o = {}) { return this.add(geo('cone', () => new T.ConeGeometry(1, 1, 14)), x, y + h / 2, z, r, h, r, col, room, o); }
  ball(x, y, z, r, col, room, o = {}) { return this.add(geo('ball', () => new T.SphereGeometry(1, 16, 10)), x, y, z, r, o.ry1 || r, o.rz1 || r, col, room, o); }
  pill(x, y, z, r, h, col, room, o = {}) { return this.add(geo('pill', () => new T.CapsuleGeometry(1, 2, 4, 12)), x, y, z, r, h / 4, r, col, room, o); }
  ring(x, y, z, r, t, col, room, o = {}) { return this.add(geo('ring', () => new T.TorusGeometry(1, .12, 6, 24)), x, y, z, r, r, t, col, room, o); }
  geometry() { const g = new T.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('aCol', this.c, 3); f('aRoom', this.r, 1); f('aGlow', this.g, 1); return g; }
  mesh(mat = paint) { const m = new T.Mesh(this.geometry(), mat); m.frustumCulled = false; return m; }
}
// Many copies of one small model, each with its own colour and room.
export class Crowd {
  constructor(kitOrGeo, max, mat = paint) {
    const g = kitOrGeo.geometry ? kitOrGeo.geometry() : kitOrGeo; this.own = !!kitOrGeo.keep;
    this.col = new T.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); this.room = new T.InstancedBufferAttribute(new Float32Array(max), 1);
    if (!this.own) g.setAttribute('aCol', this.col); g.setAttribute('aRoom', this.room);
    this.m = new T.InstancedMesh(g, mat, max); this.m.frustumCulled = false; this.m.count = 0; this.d = new T.Object3D();
  }
  set(i, x, y, z, sx, sy, sz, o = {}) { const d = this.d; d.position.set(x, y, z); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(sx, sy, sz); d.updateMatrix(); this.m.setMatrixAt(i, d.matrix); if (i >= this.m.count) this.m.count = i + 1; return this; }
  hide(i) { this.d.scale.set(0, 0, 0); this.d.position.set(0, -999, 0); this.d.updateMatrix(); this.m.setMatrixAt(i, this.d.matrix); if (i >= this.m.count) this.m.count = i + 1; }
  tint(i, col, room) { if (!this.own) { C.set(col); this.col.setXYZ(i, C.r, C.g, C.b); this.col.needsUpdate = true; } this.room.setX(i, room); this.room.needsUpdate = true; }
  done() { this.m.instanceMatrix.needsUpdate = true; }
}
