// The model: a slice through the ground with everything the colony is, driven only by the state of the engine.
import * as T from '../vendor/three.js';
import { Kit, Crowd, paint, paintFn, shared, LIGHT, NR } from './kit.js';
import { ROOMS, ID, DEPTH, WIDE, TALL } from './plan.js';
import { N, CROPS } from './numbers.js';
import { People } from './people.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const WALL = { farm: '#dfe3d6', kitchen: '#ead9b4', bunks: '#aebfd0', commons: '#dcc7b4', clinic: '#dfe9ea', workshop: '#c4c3c0', store: '#cfc5b2', power: '#b9b6ae', air: '#cddbe0', water: '#b8cbd8', lift: '#8f8a84' };
const FLOOR = { farm: '#76806c', kitchen: '#a8764a', bunks: '#5f7690', commons: '#8f5f4c', clinic: '#93a9a8', workshop: '#77756f', store: '#8b7d66', power: '#5a5a5c', air: '#7f969e', water: '#5f8095', lift: '#55524f' };
const kind = id => id.replace(/\d/, '');

export class World {
  constructor(canvas) {
    this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.cam = new T.PerspectiveCamera(19, 1, 10, 3000); this.focus = null; this.view = { x: 0, y: -8, z: 1, tx: 0, ty: -8, tz: 1 };
    this.clock = .4; this.t = 0; this.field = null; this.levels = {}; this.power = 1; this.ray = new T.Raycaster();
    new T.TextureLoader().load(new URL('../tex/horizon.webp', import.meta.url).href, x => { x.colorSpace = T.NoColorSpace; this.hills.material.uniforms.uMap.value = x; this.hills.visible = true; });
  }
  build(plan) {
    this.plan = plan; const sc = this.scene = new T.Scene(), rooms = plan.rooms; this.anchors = {}; this.fans = []; this.liquids = {}; this.spots = {};
    ROOMS.forEach((id, i) => { const b = rooms[id]; if (b) shared.uBox.value[i].set(b.x, b.y, b.w / 2, b.h); });
    this.backdrop(sc); this.rock(sc); const k = new Kit(); this.shells(k); this.k = k;
    for (const id of ROOMS) if (rooms[id] && this['do_' + kind(id)]) this['do_' + kind(id)](k, rooms[id], ID[id], id);
    this.surface(k); sc.add(k.mesh()); this.moving(sc); this.plants(sc); this.pipes(sc); this.dust(sc);
    this.people = new People(this); sc.add(this.people.group); return this;
  }
  spot(room, x, z, pose = 'stand', face = 0, y = 0) { (this.spots[room] ||= []).push({ x, z, pose, face, y }); }

