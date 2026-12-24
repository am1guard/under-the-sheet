// Three.js yalnız WebGL motoru olarak kullanılır: boyanmış 2B katmanlar temel kameradan yansıtılır, kumaş gerçek zamanlıdır.
import * as THREE from '../lib/three.module.js';
import { FOV, KAM, ILERI, YUKARI, HEDEF, EGIM, UZAK, GX, GZ, ZEMIN, DUVAR, KUTU, izdus, kaldir, sikistir, karis } from './sabit.js';

const T = Math.tan(FOV * Math.PI / 360), vec = a => `vec3(${a.map(x => x.toFixed(6)).join(',')})`;
const GLSL_IZDUS = `
const vec3 KAM=${vec(KAM)}, ILERI=${vec(ILERI)}, YUKARI=${vec(YUKARI)};
vec2 izdus(vec3 p){vec3 d=p-KAM;float z=dot(d,ILERI);return vec2((d.x/z/${(T * 16 / 9).toFixed(6)}+1.)*.5,(dot(d,YUKARI)/z/${T.toFixed(6)}+1.)*.5);}
vec3 kaldir(vec2 u,float y){vec3 d=ILERI+(u.x*2.-1.)*${(T * 16 / 9).toFixed(6)}*vec3(1,0,0)+((1.-u.y)*2.-1.)*${T.toFixed(6)}*YUKARI;return KAM+d*((y-KAM.y)/d.y);}
const vec4 KUTU=vec4(${KUTU[0]}./1920.,${KUTU[1]}./1080.,${KUTU[2]}./1920.,${KUTU[3]}./1080.);
vec2 tuval(vec2 s){return vec2((s.x-KUTU.x)/(KUTU.z-KUTU.x),1.-((1.-s.y)-KUTU.y)/(KUTU.w-KUTU.y));}
float gurultu(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 #define H(q) fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453)
 return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
`;
const GOLGE_V_BAS = `#include <common>\n#include <shadowmap_pars_vertex>\n`;
const GOLGE_V = `vec4 worldPosition=modelMatrix*vec4(transformed,1.);\n#include <shadowmap_vertex>\n`;
const GOLGE_F_BAS = `#include <common>\n#include <packing>\n#include <bsdfs>\n#include <lights_pars_begin>\n#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>\n`;
const isikli = (u, vertexShader, fragmentShader, ek = {}) => new THREE.ShaderMaterial({ lights: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...u }, vertexShader, fragmentShader, ...ek });

export const YUVA = 8; // bedene uygulanan yerel kıpırtı sayısı