  // ---------- sky, hills, ground ----------
  backdrop(sc) {
    const vert = `varying vec3 vW;varying vec2 vU;void main(){vU=uv;vec4 p=modelMatrix*vec4(position,1.);vW=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
    this.skyU = { uTop: { value: new T.Vector3() }, uLow: { value: new T.Vector3() }, uNight: { value: 0 }, uDusk: { value: 0 }, uTime: shared.uTime, uTau: { value: .5 } };
    const sky = new T.Mesh(new T.PlaneGeometry(1600, 700), new T.ShaderMaterial({ depthWrite: false, uniforms: this.skyU, vertexShader: vert, fragmentShader: `precision highp float;varying vec3 vW;uniform vec3 uTop,uLow;uniform float uNight,uDusk,uTime,uTau;${LIGHT.slice(LIGHT.indexOf('float h21'), LIGHT.indexOf('vec3 outside'))}
      void main(){float e=clamp((vW.y+10.)/150.,0.,1.);vec3 c=mix(uLow,uTop,pow(e,.62));
      float side=exp(-pow((vW.x+210.)/95.,2.))*exp(-e*3.2);c=mix(c,vec3(.3,.48,.72)*.75,side*uDusk);
      if(uNight>.02){vec2 g=vW.xy*.42;vec2 i=floor(g);float s=h21(i);vec2 o=fract(g)-.5-vec2(h21(i+3.1),h21(i+7.7))*.6+.3;float st=smoothstep(.13,.0,length(o))*step(.955,s)*(.35+.65*fract(s*91.));c+=st*uNight*exp(-uTau*1.1)*vec3(1.1,1.05,1.)*smoothstep(0.,.25,e);}
      c*=1.+(fbm(vec2(vW.x*.006-uTime*.02*uTau,vW.y*.02))-.47)*.16*min(uTau,4.);gl_FragColor=vec4(finish(c),1.);}` }));
    sky.position.set(0, 250, -1100); sky.renderOrder = -10; sc.add(sky);
    const w = this.plan === TALL ? 430 : 1000, hh = w * 118 / 2048 * 1.15;
    this.hills = new T.Mesh(new T.PlaneGeometry(w, w * 118 / 2048 * 1.15), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...shared, uMap: { value: this.hills?.material.uniforms.uMap.value || null }, uTau: this.skyU.uTau }, vertexShader: vert, fragmentShader: `precision highp float;varying vec3 vW;varying vec2 vU;uniform sampler2D uMap;uniform float uTau;${LIGHT}
      void main(){vec4 m=texture2D(uMap,vU);if(m.b<.45)discard;float n=fbm(vec2(vU.x*160.,vU.y*22.));vec3 a=mix(vec3(.36,.17,.09),vec3(.5,.27,.15),n);
      vec3 c=a*(uSunCol*pow(m.r,1.6)*1.5*(.75+.5*n)+uSky*.75);float d=300.*pow(283.,m.g);float f=1.-exp(-d/85000.*(.55+uTau*3.4)-.06);gl_FragColor=vec4(finish(mix(c,uHorizon,clamp(f,0.,1.))),smoothstep(.45,.6,m.b));}` }));
    this.hills.visible = !!this.hills.material.uniforms.uMap.value; this.hills.position.set(this.plan === TALL ? 50 : 60, 8.4 + hh * (this.plan === TALL ? .02 : .22), -900); this.hills.renderOrder = -9; sc.add(this.hills);
    const g = new T.PlaneGeometry(1500, 900, 1, 1); g.rotateX(-Math.PI / 2);
    const ground = new T.Mesh(g, new T.ShaderMaterial({ uniforms: shared, vertexShader: vert, fragmentShader: `precision highp float;varying vec3 vW;${LIGHT}
      void main(){vec2 p=vW.xz;float far=smoothstep(-20.,-260.,p.y);float n=fbm(p*vec2(.09,.16)),m=fbm(p*vec2(.7,1.3)+9.);vec3 a=mix(vec3(.30,.135,.07),vec3(.47,.245,.135),n);a*=mix(.78+.44*m,1.,far);
      vec3 nn=normalize(vec3((n-.5)*.8*(1.-far),1.,(m-.5)*.7*(1.-far)));float tr=smoothstep(.5,.0,abs(abs(p.x-p.y*.22-9.)-1.1))*smoothstep(.35,.6,vn(p*vec2(.4,1.2)))*(1.-far);a*=1.-.22*tr;gl_FragColor=vec4(finish(outside(a,nn,vW)),1.);}` }));
    ground.position.set(0, 0, -450); sc.add(ground);
  }
  rock(sc) {
    const p = this.plan, W = 420, s = new T.Shape(); s.moveTo(-W, -260); s.lineTo(W, -260); s.lineTo(W, 0); s.lineTo(-W, 0); s.closePath();
    const hole = (b, r, q) => { const h = new T.Path(), { x0, x1 } = b, y0 = b.y, y1 = Math.min(-.02, b.y + b.h); h.moveTo(x0 + q, y0); h.lineTo(x1 - q, y0); h.quadraticCurveTo(x1, y0, x1, y0 + q); h.lineTo(x1, y1 - r); h.quadraticCurveTo(x1, y1, x1 - r, y1); h.lineTo(x0 + r, y1); h.quadraticCurveTo(x0, y1, x0, y1 - r); h.lineTo(x0, y0 + q); h.quadraticCurveTo(x0, y0, x0 + q, y0); return h; };
    for (const id in p.rooms) { const b = p.rooms[id]; s.holes.push(id === 'lift' ? hole({ ...b, h: -b.y }, .01, .3) : hole(b, 1.25, .35)); }
    const w = p.rooms.water, wx = this.wellX = p === TALL ? w.x1 - 1.6 : w.x1 - 2.2; this.bulb = { x: wx, y: p.ice - (p === TALL ? 2.3 : 1.7) };
    this.bulbU = { value: 1.3 };
    const mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...shared, uIce: { value: p.ice }, uBulb: { value: new T.Vector3(this.bulb.x, this.bulb.y, w.y) }, uBulbR: this.bulbU, uMid: { value: p.half } }, vertexShader: `varying vec3 vW;void main(){vec4 q=modelMatrix*vec4(position,1.);vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
      fragmentShader: `precision highp float;varying vec3 vW;uniform float uIce,uBulbR,uMid;uniform vec3 uBulb;${LIGHT}
      void main(){vec2 p=vW.xy;float warp=fbm(p*vec2(.05,.12))*3.2;float y=p.y+warp-1.5;float band=fbm(vec2(p.x*.02,y*.85));float g=fbm(p*1.6),gg=fbm(p*vec2(5.,6.));
      vec3 a=mix(vec3(.255,.115,.065),vec3(.4,.205,.115),band);a=mix(a,vec3(.19,.095,.065),smoothstep(.52,.66,vn(vec2(p.x*.03,y*1.7))));a*=.72+.34*g+.3*gg;
      vec2 c=floor(p*vec2(.55,.7)),f=fract(p*vec2(.55,.7))-.5;float s=h21(c);vec2 o=(vec2(h21(c+1.7),h21(c+5.3))-.5)*.55;float r=.1+.2*h21(c+9.);vec2 e=(f-o)*vec2(1.,1.35+s);float st=smoothstep(r,r-.05,length(e)+.05*gg)*step(.72,s);a=mix(a,vec3(.33,.2,.14)*(.75+.7*(e.y/r*.5+.5)),st);
      float dz=smoothstep(-1.1,0.,p.y);a=mix(a,vec3(.47,.25,.14)*(.8+.4*gg),dz);
      float ice=smoothstep(.35,-.35,p.y-uIce-(fbm(vec2(p.x*.13,3.))-.5)*2.6);vec3 ic=mix(vec3(.4,.62,.74),vec3(.86,.96,1.),fbm(vec2(p.x*.05,p.y*.75+warp*.5)));ic*=.86+.2*gg;ic=mix(ic,vec3(.5,.5,.5),smoothstep(.6,.76,fbm(vec2(p.x*.09,p.y*1.5)+4.))*.35);float cr=smoothstep(.03,.0,abs(fbm(p*vec2(.32,.2)+20.)-.5));ic+=cr*.09;a=mix(a,ic*.8,ice);
      float shaft=step(abs(p.x-uBulb.x),.28)*step(uBulb.y,p.y)*step(p.y,uBulb.z);vec2 q=(p-uBulb.xy)*vec2(.62,1.);float d=length(q);float in_=smoothstep(uBulbR,uBulbR-.12,d);vec3 wa=mix(vec3(.05,.22,.36),vec3(.16,.45,.6),smoothstep(-uBulbR,uBulbR*.3,q.y));wa+=smoothstep(.06,.0,abs(q.y-uBulbR*.32+.03*sin(p.x*5.+uTime*2.)))*.25;wa=mix(wa,vec3(.03,.05,.07),smoothstep(uBulbR*.3,uBulbR*.36,q.y));
      vec3 col=a*(uSunCol*max(uSun.z,0.)*.72+uSky*.62+.1);
      col*=mix(1.,.72,smoothstep(0.,-45.,p.y))*mix(1.,.6,smoothstep(uMid+2.,uMid+70.,abs(p.x)));col=mix(col,ic*1.12,ice);
      col=mix(col,vec3(.02),shaft*(1.-in_));if(abs(p.x-uBulb.x)<.1&&shaft>.5)col=vec3(.3,.5,.62);col=mix(col,wa,in_);
      gl_FragColor=vec4(finish(col),1.);}` });
    const m = new T.Mesh(new T.ShapeGeometry(s, 6), mat); m.position.z = .02; sc.add(m);
  }
  shells(k) {
    for (const id in this.plan.rooms) {
      const b = this.plan.rooms[id], r = ID[id], q = kind(id), D = DEPTH, w = WALL[q], fl = FLOOR[q], lift = q === 'lift', h = lift ? -b.y : b.h;
      k.box(b.x, b.y, -D - .1, b.w, h, .2, w, r); k.box(b.x, b.y - .12, -D / 2, b.w, .14, D, fl, r); if (!lift) k.box(b.x, b.y + h - .06, -D / 2, b.w, .1, D, w, r);
      for (const [x, s] of [[b.x0, 1], [b.x1, -1]]) { k.box(x - .05 * s, b.y, -D / 2, .1, h, D, w, r); if (!lift) { k.box(x + .06 * s, b.y, -1.55, .06, 2.35, 1.7, '#3b3a3c', r); k.box(x + .08 * s, b.y + 2.35, -1.55, .1, .14, 2, '#8d8a86', r); } }
      if (lift) continue;
      const rows = Math.max(2, Math.round(b.w / 4)); for (let i = 0; i < rows; i++) { const x = b.x0 + (i + .5) * b.w / rows; k.box(x, b.y + h - .2, -3.4, b.w / rows * .62, .09, .34, '#fff6e2', r, { glow: q === 'farm' ? .1 : 1.1 }); }
      k.box(b.x, b.y + 1.05, -D + .03, b.w, .07, .05, '#ffffff', r); for (let i = 1; i < rows; i++) k.box(b.x0 + i * b.w / rows, b.y, -D + .05, .1, h, .08, '#f2efe8', r);
    }
    // rims: the pale sprayed lining you would see if you cut the tunnel
    for (const id in this.plan.rooms) { const b = this.plan.rooms[id]; if (id === 'lift') { for (const x of [b.x0, b.x1]) k.box(x, b.y, .06, .2, -b.y, .16, '#a9a197', 0); continue; }
      const t = .17, c = '#cfc6b8', r = 1.25; k.box(b.x, b.y - t, .06, b.w - .4, t, .18, c, 0); k.box(b.x, b.y + b.h, .06, b.w - 2 * r, t, .18, c, 0); for (const s of [-1, 1]) { const x = s < 0 ? b.x0 : b.x1; k.box(x + s * t / 2, b.y + .2, .06, t, b.h - r - .2, .18, c, 0); for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * Math.PI / 2, R = r + t / 2; k.box(x - s * r + s * Math.cos(a) * R, b.y + b.h - r + Math.sin(a) * R - .22, .06, t, .44, .18, c, 0, { rz: s * a }); } } }
    const L = this.plan.rooms.lift; for (let y = L.y + 1; y < 0; y += 1.3) k.box(L.x, y, -6.6, L.w * .8, .08, .1, '#6f6a65', ID.lift);
  }

  // ---------- rooms ----------
  do_farm(k, b, r, id) {
    const n = 4, x0 = b.x0 + .7, x1 = b.x1 - .7, w = x1 - x0, gap = (b.h - .75) / n; this.trays ||= {}; const t = this.trays[id] = { x0, w, y: [], gap };
    for (const z of [-3.1, -5.6]) { for (const x of [x0, b.x, x1]) for (const dz of [-.55, .55]) k.box(x, b.y, z + dz, .07, b.h - .5, .07, '#eceae4', r);
      for (let i = 0; i < n; i++) { const y = b.y + .28 + i * gap; if (z === -3.1) t.y.push(y + .17); k.box(b.x, y, z, w, .16, 1.25, '#f4f2ec', r); k.box(b.x, y + gap - .07, z + .3, w - .3, .05, .12, '#fff2ea', r, { glow: 1.5 }); k.box(b.x, y + gap - .07, z - .3, w - .3, .05, .12, '#fff2ea', r, { glow: 1.5 }); k.box(b.x, y - .02, z + .64, w, .1, .04, '#7fa3b5', r); } }
    for (let i = 0; i < 5; i++) this.spot(id, lerp(x0 + .5, x1 - .5, i / 4), -1.7, 'reach', Math.PI);
  }
  do_kitchen(k, b, r) {
    const n = Math.max(2, Math.round(b.w / 4.4)), wd = '#c98f55';
    for (let i = 0; i < n; i++) { const x = b.x0 + (i + .62) * (b.w - .6) / n; k.box(x, b.y + .78, -2.9, 3, .09, 1, wd, r); for (const s of [-1.2, 1.2]) k.box(x + s, b.y, -2.9, .1, .78, .7, '#5b5148', r);
      for (const z of [-1.95, -3.85]) { k.box(x, b.y + .44, z, 2.9, .07, .36, '#e3b77c', r); for (const s of [-1.1, 1.1]) k.box(x + s, b.y, z, .08, .44, .3, '#5b5148', r); }
      for (let j = 0; j < 4; j++) { const px = x - 1.1 + j * .73; k.cyl(px, b.y + .87, -2.65, .15, .03, '#fbfaf5', r); k.cyl(px, b.y + .9, -2.65, .1, .05, ['#d9a441', '#6f9a4a', '#b5553c', '#d9a441'][j], r); k.cyl(px + .25, b.y + .87, -3.0, .05, .13, '#9fc0cc', r); this.spot('kitchen', px, -1.95, 'sit', Math.PI, .47); this.spot('kitchen', px, -3.85, 'sit', 0, .47); } }
    k.box(b.x, b.y, -6.55, b.w - 1.6, .92, .8, '#e9e4d8', r); k.box(b.x, b.y + .92, -6.55, b.w - 1.5, .06, .85, '#6d6a66', r);
    for (let i = 0; i < n * 2; i++) { const x = b.x0 + 1.4 + i * (b.w - 2.8) / (n * 2 - 1); k.cyl(x, b.y + .98, -6.5, .2, .3, i % 2 ? '#a9afb0' : '#c25a3f', r); k.box(x, b.y + 2.2, -6.85, 1, .7, .35, i % 3 ? '#f3efe4' : '#d8b266', r); this.spot('kitchen', x, -5.7, 'reach', Math.PI); }
  }
  do_bunks(k, b, r) {
    const cols = Math.floor((b.w - 1) / 2.15), lv = 3, q = ['#5c7fa6', '#b06a50', '#d2a951', '#6d8f6f', '#8a6f96'];
    for (const z of [-2.6, -5.8]) for (let i = 0; i < cols; i++) { const x = b.x0 + .5 + (i + .5) * (b.w - 1) / cols; for (const s of [-1, 1]) k.box(x + s * 1.02, b.y, z, .06, b.h - .9, .95, '#efece4', r);
      for (let l = 0; l < lv; l++) { const y = b.y + .3 + l * (b.h - 1.1) / lv; k.box(x, y, z, 2, .1, .9, '#e2ddd1', r); k.box(x, y + .1, z, 1.96, .13, .84, '#f7f5ef', r); k.box(x + .28, y + .16, z, 1.35, .13, .86, q[(i * 3 + l * 2 + (z < -4 ? 1 : 0)) % 5], r); k.box(x - .78, y + .23, z, .34, .1, .5, '#ffffff', r); this.spot('bunks', x - .1, z, 'lie', 0, y - b.y + .4); } }
    this.anchors.bunks = { x: b.x, y: b.y + 2 };
  }
  do_commons(k, b, r) {
    const s = b.w / 17.6; const at = f => b.x0 + f * b.w;
    k.box(at(.17), b.y, -5.9, 3.6 * Math.max(.75, s), .42, 1, '#7f5a78', r); k.box(at(.17), b.y + .4, -6.35, 3.6 * Math.max(.75, s), .6, .25, '#8f6a88', r); k.box(at(.17), b.y, -4.1, 1.4, .36, .8, '#c98f55', r); for (let i = 0; i < 4; i++) this.spot('commons', at(.17) - 1.2 + i * .8, -5.75, 'sit', 0, .44);
    k.box(at(.17), b.y + 1.9, -6.92, 2.7, 1.4, .06, '#4a86a0', r, { glow: .5 }); k.box(at(.17) - .5, b.y + 1.95, -6.9, 1.2, .5, .06, '#5fa35a', r, { glow: .4 }); // a picture of home
    for (let i = 0; i < 3; i++) { const x = at(.45 + i * .115); k.box(x, b.y + .06, -5.4, .8, .16, 1.9, '#3c3d42', r); k.box(x, b.y + .22, -5.4, .56, .03, 1.7, '#1f2024', r); k.box(x, b.y, -6.3, .8, 1.35, .1, '#8f979a', r); this.spot('commons', x, -5.3, 'run', Math.PI, .25); }
    for (let i = 0; i < 3; i++) { const x = at(.5 + i * .115); k.ring(x, b.y + .42, -2.6, .33, .33, '#41464b', r, { ry: Math.PI / 2 }); k.box(x, b.y + .3, -2.6, .1, .6, .7, '#bf5142', r); k.box(x, b.y + .92, -2.2, .24, .07, .3, '#2b2c30', r); k.box(x, b.y + .9, -3.1, .5, .05, .08, '#2b2c30', r); this.spot('commons', x, -2.25, 'bike', Math.PI, .92); }
    k.box(at(.88), b.y + .76, -4, 1.6, .06, 2.9, '#2f6f63', r); k.box(at(.88), b.y + .82, -4, 1.7, .16, .03, '#ffffff', r); for (const z of [-3, -5]) k.box(at(.88), b.y, z, 1, .76, .1, '#4b4b4b', r); this.spot('commons', at(.88), -1.95, 'reach', Math.PI); this.spot('commons', at(.88), -6, 'reach', 0);
    k.cyl(at(.33), b.y, -6.3, .28, .5, '#e8dfcd', r); for (let i = 0; i < 9; i++) k.cone(at(.33) + Math.cos(i * 2.4) * .22, b.y + .45, -6.3 + Math.sin(i * 2.4) * .2, .1, 1.1 + (i % 3) * .2, '#3f7a46', r, { rx: Math.sin(i * 2.4) * .45, rz: -Math.cos(i * 2.4) * .45 });
  }
  do_clinic(k, b, r) {
    const n = Math.max(2, Math.floor(b.w / 3)); for (let i = 0; i < n; i++) { const x = b.x0 + (i + .5) * b.w / n; k.box(x, b.y + .5, -4.7, .95, .16, 2.05, '#fbfbf8', r); k.box(x, b.y, -4.7, .7, .5, 1.6, '#93a3a6', r); k.box(x, b.y + .66, -4.3, .97, .07, 1.2, '#8fc0b6', r); k.box(x, b.y + .66, -5.5, .55, .1, .35, '#ffffff', r); k.box(x + .8, b.y, -5.5, .4, 1.3, .4, '#dfe6e6', r); k.box(x + .8, b.y + 1.3, -5.45, .5, .36, .06, '#2d7f78', r, { glow: .7 }); this.spot('clinic', x - .85, -4.4, 'reach', Math.PI / 2); }
    k.box(b.x, b.y + 2.4, -6.92, .3, 1, .05, '#2f8f62', r, { glow: .25 }); k.box(b.x, b.y + 2.75, -6.92, 1, .3, .05, '#2f8f62', r, { glow: .25 });
  }
  do_workshop(k, b, r) {
    const n = Math.max(2, Math.floor(b.w / 3.6)); for (let i = 0; i < n; i++) { const x = b.x0 + (i + .5) * (b.w - .8) / n + .2; k.box(x, b.y + .86, -5.9, 2.7, .1, .95, '#b98a55', r); k.box(x - 1.1, b.y, -5.9, .15, .86, .8, '#4e4c49', r); k.box(x + 1.1, b.y, -5.9, .15, .86, .8, '#4e4c49', r); k.box(x - .5, b.y + .96, -5.9, .7, .7, .6, i % 2 ? '#3e4248' : '#d8d4ca', r); k.box(x - .5, b.y + 1.05, -5.58, .5, .4, .02, '#f0c04a', r, { glow: .35 }); k.box(x + .55, b.y + .96, -5.8, .4, .2, .3, '#b5553c', r); for (let j = 0; j < 7; j++) k.box(x - 1 + j * .34, b.y + 2.1 + (j % 3) * .07, -6.9, .07, .5 - (j % 2) * .15, .05, '#5b5e61', r); this.spot('workshop', x, -4.9, 'reach', Math.PI); }
    this.crateAt = { x0: b.x0 + .9, x1: b.x1 - .9, y: b.y, r };
  }
  do_store(k, b, r) {
    const lv = 4, h = (b.h - .9) / lv; this.shelf = { x0: b.x0 + 3.6, x1: b.x1 - .6, y: b.y, h, lv, r };
    for (const z of [-3.4, -5.9]) for (let l = 0; l < lv; l++) k.box((b.x0 + 3.6 + b.x1 - .6) / 2, b.y + .1 + l * h, z, b.x1 - b.x0 - 4.2, .07, 1.2, '#8d6f4c', r);
    for (let i = 0; i <= 4; i++) for (const z of [-3.4, -5.9]) k.box(lerp(b.x0 + 3.6, b.x1 - .6, i / 4), b.y, z, .08, b.h - .8, 1.2, '#6b553b', r);
    const x = b.x0 + 1.8; k.cyl(x, b.y, -4.2, .95, 2.3, '#6e6a66', r); k.cyl(x, b.y + 2.3, -4.2, .3, b.h - 2.4, '#8d8a86', r); k.box(x, b.y + .55, -3.28, .8, .7, .1, '#2a2321', r); this.fire = { x, y: b.y + .9, r }; this.anchors.burner = { x, y: b.y + 2.6 }; this.spot('store', x + 1.4, -2.6, 'reach', -Math.PI / 2); for (let i = 0; i < 3; i++) this.spot('store', lerp(b.x0 + 5, b.x1 - 1.5, i / 2), -2.2, 'reach', Math.PI);
  }
  do_power(k, b, r) {
    const n = Math.max(4, Math.floor((b.w - 3) / 1.15)); this.racks = [];
    for (let i = 0; i < n; i++) { const x = b.x0 + 1 + i * 1.12; k.box(x, b.y, -5.3, .98, 2.9, 1.3, '#45494f', r); k.box(x, b.y + 2.9, -5.3, 1, .08, 1.35, '#caa53d', r); this.racks.push({ x, y: b.y, r }); }
    const sx = b.x1 - 1.4; k.box(sx, b.y, -5.9, 1.5, 2.5, .7, '#d9d5ca', r); k.box(sx, b.y + 1.5, -5.52, 1.1, .7, .04, '#1f3b34', r); this.anchors.battery = { x: b.x0 + 1 + n * .5, y: b.y + 3.3 };
    this.spot('power', sx, -4.4, 'reach', Math.PI); this.spot('power', b.x0 + 2.5, -3.6, 'reach', Math.PI); this.spot('power', b.x, -3.6, 'reach', Math.PI);
  }
  do_air(k, b, r) {
    const f = x => b.x0 + x * b.w, z = Math.min(1, b.w / 14), R = .95 * Math.max(.62, z), ax = f(.2);
    for (const s of b.w > 9 ? [-1.15, 1.15] : [-.05]) { k.cyl(ax + s, b.y + .35, -4.6, R, 2.5, '#e9edec', r, { seg: 20 }); k.cyl(ax + s, b.y + .1, -4.6, R * 1.08, .3, '#5f6b70', r, { seg: 20 }); k.cyl(ax + s, b.y + 2.85, -4.6, R * 1.08, .16, '#5f6b70', r, { seg: 20 }); k.cyl(ax + s, b.y + 3, -4.6, .16, b.h - 3.1, '#b9c4c7', r); k.cyl(ax + s, b.y + 1.65, -4.6 + R * .98, .62 * R, .08, '#33393d', r, { rx: Math.PI / 2, seg: 20 }); this.fans.push({ x: ax + s, y: b.y + 1.65, z: -4.55 + R, s: .56 * R, r, by: 'scrubber' }); }
    const ox = f(b.w > 9 ? .53 : .56); k.box(ox, b.y, -4.9, 1.9 * Math.max(.6, z), .4, 1.5, '#5f6b70', r); for (let i = 0; i < 7; i++) k.box(ox, b.y + .45 + i * .3, -4.9, 1.6 * Math.max(.6, z), .2, 1.2, i % 2 ? '#d7dee0' : '#6fa8c4', r); k.box(ox, b.y + 2.6, -4.9, 1.9 * Math.max(.6, z), .15, 1.5, '#5f6b70', r);
    const tx = f(b.w > 9 ? .82 : .86), tr = b.w > 9 ? 1.55 : .62; k.cyl(tx, b.y, -4.9, tr * .5, .5, '#5f6b70', r); this.o2ball = { x: tx, y: b.y + .35 + tr, z: -4.9, r: tr, room: r }; k.ring(tx, b.y + .35 + tr, -4.9, tr * 1.03, tr * .4, '#8c979b', r, { rx: Math.PI / 2 });
    this.anchors.scrubber = { x: ax, y: b.y + 3.2 }; this.anchors.oxygen = { x: ox, y: b.y + 3.1 }; this.anchors.o2 = { x: tx, y: b.y + 3.6 }; this.spot('air', (ax + ox) / 2, -3.2, 'reach', Math.PI); this.spot('air', ox + .2, -3.1, 'reach', Math.PI); this.spot('air', tx - .6, -2.5, 'reach', Math.PI);
  }
  do_water(k, b, r) {
    const big = b.w > 15, R = big ? 2.05 : 1.35, a = b.x0 + R + .55, c = a + R * 2 + (big ? 5 : 2.6); this.vats = { clean: { x: a, y: b.y + .3, z: -4.3, r: R, h: b.h - 1.1, room: r }, dirty: { x: c, y: b.y + .3, z: -4.3, r: R * .72, h: b.h - 1.7, room: r } };
    for (const v of Object.values(this.vats)) { k.cyl(v.x, b.y, v.z, v.r + .12, .3, '#5b6c76', r, { seg: 24 }); k.cyl(v.x, v.y + v.h, v.z, v.r + .1, .14, '#5b6c76', r, { seg: 24 }); }
    const m = (a + R + c - R * .72) / 2, w = big ? 1 : .55; k.box(m, b.y, -4.6, 2.9 * w, 1.9, 1.6, '#e6ebea', r); for (let i = 0; i < 3; i++) k.cyl(m + (i - 1) * .85 * w, b.y + 1.9, -4.6, .3 * Math.max(.7, w), .95, ['#a9b9a0', '#d7dfdd', '#8fb4c8'][i], r); this.fans.push({ x: m, y: b.y + 1, z: -3.75, s: .45 * Math.max(.7, w), r, by: 'recycler' });
    const x = this.wellX; k.box(x, b.y, -1.2, 1.5, .35, 1.4, '#5b6c76', r); k.cyl(x, b.y + .35, -1.2, .36, 1.2, '#caa53d', r); k.cyl(x, b.y + 1.5, -1.2, .1, .5, '#8c979b', r); this.fans.push({ x, y: b.y + .95, z: -.8, s: .3, r, by: 'well' });
    this.anchors.recycler = { x: m, y: b.y + 3.2 }; this.anchors.well = { x, y: b.y + 2.4 }; this.anchors.clean = { x: a, y: b.y + b.h - .2 }; this.spot('water', m, -2.8, 'reach', Math.PI); this.spot('water', x - 1.2, -1.6, 'reach', Math.PI / 2); this.spot('water', a + .4, -1.4, 'reach', Math.PI);
  }

  // ---------- on top ----------
  surface(k) {
    const p = this.plan, wide = p === WIDE, L = p.rooms.lift, B = '#efe9df', G = '#7e7a75'; this.panels = [];
    // the airlock, with its berm of soil
    k.ball(L.x, -.3, -7, 3.9, '#8a5031', 0, { ry1: 2.1, rz1: 3.4 }); k.box(L.x, 0, -2.6, 2.7, 2.7, 2.4, B, 0); k.box(L.x, .1, -1.36, 1.5, 2.1, .08, '#4a4d52', 0); k.box(L.x, 2.7, -2.6, 2.9, .16, 2.6, G, 0); k.box(L.x + .95, 2.25, -1.36, .3, .16, .05, '#ffe2a0', 0, { glow: 1 });
    // solar field to the left and far back
    const cols = wide ? 9 : 4, x0 = wide ? -44 : -16; for (let j = 0; j < 9; j++) for (let i = 0; i < cols + j * (wide ? 2 : 1); i++) { const x = x0 - j * (wide ? 6 : 2.2) + i * 5, z = -9 - j * 8.5; if (Math.abs(x - L.x) < 5 && j < 1) continue; if (x > (wide ? 8 : 5) + j * 2) continue; this.panels.push([x, z]); }
    // radiators: tall white fins that dump the farm's heat
    this.fins = []; const rx = wide ? 13 : 5.4, nf = wide ? 6 : 3; for (let i = 0; i < nf; i++) { const x = rx + i * (wide ? 2.7 : 2.6); k.box(x, .5, -6 - (i % 2) * .8, 2.2, 3.1, .12, '#f5f2ea', 0); k.box(x, .3, -6 - (i % 2) * .8, 2.3, .2, .2, G, 0); for (let j = 0; j < 5; j++) k.box(x - .88 + j * .44, .55, -5.92 - (i % 2) * .8, .05, 3, .05, '#c9c3b8', 0); }
    this.anchors.cooling = { x: rx + (nf - 1) * 1.33, y: 3.9 };
    // reactors far off behind a ridge, each under its own umbrella of fins
    const qx = wide ? 26 : 7, nr = N.reactors; for (let i = 0; i < nr; i++) { const x = qx + (i % 5) * (wide ? 9.5 : 7), z = -96 - Math.floor(i / 5) * 20; k.cyl(x, 0, z, .9, 3, '#d9d3c7', 0); k.cone(x, 3, z, 2.7, 1.3, '#f0ece2', 0, { rx: Math.PI }); k.cyl(x, 4.2, z, .4, .6, G, 0); }
    k.ball(qx + (wide ? 16 : 12), -2, -62, wide ? 27 : 17, '#7c452a', 0, { ry1: 4.1, rz1: 5 }); this.anchors.reactor = { x: qx * (wide ? 1.0 : .9) + (wide ? 10 : 1.5), y: wide ? 6.4 : 6.6 }; this.anchors.solar = { x: wide ? -25 : -8.6, y: 3.6 };
    // dish, rover
    const dx = wide ? 34 : 12; k.cyl(dx, 0, -8, .14, 3, G, 0); k.cone(dx, 2.6, -8, 1.5, .8, B, 0, { rx: 2.5, rz: .3 }); const vx = wide ? 6 : -5; k.box(vx, .75, -4.4, 3.2, 1.2, 1.7, B, 0); k.box(vx + 1.1, 1.1, -4.4, 1.15, .7, 1.75, '#33424a', 0); for (const a of [-1.1, 0, 1.1]) for (const z of [-3.5, -5.3]) k.cyl(vx + a, .42, z, .42, .3, '#3a3634', 0, { rx: Math.PI / 2 });
    this.shipX = wide ? 21 : 2; for (let i = 0; i < 26; i++) k.ball((Math.sin(i * 12.9) * .5) * (wide ? 90 : 30), 0, -1.5 - (i * 7 % 13), .25 + (i % 5) * .13, i % 2 ? '#7f452b' : '#93573a', 0, { ry1: .2 + (i % 4) * .1 });
    this.graves = wide ? { x: 36, z: -3 } : { x: 11.5, z: -2 };
  }

  // ---------- things that move or fill ----------
  moving(sc) {
    const blade = new Kit(); for (let i = 0; i < 5; i++) blade.box(0, 0, 0, .16, 1, .05, '#fff', 0, {}); // replaced below
    const f = new Kit(); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; f.box(Math.cos(a) * .5, Math.sin(a) * .5 - .16, 0, .95, .32, .05, '#fff', 0, { rz: a }); } f.cyl(0, 0, .03, .18, .1, '#fff', 0, { rx: Math.PI / 2 });
    this.fan = new Crowd(f, this.fans.length); this.fans.forEach((q, i) => { q.a = i; this.fan.tint(i, '#c9d3d6', q.r); }); sc.add(this.fan.m); this.car = new T.Mesh(new Kit().box(0, 0, -3.4, this.plan.rooms.lift.w - .35, .14, 5.6, '#caa53d', ID.lift).box(0, 2.6, -3.4, this.plan.rooms.lift.w - .35, .12, 5.6, '#caa53d', ID.lift).box(0, .1, -6.1, this.plan.rooms.lift.w - .4, 2.5, .08, '#e6dfcf', ID.lift, { glow: .35 }).geometry(), paint); this.car.frustumCulled = false; this.car.position.set(this.plan.rooms.lift.x, this.plan.rooms.lift.y, 0); this.rope = new T.Mesh(new Kit().cyl(0, 0, -3.4, .05, 1, '#2b2a29', ID.lift).geometry(), paint); this.rope.frustumCulled = false; sc.add(this.car, this.rope);
    // panels and their shadows
    const pk = new Kit(); pk.box(0, 1.3, 0, 4.2, .1, 2.7, '#fff', 0, { rx: .55 }); this.pan = new Crowd(pk, this.panels.length); this.legs = new Kit(); this.panels.forEach(([x, z], i) => { this.pan.set(i, x, 0, z, 1, 1, 1); this.pan.tint(i, '#1d2c4a', 0); this.legs.box(x, 0, z, .16, 1.3, .16, '#a9a39a', 0); }); this.pan.done(); sc.add(this.pan.m, this.legs.mesh()); this.dustShown = -1;
    const sh = new T.PlaneGeometry(1, 1); sh.rotateX(-Math.PI / 2); this.shade = new T.InstancedMesh(sh, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: this.shadeA = { value: .4 } }, vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`, fragmentShader: `precision mediump float;varying vec2 v;uniform float uA;void main(){vec2 q=min(v,1.-v);gl_FragColor=vec4(.07,.02,.01,uA*smoothstep(0.,.18,min(q.x,q.y)));}` }), this.panels.length + 24); this.shade.frustumCulled = false; sc.add(this.shade);
    // battery lights, crates
    this.led = new Crowd(new Kit().box(0, 0, 0, .7, .17, .05, '#fff', 0, { glow: 1.2 }), this.racks.length * 8); this.racks.forEach((q, i) => { for (let j = 0; j < 8; j++) { const n = i * 8 + j; this.led.set(n, q.x, q.y + .35 + j * .3, -4.63, 1, 1, 1); this.led.tint(n, '#7bd08a', q.r); } }); this.led.done(); sc.add(this.led.m);
    const s = this.shelf, per = Math.floor((s.x1 - s.x0 - .3) / .72); this.crates = []; for (let l = 0; l < s.lv; l++) for (const z of [-3.1, -5.6]) for (let i = 0; i < per; i++) this.crates.push([s.x0 + .5 + i * .72, s.y + .17 + l * s.h, z]);
    this.box = new Crowd(new Kit().box(0, 0, 0, .62, .58, .8, '#fff', 0), this.crates.length); this.crates.forEach((c, i) => { this.box.set(i, ...c, 1, 1, 1); this.box.tint(i, ['#d9a441', '#c9b27a', '#b5703c', '#8f9f5a', '#e2d3a6'][(i * 7) % 5], s.r); }); this.box.done(); sc.add(this.box.m);
    this.spare = new Crowd(new Kit().box(0, 0, 0, .7, .6, .7, '#fff', 0).box(0, .25, .36, .4, .1, .02, '#fff', 0), 20); for (let i = 0; i < 20; i++) { const w = this.crateAt, n = Math.floor((w.x1 - w.x0) / .85); this.spare.set(i, w.x0 + (i % n) * .85, w.y + Math.floor(i / n) * .62, -3, 1, 1, 1); this.spare.tint(i, i % 3 ? '#4f7f9a' : '#6a96ab', w.r); } this.spare.done(); sc.add(this.spare.m);
    // tanks: glass is not drawn, the water is
    this.liq = {}; const water = (v, col, key) => { const u = { uLevel: { value: .5 }, uBase: { value: new T.Vector3(v.x, v.y, v.h) }, uTint: { value: new T.Color(col) } }, m = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 28, 1, true), paintFn({ uniforms: u, vert: `varying vec3 vW,vN;void main(){vec4 p=modelMatrix*vec4(position,1.);vW=p.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`,
      frag: `uniform float uLevel;uniform vec3 uBase,uTint;void main(){}`.replace('void main(){}', `void main(){float h=(vW.y-uBase.y)/uBase.z;float s=uLevel+.006*sin(vW.x*4.+uTime*1.6);vec3 lamp=uLamp[${v.room}];float edge=pow(1.-abs(normalize(vN).z),2.);float l=dot(lamp,vec3(.33));vec3 c;if(h<s){c=uTint*(l*.8+.06)*(.55+.45*h/s)+vec3(.3)*l*edge*.4;c+=smoothstep(.02,0.,s-h)*.35*l;}else c=vec3(.62,.7,.73)*(l*.55+.04)*(.55+.6*edge);float g=smoothstep(.05,.0,abs(normalize(vN).x+.55))*.3*l;gl_FragColor=vec4(finish(c+g),1.);}`).replace('varying vec3 vW,vN,vC', '') }));
      m.position.set(v.x, v.y + v.h / 2, v.z); m.scale.set(v.r, v.h, v.r); sc.add(m); this.liq[key] = u; };
    water(this.vats.clean, '#2f86b8', 'clean'); water(this.vats.dirty, '#8a7440', 'dirty');
    const o = this.o2ball, ou = { uLevel: { value: .5 }, uBase: { value: new T.Vector3(o.x, o.y - o.r, o.r * 2) } }, om = new T.Mesh(new T.SphereGeometry(o.r, 28, 18), paintFn({ uniforms: ou, vert: `varying vec3 vW,vN;void main(){vec4 p=modelMatrix*vec4(position,1.);vW=p.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`, frag: `uniform float uLevel;uniform vec3 uBase;void main(){vec3 n=normalize(vN);float h=(vW.y-uBase.y)/uBase.z;vec3 a=h<uLevel?vec3(.33,.66,.78):vec3(.82,.84,.83);if(abs(h-uLevel)<.012)a=vec3(.1,.25,.32);gl_FragColor=vec4(finish(inside(a,n,vW,${o.room},0.)),1.);}` })); om.position.set(o.x, o.y, o.z); sc.add(om); this.liq.o2 = ou;
    // the fire in the burner, ships, stones for the dead
    this.flame = new Crowd(new Kit().cone(0, 0, 0, .3, .55, '#fff', 0, { glow: .7 }), 3); for (let i = 0; i < 3; i++) this.flame.tint(i, ['#ffcf4a', '#f2a21e', '#ffe08a'][i], this.fire.r); sc.add(this.flame.m);
    const sk = new Kit(); sk.cyl(0, 0, 0, 2.3, 13, '#dcdcda', 0, { seg: 24 }); sk.keep = true; sk.cone(0, 13, 0, 2.3, 4.6, '#dcdcda', 0); for (const a of [-1, 1]) { sk.box(a * 2.5, .4, 0, 1.6, 3.4, .22, '#3c3c40', 0); sk.box(a * 2.1, 12.2, 0, 1.2, 1.9, .2, '#3c3c40', 0); } sk.box(0, 4, 2.25, 1.2, .9, .2, '#33424a', 0); for (const y of [3, 6.2, 9.4, 12.4]) sk.cyl(0, y, 0, 2.33, .06, '#a5a5a3', 0, { seg: 24 }); this.ship = new Crowd(sk, 30); sc.add(this.ship.m); this.shipY = []; this.ships(1);
    this.stone = new Crowd(new Kit().ball(0, .16, 0, .3, '#fff', 0, { ry1: .17 }).ball(.03, .4, 0, .2, '#fff', 0, { ry1: .13 }).ball(0, .58, 0, .12, '#fff', 0, { ry1: .09 }), 100); for (let i = 0; i < 100; i++) { this.stone.hide(i); this.stone.tint(i, i % 2 ? '#b98a6b' : '#c79c7d', 0); } this.stone.done(); sc.add(this.stone.m);
  }
  ships(n) { this.shipWant = n; }
  plants(sc) {
    const leaf = (k, x, y, z, l, w, ry, tilt, col) => { k.leaf(x + Math.sin(ry) * Math.sin(tilt) * l * .5, y + Math.cos(tilt) * l * .5 - l / 2, z + Math.cos(ry) * Math.sin(tilt) * l * .5, w * 1.35, l, col, 0, { rx: tilt, ry, order: 'YXZ' }); };
    const G = { wheat: k => { for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .05 + (i % 3) * .05; leaf(k, Math.cos(a) * r, 0, Math.sin(a) * r, (i % 2 ? .8 : .55) + (i % 3) * .1, .05, a, i % 2 ? .12 : .42, '#fff'); if (i % 2) k.leaf(Math.cos(a) * r * 1.8, .74 + (i % 3) * .1, Math.sin(a) * r * 1.8, .1, .24, '#fff', 0, { ry: a }); } }, potato: k => { for (let i = 0; i < 24; i++) leaf(k, 0, .1 + (i % 4) * .14, 0, .34, .2, i * 2.4, .75 + (i % 3) * .28, '#fff'); k.ball(0, .4, 0, .16, '#fff', 0); }, soy: k => { for (let i = 0; i < 24; i++) leaf(k, 0, .2 + (i % 5) * .15, 0, .26, .15, i * 2.4, .7 + (i % 3) * .25, '#fff'); k.box(0, 0, 0, .04, .85, .04, '#fff', 0); }, lettuce: k => { for (let i = 0; i < 18; i++) leaf(k, 0, .02, 0, .34 - (i % 3) * .06, .22, i * 2.4, .4 + (i % 3) * .38, '#fff'); } };
    this.crop = {}; const per = this.per = this.plan === WIDE ? 15 : 14; for (const c in G) { const k = new Kit(); G[c](k); const w = this.crop[c] = new Crowd(k, 6 * 4 * per * 2); sc.add(w.m); } this.leafAt = 0;
  }
  drawPlants(s) {
    const COL = { wheat: ['#7fae4c', '#d9b04c'], potato: ['#3f7f3f', '#7f8f3f'], soy: ['#5c9a48', '#a89a4a'], lettuce: ['#8fcf5a', '#a8d86a'] }, C = this._c ||= new T.Color(), C2 = this._c2 ||= new T.Color(), n = { wheat: 0, potato: 0, soy: 0, lettuce: 0 };
    for (const c in this.crop) this.crop[c].m.count = 0;
    s.bays.forEach((b, i) => { const id = 'farm' + i, t = this.trays[id], c = CROPS[b.crop], w = this.crop[b.crop], col = COL[b.crop], tall = Math.min(t.gap - .22, .92);
      b.plots.forEach((p, l) => { const g = Math.pow(sm(0, c.tE * .95, p.age), .8), ripe = sm(c.tQ, c.tM, p.age); for (let q = 0; q < this.per; q++) for (const z of [-2.9, -5.5]) { if (this.field !== null && (q + l * this.per) / (this.per * 4) >= this.field) continue; const j = n[b.crop]++, e = Math.sin(q * 91.7 + l * 13.1 + i * 7 + z) * .5 + .5, h = Math.max(.05, g * tall * (.86 + .14 * e)); C.set(col[0]).lerp(C2.set(col[1]), ripe); if (p.dark > .02) C.lerp(C2.set('#6b4a2a'), Math.min(1, p.dark * 1.15)); C.multiplyScalar(.82 + .3 * e);
        w.set(j, t.x0 + .3 + q * (t.w - .6) / (this.per - 1) + (e - .5) * .1, t.y[l], z, Math.max(.12, g) * .95, h * (1 - .45 * p.dark), Math.max(.12, g) * .95, { ry: e * 6, rz: p.dark * (e - .5) * 1.4 }); w.col.setXYZ(j, C.r, C.g, C.b); w.room.setX(j, ID[id]); } }); });
    for (const c in this.crop) { const w = this.crop[c]; w.m.count = n[c]; w.done(); w.col.needsUpdate = w.room.needsUpdate = true; }
  }
  pipes(sc) {
    const p = this.plan.rooms, L = p.lift, z = .22, out = []; const at = (id, f, up) => [p[id].x0 + p[id].w * f, up ? p[id].y + p[id].h + .16 : p[id].y - .13];
    const line = (key, col, r, pts) => out.push({ key, col, r, pts });
    if (this.plan === WIDE) {
      line('water', '#3f93c0', .16, [[at('water', .1)[0], p.water.y + 5.17], [at('water', .1)[0], p.commons.y - .42], [L.x1 + .35, p.commons.y - .42], [L.x1 + .35, p.kitchen.y - .42], [p.kitchen.x0 + 3, p.kitchen.y - .42], [p.kitchen.x0 + 3, p.kitchen.y - .1]]);
      line('air', '#dfe8ea', .2, [[L.x0 - .35, p.farm5.y + 1], [L.x0 - .35, p.farm2.y + 5.5], [p.farm0.x0 + 2, p.farm2.y + 5.5], [p.farm0.x0 + 2, p.farm2.y + 5.1]]);
      line('power', '#e0b93f', .11, [[p.power.x0 + 3, p.power.y + 5.17], [p.power.x0 + 3, p.farm3.y - .4], [p.farm3.x0 + 2, p.farm3.y - .4], [p.farm3.x0 + 2, p.farm3.y - .1]]);
      line('power', '#e0b93f', .11, [[-27.6, 0], [-27.6, p.power.y + 5.45], [p.power.x0 + 1.5, p.power.y + 5.45], [p.power.x0 + 1.5, p.power.y + 5.1]]);
    } else {
      line('water', '#3f93c0', .13, [[p.water.x0 + 1, p.water.y + 4.35], [p.water.x0 + 1, p.commons.y - 5.4], [L.x1 + .4, p.commons.y - 5.4], [L.x1 + .4, p.farm0.y + 2]]); line('power', '#e0b93f', .1, [[p.power.x0 - .45, 0], [p.power.x0 - .45, p.power.y + 2], [p.power.x0, p.power.y + 2]]); line('air', '#dfe8ea', .15, [[L.x0 - .4, p.air.y + 4.3], [L.x0 - .4, p.farm0.y + 1]]);
    }
    this.flows = {}; for (const l of out) { const path = new T.CurvePath(); let len = 0; for (let i = 1; i < l.pts.length; i++) { const a = new T.Vector3(...l.pts[i - 1], z), b = new T.Vector3(...l.pts[i], z); len += a.distanceTo(b); path.add(new T.LineCurve3(a, b)); }
      const u = this.flows[l.key] ||= { uGo: { value: 0 }, uOn: { value: 1 } }, g = new T.TubeGeometry(path, Math.ceil(len * 2), l.r, 8), m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...shared, ...u, uLen: { value: len }, uC: { value: new T.Color(l.col) } }, vertexShader: `varying vec2 vU;varying vec3 vN;void main(){vU=uv;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `precision highp float;varying vec2 vU;varying vec3 vN;uniform float uGo,uOn,uLen;uniform vec3 uC;${LIGHT}
        void main(){float s=fract(vU.x*uLen*.45-uGo);float d=smoothstep(.0,.08,s)*smoothstep(.5,.42,s);vec3 c=uC*(.35+.4*max(vN.y,0.)+.25*max(vN.z,0.))*mix(.45,1.,uOn);c+=uC*d*.55*uOn;c*=.55+.45*dot(uSunCol+uSky,vec3(.33));gl_FragColor=vec4(finish(c),1.);}` })); sc.add(m); }
  }
  dust(sc) {
    const n = 1400, g = new T.BufferGeometry(), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = Math.random(); a[i * 3 + 1] = Math.pow(Math.random(), 1.6); a[i * 3 + 2] = Math.random(); } g.setAttribute('position', new T.BufferAttribute(a, 3));
    this.stormU = { value: 0 }; const H = this.plan.half * 1.6; const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...shared, uS: this.stormU, uH: { value: H }, uPx: { value: this.r.getPixelRatio() } }, vertexShader: `uniform float uTime,uS,uH,uPx;varying float a;void main(){float k=.35+.65*fract(position.z*7.3);vec3 p=vec3((fract(position.x+uTime*.09*k)*2.-1.)*uH,.1+position.y*19.+sin(uTime*2.*k+position.x*40.)*.4,-position.z*40.+2.);a=uS*k;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=(1.2+k*3.4)*uPx;}`, fragmentShader: `precision mediump float;varying float a;uniform vec3 uHorizon;void main(){vec2 q=gl_PointCoord-.5;float d=length(q*vec2(1.,2.6));gl_FragColor=vec4(pow(uHorizon*1.35+.03,vec3(.4545)),a*.5*smoothstep(.5,.1,d));}` })); m.frustumCulled = false; m.renderOrder = 5; sc.add(m);
  }

  // ---------- every frame ----------
  frame(s, dt, o = {}) { // o.pace: how fast the visible day runs, in sols per second
    this.t += dt; shared.uTime.value = this.t; this.clock = (this.clock + dt * (o.pace ?? .02) * (Math.abs(this.clock - .5) > .27 ? 2.6 : 1)) % 1;
    const lat = N.lat * Math.PI / 180, dec = .15, ha = (this.clock - .5) * Math.PI * 2, up = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha), day = sm(-.12, .28, up), tau = s.tau, thick = clamp((tau - .5) / 7, 0, 1);
    const sx = -Math.sin(ha) * Math.cos(dec), direct = Math.exp(-(tau - .5) * .55), S = shared; S.uSun.value.set(sx, Math.max(.12, up), .62).normalize(); const red = 1 - sm(.0, .45, up);
    S.uSunCol.value.set(1.55, lerp(1.32, .95, red), lerp(1.05, .62, red)).multiplyScalar(day * lerp(1, .06, 1 - direct)); const dim = lerp(1, .2, sm(0, 1, thick));
    S.uSky.value.set(lerp(.55, .62, thick), lerp(.43, .3, thick), lerp(.33, .13, thick)).multiplyScalar(day * dim * 1.05).add(this._n ||= new T.Vector3(.055, .06, .095));
    const u = this.skyU; u.uLow.value.set(lerp(.86, .5, thick), lerp(.58, .215, thick), lerp(.36, .085, thick)).multiplyScalar(day * lerp(1, .55, thick)); u.uLow.value.x += .05 * (1 - day); u.uLow.value.y += .045 * (1 - day); u.uLow.value.z += .06 * (1 - day);
    u.uTop.value.set(lerp(.56, .3, thick), lerp(.335, .12, thick), lerp(.215, .05, thick)).multiplyScalar(day * lerp(1, .5, thick)); u.uTop.value.x += .012 * (1 - day); u.uTop.value.y += .014 * (1 - day); u.uTop.value.z += .028 * (1 - day); u.uNight.value = 1 - day; u.uDusk.value = red * day * 1.6 * (1 - thick); u.uTau.value = tau; S.uHorizon.value.copy(u.uLow.value); S.uFog.value = .0011 + tau * .0016; this.stormU.value += (clamp((tau - 1.6) / 4, 0, 1) - this.stormU.value) * Math.min(1, dt * 2); this.day = day * lerp(1, .45, thick);

    // lamps, one per room, from the power each load is really getting
    const g = s.power.got || {}, w = s.power.wantOf || {}, hotel = w.hotel ? g.hotel / w.hotel : 1, lam = (this.lam ||= Array.from({ length: NR }, () => 0)), ease = Math.min(1, dt * 5);
    ROOMS.forEach((id, i) => { if (!this.plan.rooms[id]) return; const v = S.uLamp.value[i]; if (id.startsWith('farm')) { const b = s.bays[+id[4]]; const want = w.lamps > 0 ? g.lamps / w.lamps * s.light : 0, live = s.on.lamps && s.ok.lamps && !s.shut ? 1 : 0; const lit = (o.pace > .03 ? Math.max(want, (this.farmAvg ||= 0)) : (b.ppf || 0) / CROPS[b.crop].ppf) * live; lam[i] += (lit - lam[i]) * ease; const q = lam[i]; v.set(1.32 * q + .13 * hotel, 1.08 * q + .13 * hotel, 1.12 * q + .14 * hotel); return; }
      let q = hotel * (id === 'bunks' ? .55 : 1); if (hotel < .5 && hotel > .02) q *= .6 + .4 * Math.sin(this.t * 23 + i) * Math.sin(this.t * 7.3); lam[i] += (q - lam[i]) * ease; const e = 1 - sm(.35, .75, hotel); v.set(1.62 * lam[i] + .05 * e, 1.42 * lam[i], 1.1 * lam[i]); });
    if (s.power.wantOf) { const q = w.lamps > 0 ? g.lamps / w.lamps * s.light : null; if (q !== null) this.farmAvg = lerp(this.farmAvg || 0, q, Math.min(1, dt * 3)); else if (!s.on.lamps || !s.ok.lamps || s.shut) this.farmAvg = lerp(this.farmAvg || 0, 0, Math.min(1, dt * 3)); }
    S.uHaze.value += (clamp((s.ppc - .45) / 8, 0, 1) - S.uHaze.value) * ease; S.uFrost.value += (clamp((8 - s.home.T) / 24, 0, 1) - S.uFrost.value) * ease; S.uHeat.value += (clamp((s.home.T - 26) / 16, 0, 1) - S.uHeat.value) * ease;

    this.fans.forEach((q, i) => { const on = s.on[q.by] && s.ok[q.by] && hotel > .1 ? 1 : 0; q.v = (q.v ?? on) + (on - (q.v ?? on)) * Math.min(1, dt * 1.2); q.a += dt * 7 * q.v; this.fan.set(i, q.x, q.y, q.z, q.s, q.s, q.s, { rz: q.a }); }); this.fan.done();
    const set = (l, v) => { this.liq[l].uLevel.value += (v - this.liq[l].uLevel.value) * Math.min(1, dt * 4); }; set('clean', clamp(s.clean / N.cleanTank, 0, 1) * .97); set('dirty', clamp(s.dirty / 40000, 0, 1) * .95 + .02); set('o2', clamp(s.o2 / N.o2Tank, 0, 1) * .96 + .02);
    const bat = s.battery / N.batteryKwh * this.racks.length * 8; this.led.m.count = Math.round(clamp(bat, 0, this.racks.length * 8)); this.racks.length && this.led.m;
    this.box.m.count = Math.round(clamp(s.food / (63 * 150), 0, 1) * this.crates.length); this.spare.m.count = clamp(s.spares, 0, 20);
    { const L = this.plan.rooms.lift, rider = this.people.p.find(p => p.path.length && p.path[0][3]); if (rider) this.car.position.y += clamp(rider.fy - this.car.position.y, -dt * 12, dt * 12); this.rope.position.set(this.car.position.x, this.car.position.y + 2.7, 0); this.rope.scale.y = Math.max(.01, .2 - this.rope.position.y); }
    const burn = s.flow.burnt > 1 ? 1 : 0; for (let i = 0; i < 3; i++) this.flame.set(i, this.fire.x - .22 + i * .22, this.fire.y - .3, -3.2, burn, burn * (.8 + .4 * Math.sin(this.t * 11 + i * 2)), burn); this.flame.done();
    const fl = this.flows, mv = (k, on, v) => { fl[k].uOn.value += ((on ? 1 : 0) - fl[k].uOn.value) * ease; fl[k].uGo.value += dt * v * fl[k].uOn.value; }; mv('water', s.clean > 10 && hotel > .1, .8); mv('air', s.on.scrubber && s.ok.scrubber && hotel > .1 || s.door, .7); mv('power', s.power.solar + s.power.nuclear > 5 || s.battery > 50, 1.6);
    this.bulbU.value = 1.05 + Math.min(.6, s.step / 48 / 1000);

    if (Math.abs(s.dust - this.dustShown) > .015) { this.dustShown = s.dust; const c = (this._pc ||= new T.Color()), d = (this._pd ||= new T.Color('#8a5232')); for (let i = 0; i < this.panels.length; i++) { c.set('#1b2a49').lerp(d, clamp(s.dust * 1.25, 0, .95)); this.pan.col.setXYZ(i, c.r, c.g, c.b); } this.pan.col.needsUpdate = true; }
    { const D = this._o ||= new T.Object3D(), ln = clamp(1.3 / Math.max(.22, up), 0, 5) , ox = -S.uSun.value.x * ln; let i = 0; for (const [x, z] of this.panels) { D.position.set(x + ox, .03, z - .9); D.scale.set(4.4, 1, 2.6); D.updateMatrix(); this.shade.setMatrixAt(i++, D.matrix); } this.shade.count = i; this.shade.instanceMatrix.needsUpdate = true; this.shadeA.value = .5 * day * direct; }
    // ships come down one after another
    { const n = this.shipWant || 0, wide = this.plan === WIDE; for (let i = 0; i < 28; i++) { const y = this.shipY[i] ?? (i < n && this.t < .2 ? 0 : 160), goal = i < n ? 0 : 160; const ny = goal === 0 ? Math.max(0, y - Math.max(.6, y * 1.9) * dt * 1.7) : Math.min(160, y + Math.max(8, y * 2.2) * dt); this.shipY[i] = ny; const rowN = wide ? 14 : 7, col = i % rowN, rw = Math.floor(i / rowN); if (ny > 150) this.ship.hide(i); else this.ship.set(i, wide ? this.shipX + 34 - col * 9.2 - rw * 4 : 27 - col * 9.4 - rw * 3, ny, -(wide ? 150 : 145) - rw * 16, wide ? .85 : .6, wide ? .85 : .5, .85); } this.ship.done(); }
    const gone = 100 - s.living; if (gone !== this.goneShown) { this.goneShown = gone; for (let i = 0; i < 100; i++) if (i < gone) this.stone.set(i, this.graves.x - (i % 20) * (this.plan === WIDE ? .95 : .62), 0, this.graves.z - Math.floor(i / 20) * 1.1, 1.25, 1.25, 1.25, { ry: i }); else this.stone.hide(i); this.stone.done(); }
    if ((this.leafAt -= dt) < 0) { this.leafAt = .12; this.drawPlants(s); }
    this.people.frame(s, dt, this.clock, o); this.look(dt); this.r.render(this.scene, this.cam);
  }

  // ---------- camera ----------
  size(w, h, pad = { t: 0, b: 0, r: 0, l: 0 }) { this.W = w; this.H = h; this.pad = pad; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.fit(); }
  fit() { const p = this.plan, v = this.view, t = Math.tan(this.cam.fov / 2 * Math.PI / 180), fw = p.half * 2 + (p === WIDE ? 3 : .8), pw = this.W - this.pad.l - this.pad.r, ph = this.H - this.pad.t - this.pad.b, dW = fw / (2 * t * this.cam.aspect) * (this.W / pw), dH = (p.top - p.bottom) / (2 * t) * (this.H / ph); this.base = Math.max(dW, dH); this.full = dW >= dH; }
  head() { return this.plan === TALL ? 96 : 118; }   // room for the headline when zoomed in
  home() { this.view.tz = 1; this.view.tx = 0; this.view.ty = 0; this.focus = null; }
  goTo(id, zoom) { const b = this.plan.rooms[id]; if (!b) { const a = this.anchors[id]; if (a) { this.view.tx = a.x; this.view.ty = a.y; this.view.tz = 1 / (zoom || 2.4); } return; } this.focus = id; this.view.tx = b.x; this.view.ty = b.y + b.h / 2 + 0; const t = Math.tan(this.cam.fov / 2 * Math.PI / 180); const d = Math.max((b.w + 3) / (2 * t * this.cam.aspect), (b.h + 1.2) / (2 * t) * this.H / Math.max(120, this.H - this.pad.b - this.head())); this.view.tz = clamp(d / this.base * (zoom ? 1 / zoom : 1), .14, 1); }
  look(dt) {
    const v = this.view, e = 1 - Math.exp(-dt * 5.5); v.z += (v.tz - v.z) * e; v.x += (v.tx - v.x) * e; v.y += (v.ty - v.y) * e; const p = this.plan, c = this.cam, d = this.base * v.z, t = Math.tan(c.fov / 2 * Math.PI / 180), k = clamp((v.z - .5) / .5, 0, 1);
    const seen = 2 * t * d, mid = p.top - (this.pad.t / this.H) * 0 - seen / 2 + (this.pad.t / this.H) * seen * .0; const hy = Math.max(mid, (p.top + p.bottom) / 2 - (this.pad.b - this.pad.t) / this.H * seen / 2);
    const y = lerp(v.y - (this.pad.b - this.head()) / this.H * seen / 2, hy, k * k), x = lerp(v.x, 0, k * k * .85) + (this.pad.r - this.pad.l) / this.W * seen * c.aspect / 2; const eye = lerp(y + 2, 8.4, sm(.35, 1, v.z)); c.position.set(x + (this.sway || 0) * 6 * v.z, eye, d); c.lookAt(x, eye, 0); c.updateProjectionMatrix(); const f = (eye - y) / (t * d); c.projectionMatrix.elements[9] = -f; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld();   // shifted lens: verticals stay vertical, like a museum photograph
  }
  screen(x, y, z = 0) { const q = this._v ||= new T.Vector3(); q.set(x, y, z).project(this.cam); return [(q.x * .5 + .5) * this.W, (-q.y * .5 + .5) * this.H]; }
  at(px, py) { const q = new T.Vector3(px / this.W * 2 - 1, -(py / this.H * 2 - 1), .5).unproject(this.cam), c = this.cam.position, k = -c.z / (q.z - c.z); return [c.x + (q.x - c.x) * k, c.y + (q.y - c.y) * k]; }
  roomAt(px, py) { const [x, y] = this.at(px, py); for (const id in this.plan.rooms) { const b = this.plan.rooms[id]; if (x > b.x0 && x < b.x1 && y > b.y && y < b.y + b.h) return id; } return y > 0 ? 'out' : null; }
}