export class Sahne {
  constructor(kap) {
    const r = this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; kap.appendChild(r.domElement); this.kap = kap; this.tuvalEl = r.domElement;
    this.s = new THREE.Scene(); this.k = new THREE.PerspectiveCamera(FOV, 16 / 9, .1, 12); this.ust = new THREE.Scene(); this.uk = new THREE.OrthographicCamera(0, 1920, 0, 1080, -10, 10);
    this.o = { isik: { value: 1 }, t: { value: 0 }, korku: { value: 0 }, sallanti: { value: 0 }, karart: { value: 1 }, kizil: { value: 0 }, bulanik: { value: 0 } };
    this.arac = new THREE.Group(); this.s.add(this.arac); this.yakin = 0; this.odak = [0, .1, 0]; this.bak = [0, 0]; this.bakH = [0, 0]; this.yakinH = 0; this.odakH = [0, 0]; this.egil = 0;
    const g = this.gunes = new THREE.DirectionalLight(0xffffff, 1); g.castShadow = true; g.shadow.mapSize.set(1024, 1024); Object.assign(g.shadow.camera, { left: -1.35, right: 1.35, top: 1.1, bottom: -1.1, near: .5, far: 4.5 }); g.shadow.bias = -.004; g.shadow.normalBias = .012; g.shadow.radius = 4;
    this.arac.add(g, g.target); g.position.set(-.75, 2.3, .35); this.kalite = 1; this.izd = izdus;
    this.hedef = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.UnsignedByteType }); this._post(); this.siyah = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); this.siyah.needsUpdate = true;
  }
  _post() {
    this.pm = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { g: { value: this.hedef.texture }, oran: { value: 1.78 }, px: { value: new THREE.Vector2() }, ...this.o }, vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: `
      varying vec2 v;uniform sampler2D g;uniform float t,korku,karart,kizil,oran,bulanik,sallanti;uniform vec2 px;
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){vec2 c=v-.5;float r=dot(c*vec2(1.,.8),c*vec2(1.,.8));
        vec2 u=v+c*r*(.018+.05*korku);float sat=h(vec2(floor(v.y*px.y*.33),floor(t*13.)));u.x+=(sat>.995?1.:0.)*.0016+sin(v.y*40.+t*9.)*.0012*korku;
        float k=(.0009+.006*korku)*(1.+r*6.);vec3 a=vec3(texture2D(g,u+c*k).r,texture2D(g,u).g,texture2D(g,u-c*k).b);
        if(bulanik>.01){vec3 s=vec3(0);for(int i=0;i<12;i++){float o=float(i)*2.399;s+=texture2D(g,u+vec2(cos(o),sin(o)*oran)*sqrt(float(i)+.5)*.0035*bulanik).rgb;}a=mix(a,s/12.,min(1.,bulanik));}
        float l=dot(a,vec3(.3,.58,.12));a=mix(vec3(l),a,.9-.35*korku);a=mix(a,a*vec3(.93,1.02,1.01),.8);
        float gr=h(floor(v*px*.75)+floor(t*20.)*17.3)-.5,gk=h(floor(v*px*.25)+floor(t*20.)*7.1)-.5;a+=(gr*.075+gk*.03)*(1.-l*.55);
        a*=1.-smoothstep(.1,.52,r)*(.72+.25*korku);a*=mix(vec3(1.),vec3(.95,.38,.3),kizil*smoothstep(.04,.34,r));a*=1.+.012*sin(t*87.);
        gl_FragColor=vec4(a*karart,1.);}` });
    this.ps = new THREE.Scene(); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.pm); m.frustumCulled = false; this.ps.add(m); this.pk = new THREE.Camera();
  }
  kur(D) { // D: doku sözlüğü
    const o = this.o; this.D = D;
    // Oda: boyalı arka plan, gerçek zemin ve duvar düzlemlerine temel kameradan yansıtılır; kamera oynayınca paralaks doğru çıkar
    this.odaU = { a: { value: D.oda }, b: { value: D.oda }, k: { value: 0 }, x: { value: 0 }, gol: { value: 1 }, isik: o.isik };
    const oda = new THREE.ShaderMaterial({ uniforms: this.odaU, vertexShader: `varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `${GLSL_IZDUS}
      varying vec3 p;uniform sampler2D a,b;uniform float k,x,gol,isik;void main(){vec2 u=clamp(izdus(p),.002,.998);vec3 c=mix(texture2D(a,u).rgb,texture2D(b,u).rgb,k);
      if(p.y<${(ZEMIN + .02).toFixed(3)}){vec2 q=abs(vec2(p.x-x-.1,p.z+.03))-vec2(.85,.26);float d=length(max(q,0.));c*=1.-gol*.78*exp(-d*d*9.);}
      gl_FragColor=vec4(c*isik,1.);}` });
    const z = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.2), oda); z.rotation.x = -Math.PI / 2; z.position.set(0, ZEMIN, DUVAR + 2.1); const d = new THREE.Mesh(new THREE.PlaneGeometry(9, 3), oda); d.position.set(0, ZEMIN + 1.5, DUVAR); this.s.add(z, d);
    // Sedye
    this.sedU = { a: { value: D.sedye }, m: { value: this.siyah }, mv: { value: 0 }, isik: o.isik };
    const sed = isikli(this.sedU, `${GOLGE_V_BAS}varying vec3 p;void main(){p=position;vec3 transformed=position;vec3 transformedNormal=normalize(normalMatrix*normal);${GOLGE_V}vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;mv.z-=.05;vec4 yk=projectionMatrix*mv;gl_Position.z=yk.z/yk.w*gl_Position.w;}`, `${GOLGE_F_BAS}${GLSL_IZDUS}
      varying vec3 p;uniform sampler2D a,m;uniform float mv,isik;void main(){vec2 s=izdus(p);vec4 c=texture2D(a,s);if(c.a<.45)discard;float g=1.;
      if(p.y>-.01){float q=0.;for(int i=0;i<16;i++){float o=float(i)*2.399,r=sqrt(float(i)+.5)*.0052;q+=texture2D(m,tuval(s)+vec2(cos(o)*.7,sin(o))*r+vec2(-.006,.012)).g;}g-=mv*.74*smoothstep(0.,.8,q/16.);}
      g*=mix(.36,1.,getShadowMask());gl_FragColor=vec4(c.rgb*isik*g*1.04,1.);}`);
    const ug = new THREE.PlaneGeometry(2.1, .78); ug.rotateX(-Math.PI / 2); const us = new THREE.Mesh(ug, sed), on = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.0).translate(0, -.5, GZ + .004), sed); us.receiveShadow = on.receiveShadow = true; this.arac.add(us, on); this.sedyeAg = [us, on];
    // Beden
    const NU = 168, NV = 74, bg = new THREE.PlaneGeometry(1, 1, NU - 1, NV - 1); this.NU = NU; this.NV = NV; bg.setAttribute('h', new THREE.BufferAttribute(this.hA = new Float32Array(NU * NV), 1)); bg.setAttribute('h2', new THREE.BufferAttribute(this.hB = new Float32Array(NU * NV), 1));
    this.bedU = { a: { value: this.siyah }, b: { value: this.siyah }, k: { value: 0 }, yer: { value: Array.from({ length: YUVA }, () => new THREE.Vector4(0, 0, 1, 1)) }, it: { value: Array.from({ length: YUVA }, () => new THREE.Vector3()) }, yuvarla: { value: 0 }, solgun: { value: 0 }, is: { value: 0 }, don: { value: 0 }, sil: { value: 0 }, isik: o.isik, t: o.t };
    const bv = `attribute float h,h2;varying vec2 u;uniform float k,yuvarla;uniform vec4 yer[${YUVA}];uniform vec3 it[${YUVA}];`;
    const govdeV = `u=uv;vec2 s=vec2(mix(KUTU.x,KUTU.z,uv.x),mix(KUTU.y,KUTU.w,1.-uv.y));float y=mix(h,h2,k);vec3 transformed=kaldir(s,y);vec3 e=vec3(0.);for(int i=0;i<${YUVA};i++){vec2 q=(transformed.xz-yer[i].xy)/yer[i].zw;e+=it[i]*exp(-dot(q,q));}
      float bas=1.-smoothstep(-.66,-.56,transformed.x);e.z+=bas*yuvarla*(y-.07);e.y-=bas*abs(yuvarla)*.012;transformed+=e*smoothstep(0.,.02,y);`;
    const bm = isikli(this.bedU, `${GOLGE_V_BAS}${GLSL_IZDUS}${bv}void main(){${govdeV}vec3 transformedNormal=normalize(normalMatrix*vec3(0.,1.,0.));${GOLGE_V}gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}`, `${GOLGE_F_BAS}${GLSL_IZDUS}
      varying vec2 u;uniform sampler2D a,b;uniform float k,solgun,is,don,isik,sil,t;void main(){vec4 p=texture2D(a,u),q=texture2D(b,u);vec4 c=vec4(mix(p.rgb*p.a,q.rgb*q.a,k),mix(p.a,q.a,k));if(c.a<.5||sil>.99)discard;c.rgb/=c.a;
      float l=dot(c.rgb,vec3(.3,.58,.12));c.rgb=mix(c.rgb,vec3(l)*vec3(1.,1.02,.94),solgun);float n=gurultu(u*vec2(22.,14.))*.6+gurultu(u*vec2(70.,44.))*.4;c.rgb=mix(c.rgb,c.rgb*vec3(.2,.17,.15),is*smoothstep(.42,.68,n));c.rgb+=don*vec3(.1,.14,.16)*smoothstep(.45,.8,n);
      gl_FragColor=vec4(c.rgb*isik*mix(.3,1.06,getShadowMask()),1.);}`);
    this.beden = new THREE.Mesh(bg, bm); this.beden.frustumCulled = false; this.beden.receiveShadow = true; this.beden.visible = false; this.arac.add(this.beden);
    this._parcacik(D); this._ustKat(D);
  }
  kumasBagla(ks) {
    const nx = ks.nx * 2 - 1, nz = ks.nz * 2 - 1, n = nx * nz, g = new THREE.BufferGeometry(), idx = new Uint32Array((nx - 1) * (nz - 1) * 6); this.ks = ks; this.kn = [nx, nz];
    this.kp = new Float32Array(n * 3); this.kN = new Float32Array(n * 3); this.kt = new Float32Array(n * 2); this.kc = new Float32Array(n); const uv = new Float32Array(n * 2); let q = 0;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; uv[k * 2] = i / (nx - 1); uv[k * 2 + 1] = j / (nz - 1); if (i < nx - 1 && j < nz - 1) { const a = k, b = k + 1, c = k + nx, d = c + 1; if ((i + j) & 1) { idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; } else { idx[q++] = a; idx[q++] = c; idx[q++] = d; idx[q++] = a; idx[q++] = d; idx[q++] = b; } } }
    const at = (d, s) => { const b = new THREE.BufferAttribute(d, s); b.setUsage(THREE.DynamicDrawUsage); return b; };
    g.setAttribute('position', at(this.kp, 3)); g.setAttribute('normal', at(this.kN, 3)); g.setAttribute('ek', at(this.kt, 2)); g.setAttribute('cuk', at(this.kc, 1)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    this.kumU = { d: { value: this.D.kumas_doku }, b: this.bedU.a, bv: { value: 0 }, islak: { value: 0 }, isik: this.o.isik };
    const m = isikli(this.kumU, `${GOLGE_V_BAS}attribute vec2 ek;attribute float cuk;varying vec3 p,n;varying vec2 u,e;varying float cu;void main(){cu=cuk;p=position;n=normal;u=uv;e=ek;vec3 transformed=position;vec3 transformedNormal=normalize(normalMatrix*normal);${GOLGE_V}vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;mv.z+=.04;vec4 yk=projectionMatrix*mv;gl_Position.z=yk.z/yk.w*gl_Position.w; /* kalın derinlik payı: ten kumaştan sızmaz */}`, `${GOLGE_F_BAS}${GLSL_IZDUS}
      varying vec3 p,n;varying vec2 u,e;varying float cu;uniform sampler2D d,b;uniform float bv,isik,islak;void main(){
      vec3 N=normalize(n);vec3 V=normalize(KAM-p);float yon=gl_FrontFacing?1.:-1.;N*=yon;float dv=dot(N,V);if(dv<.06)N=normalize(N+V*(.06-dv));N=normalize(N*vec3(1.7,1.,1.55));float oy=clamp(cu*yon*55.,-1.,1.);vec2 q=u*vec2(2.28,1.24);
      // ince kırışıklar: sıkışan yerlerde belirginleşir
      float s=clamp(e.y*7.,0.,1.);float w1=gurultu(q*vec2(9.,34.)+3.),w2=gurultu(q*vec2(11.,41.)+vec2(.35,3.)),w3=gurultu(q*vec2(38.,8.)),w4=gurultu(q*vec2(38.,8.)+vec2(1.6,.2));N=normalize(N+vec3((w1-w2),0.,(w3-w4))*(.1+.5*s));
      vec3 doku=texture2D(d,q*.82).rgb,ince=texture2D(d,q*2.6).rgb;vec3 A=mix(doku,doku*ince*1.2,.22);
      vec3 L=normalize(vec3(-.55,1.,.42));float nl=dot(N,L),dif=clamp(nl*.85+.15,0.,1.);dif=mix(dif,smoothstep(.2,1.,dif),.7);
      float firca=gurultu(q*vec2(60.,16.)+N.xz*4.)-.5;dif+=firca*.07;                        // kuru fırça izi
      float g=mix(.42,1.,getShadowMask());float gok=.5+.5*N.y;
      vec3 c=A*(vec3(.72,.79,.75)*dif*g+vec3(.055,.08,.085)*gok+vec3(.03,.035,.04));c*=1.-.62*max(0.,oy)+.22*max(0.,-oy);
      c*=mix(1.06,.66,smoothstep(-1.1,1.1,p.x));c*=mix(1.,.55,smoothstep(-.02,-.6,p.y));
      vec4 B=texture2D(b,tuval(izdus(p)));float dg=e.x*bv*B.a;c=mix(c,c*(B.rgb*1.1+.28),dg*(.24+.5*islak));       // ince pamuktan sezilen ten
      vec2 ke=min(u,1.-u)*vec2(2.28,1.24);float k=min(ke.x,ke.y);c*=1.-.22*smoothstep(.0035,.0,abs(k-.02))-.3*smoothstep(.004,0.,k);
      if(!gl_FrontFacing)c*=.86;gl_FragColor=vec4(c*isik,1.);}`, { side: THREE.DoubleSide });
    m.shadowSide = THREE.DoubleSide; const k = this.kumas = new THREE.Mesh(g, m); k.frustumCulled = false; k.castShadow = k.receiveShadow = true; this.arac.add(k); this.kumasYenile();
  }
  kumasYenile() { // ara noktaları kübik süzgeçle doldurur, normal ve sıkışma hesaplar
    const { ks, kp, kN, kt } = this, [nx, nz] = this.kn, a = ks.nx, b = ks.nz, P = ks.p, t = ks.temas;
    for (let j = 0; j < b; j++) { for (let i = 0; i < a; i++) { const s = (j * a + i) * 3, d = (j * 2 * nx + i * 2) * 3; kp[d] = P[s]; kp[d + 1] = P[s + 1]; kp[d + 2] = P[s + 2]; const e = d / 3 * 2; kt[e] += (t[j * a + i] - kt[e]) * .3; const l = j * a + Math.min(i, a - 2), r = Math.min(j, b - 2) * a + i; const dx = Math.hypot(P[l * 3 + 3] - P[l * 3], P[l * 3 + 4] - P[l * 3 + 1], P[l * 3 + 5] - P[l * 3 + 2]) / ks.sx, dz = Math.hypot(P[(r + a) * 3] - P[r * 3], P[(r + a) * 3 + 1] - P[r * 3 + 1], P[(r + a) * 3 + 2] - P[r * 3 + 2]) / ks.sz; const sk = Math.max(0, 1 - Math.min(dx, dz)); kt[e + 1] += (sk - kt[e + 1]) * .2; }
      for (let i = 0; i < a - 1; i++) { const d = j * 2 * nx + i * 2 + 1, m = i > 0 ? d - 3 : d - 1, q = i < a - 2 ? d + 3 : d + 1; for (let c = 0; c < 3; c++) kp[d * 3 + c] = (9 * (kp[(d - 1) * 3 + c] + kp[(d + 1) * 3 + c]) - kp[m * 3 + c] - kp[q * 3 + c]) / 16; kt[d * 2] = (kt[d * 2 - 2] + kt[d * 2 + 2]) / 2; kt[d * 2 + 1] = (kt[d * 2 - 1] + kt[d * 2 + 3]) / 2; } }
    for (let j = 1; j < nz; j += 2) { const u = j > 1 ? 3 : 1, v = j < nz - 2 ? 3 : 1; for (let i = 0; i < nx; i++) { const d = j * nx + i; for (let c = 0; c < 3; c++) kp[d * 3 + c] = (9 * (kp[(d - nx) * 3 + c] + kp[(d + nx) * 3 + c]) - kp[(d - u * nx) * 3 + c] - kp[(d + v * nx) * 3 + c]) / 16; kt[d * 2] = (kt[(d - nx) * 2] + kt[(d + nx) * 2]) / 2; kt[d * 2 + 1] = (kt[(d - nx) * 2 + 1] + kt[(d + nx) * 2 + 1]) / 2; } }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const d = j * nx + i, l = (i ? d - 1 : d) * 3, r = (i < nx - 1 ? d + 1 : d) * 3, u = (j ? d - nx : d) * 3, v = (j < nz - 1 ? d + nx : d) * 3, ax = kp[r] - kp[l], ay = kp[r + 1] - kp[l + 1], az = kp[r + 2] - kp[l + 2], bx = kp[v] - kp[u], by = kp[v + 1] - kp[u + 1], bz = kp[v + 2] - kp[u + 2]; const X = by * az - bz * ay, Y = bz * ax - bx * az, Z = bx * ay - by * ax, q = 1 / (Math.hypot(X, Y, Z) || 1); kN[d * 3] = X * q; kN[d * 3 + 1] = Y * q; kN[d * 3 + 2] = Z * q; }
    // çukurluk: katların dibini koyulaştırır, sırtını açar (boyanmış hacim hissi)
    const kc = this.kc, R = 4; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const d = j * nx + i, a = (j * nx + Math.max(0, i - R)) * 3, b = (j * nx + Math.min(nx - 1, i + R)) * 3, u = (Math.max(0, j - R) * nx + i) * 3, v = (Math.min(nz - 1, j + R) * nx + i) * 3, q = d * 3; kc[d] = ((kp[a] + kp[b] + kp[u] + kp[v]) / 4 - kp[q]) * kN[q] + ((kp[a + 1] + kp[b + 1] + kp[u + 1] + kp[v + 1]) / 4 - kp[q + 1]) * kN[q + 1] + ((kp[a + 2] + kp[b + 2] + kp[u + 2] + kp[v + 2]) / 4 - kp[q + 2]) * kN[q + 2]; }
    const g = this.kumas.geometry.attributes; g.cuk.needsUpdate = true; g.position.needsUpdate = g.normal.needsUpdate = g.ek.needsUpdate = true;
  }
  _parcacik(D) { // nefes buharı ve yer sisi
    const mk = (doku, w, h, op) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: doku, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: op, side: THREE.DoubleSide }));
    this.buharlar = Array.from({ length: 10 }, () => { const m = mk(D.buhar, 1, 1, 0); m.quaternion.setFromEuler(new THREE.Euler(-EGIM * Math.PI / 180, 0, 0)); m.visible = false; m.renderOrder = 5; this.arac.add(m); return m; });
    this.sisler = [[0, -.66, -.95, 5, 1.3, .32], [.8, -.6, -.55, 4.4, 1.1, .2], [-.6, -.5, .75, 4.2, .9, .13]].map(([x, y, z, w, h, o], i) => { const m = mk(D.sis, w, h, o); m.position.set(x, y, z); m.quaternion.setFromEuler(new THREE.Euler(-EGIM * Math.PI / 180, 0, 0)); m.userData = { x, o, i }; m.renderOrder = 1; this.s.add(m); return m; });
  }
  buharCikar(x, y, z, guc = 1, ters = false) { const m = this.buharlar.find(b => !b.visible); if (!m) return; m.visible = true; m.userData = { t: 0, x, y, z, guc, ters, a: Math.random() * 6 }; }
  _ustKat(D) {
    const mk = d => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).scale(1, -1, 1), new THREE.MeshBasicMaterial({ map: d, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; this.ust.add(m); return m; };
    this.tamA = mk(D.oda); this.tamB = mk(D.oda); this.canavar = mk(D.oda); this.canavar2 = mk(D.oda); this.el = mk(D.el_acik); [this.tamA, this.tamB, this.canavar, this.canavar2, this.el].forEach((m, i) => { m.renderOrder = i; });
  }
  tam(m, doku, { op = 1, olcek = 1, dx = 0, dy = 0, don = 0, ton = 1 } = {}) { m.visible = op > .002 && !!doku; if (!m.visible) return; if (m.material.map !== doku) { m.material.map = doku; m.material.needsUpdate = true; } m.material.opacity = op; m.material.color.setScalar(ton); m.scale.set(1920 * olcek, 1080 * olcek, 1); m.position.set(960 + dx, 540 + dy, 0); m.rotation.z = don; }
  boyut() {
    const W = innerWidth, H = innerHeight, or = Math.max(1.6, W / H), w = W, h = Math.round(W / or), px = Math.min(devicePixelRatio || 1, 2) * this.kalite; this.r.setPixelRatio(1); const pw = Math.round(Math.min(w * px, 2560)), ph = Math.round(pw / or);
    this.r.setSize(pw, ph, false); const c = this.r.domElement.style; c.width = w + 'px'; c.height = h + 'px'; c.position = 'absolute'; c.left = '0'; c.top = (H - h) / 2 + 'px'; this.dik = { x: 0, y: (H - h) / 2, w, h };
    this.hedef.setSize(pw, ph); this.pm.uniforms.px.value.set(pw, ph); this.pm.uniforms.oran.value = or; this.k.aspect = or; const tv = or >= 16 / 9 ? T * 16 / 9 / or : T; this.k.fov = Math.atan(tv) * 360 / Math.PI; this.k.updateProjectionMatrix();
    const uw = or >= 16 / 9 ? 1920 : 1080 * or, uh = uw / or; Object.assign(this.uk, { left: 960 - uw / 2, right: 960 + uw / 2, top: 540 - uh / 2, bottom: 540 + uh / 2 }); this.uk.updateProjectionMatrix(); this.ub = [960 - uw / 2, 540 - uh / 2, uw, uh];
  }
  isaret(cx, cy) { const d = this.dik; return [(cx - d.x) / d.w, (cy - d.y) / d.h]; }
  ustNokta(u, v) { return [this.ub[0] + u * this.ub[2], this.ub[1] + v * this.ub[3]]; }
  isin(u, v) { const q = new THREE.Vector3(u * 2 - 1, 1 - v * 2, .5).unproject(this.k).sub(this.k.position).normalize(), o = this.k.position; return { o: [o.x - this.arac.position.x, o.y, o.z], d: [q.x, q.y, q.z] }; }
  duzlem(u, v, y) { const { o, d } = this.isin(u, v), t = (y - o[1]) / d[1]; return [o[0] + d[0] * t, y, o[2] + d[2] * t]; }
  ekran(x, y, z) { const q = new THREE.Vector3(x + this.arac.position.x, y, z).project(this.k); return [(q.x + 1) / 2, (1 - q.y) / 2]; }
  kumasBul(u, v) { // işaretçinin altındaki kumaş parçacığı (kameraya en yakın olan)
    const { o, d } = this.isin(u, v), p = this.ks.p; let en = 1e9, iy = -1; const kab = this.yakin * .012;
    for (let i = 0, k = 0; i < this.ks.n; i++, k += 3) { const x = p[k] - o[0], y = p[k + 1] - o[1], z = p[k + 2] - o[2], t = x * d[0] + y * d[1] + z * d[2], r2 = x * x + y * y + z * z - t * t; if (r2 < (.032 - kab) ** 2 && t + Math.sqrt(Math.max(0, r2)) * 1.5 < en) { en = t + Math.sqrt(Math.max(0, r2)) * 1.5; iy = i; } }
    if (iy >= 0 && p[iy * 3 + 1] < -.45) return -1; return iy;
  }
  ciz(dt) {
    const o = this.o; o.t.value += dt; const t = o.t.value, y = 1 - Math.exp(-dt * 5); this.yakin += (this.yakinH - this.yakin) * y; for (let i = 0; i < 2; i++) { this.bak[i] += (this.bakH[i] - this.bak[i]) * y; } this.odak[0] += (this.odakH[0] - this.odak[0]) * y; this.odak[2] += (this.odakH[1] - this.odak[2]) * y;
    const q = this.yakin * .62, K = this.k, sal = o.sallanti.value, nx = Math.sin(t * .9) * .003 + Math.sin(t * 31) * .008 * sal, ny = Math.sin(t * 1.3) * .004 + Math.cos(t * 37) * .008 * sal;
    const f = [this.odak[0], .08, this.odak[2]], c = UZAK * .55, p = EGIM * Math.PI / 180, son = [f[0], f[1] + c * Math.sin(p), f[2] + c * Math.cos(p)];
    K.position.set(karis(KAM[0] + this.bak[0] * .055, son[0], q) + nx, karis(KAM[1] - .035 - this.bak[1] * .03, son[1], q) + ny - this.egil * .5, karis(KAM[2] - .045, son[2], q));
    K.rotation.set(-(EGIM * Math.PI / 180) + this.bak[1] * -.018 + this.egil * .25, -this.bak[0] * .02, Math.sin(t * .7) * .0015 + sal * Math.sin(t * 41) * .006, 'YXZ'); K.updateMatrixWorld();
    for (const m of this.buharlar) if (m.visible) { const u = m.userData; u.t += dt; const s = u.ters ? .75 : 2.1, a = u.t / s; if (a >= 1) { m.visible = false; continue; } const g = u.ters ? 1 - a : a, r = (.07 + g * .24) * (.8 + .4 * u.guc); m.scale.set(r * 1.1, r, 1); m.position.set(u.x + (u.ters ? 0 : Math.sin(u.a) * .02 * a), u.y + .03 + g * .2, u.z - g * .03); m.material.opacity = Math.sin(Math.PI * Math.min(1, a * 1.02)) * .62 * u.guc * o.isik.value; m.rotation.z = u.a; }
    for (const m of this.sisler) { const u = m.userData; m.position.x = u.x + Math.sin(t * .06 + u.i * 2) * .5; m.material.opacity = u.o * (.75 + .25 * Math.sin(t * .21 + u.i)) * o.isik.value; }
    this.odaU.x.value = this.arac.position.x; const r = this.r; r.setRenderTarget(this.hedef); r.setClearColor(0x000000, 1); r.clear(); if (!this.sahneGizli) r.render(this.s, K); r.clearDepth(); r.render(this.ust, this.uk); r.setRenderTarget(null); r.render(this.ps, this.pk);
  }
}
export { THREE };
