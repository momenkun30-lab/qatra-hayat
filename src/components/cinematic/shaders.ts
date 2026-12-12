/* برامج GPU للمشهد السينمائي (GLSL ES 3.00 / WebGL2) */

const NOISE = /* glsl */ `
float hash3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  float a = mix(mix(hash3(i), hash3(i+vec3(1,0,0)), f.x), mix(hash3(i+vec3(0,1,0)), hash3(i+vec3(1,1,0)), f.x), f.y);
  float b = mix(mix(hash3(i+vec3(0,0,1)), hash3(i+vec3(1,0,1)), f.x), mix(hash3(i+vec3(0,1,1)), hash3(i+vec3(1,1,1)), f.x), f.y);
  return mix(a, b, f.z);
}
float fbm(vec3 p){ float a = 0.5, s = 0.0; for(int i = 0; i < 4; i++){ s += a*n3(p); p *= 2.03; a *= 0.5; } return s; }
`;

export const FULLSCREEN_VS = /* glsl */ `#version 300 es
const vec2 P[3] = vec2[3](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));
out vec2 vUv;
void main(){ vec2 p = P[gl_VertexID]; vUv = p*0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

/** خلفية مجهرية دافئة مع أشعة ضوء حجمية */
export const BG_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform float uTime, uAspect, uBeam;
uniform vec3 uFogCol;
float h1(float n){ return fract(sin(n)*43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); return mix(h1(i), h1(i+1.0), f*f*(3.0-2.0*f)); }
void main(){
  vec2 p = vUv - 0.5; p.x *= uAspect;
  vec3 c = mix(vec3(0.016,0.004,0.008), vec3(0.06,0.010,0.020), vUv.y);
  c += vec3(0.32,0.035,0.065) * exp(-dot(p,p)*3.0) * 0.55;
  vec2 d = p - vec2(-0.6*uAspect, 0.78);
  float ang = atan(d.y, d.x);
  float beams = pow(n1(ang*36.0 + uTime*0.12), 4.0) + 0.6*pow(n1(ang*15.0 - uTime*0.07), 5.0);
  c += vec3(1.0,0.46,0.42) * beams * exp(-length(d)*1.05) * 0.38 * uBeam;
  // داخل الشريان: الخلفية بلون ضوء عمق الوعاء حتى لا يظهر طرفه البعيد كفجوة مظلمة
  c = mix(c, uFogCol*2.6, 1.0 - uBeam);
  o = vec4(c, 0.0);
}`;

/** خلايا الدم: غشاء شفاف في البداية ثم جسم أحمر غني بالهيموغلوبين */
export const CELL_VS = /* glsl */ `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec4 aM0;
layout(location=3) in vec4 aM1;
layout(location=4) in vec4 aM2;
layout(location=5) in vec4 aM3;
layout(location=6) in float aTint;
uniform mat4 uVP;
out vec3 vW; out vec3 vN; out float vTint;
void main(){
  mat4 M = mat4(aM0, aM1, aM2, aM3);
  vec4 w = M * vec4(aPos, 1.0);
  vW = w.xyz; vN = mat3(M) * aNor; vTint = aTint;
  gl_Position = uVP * w;
}`;

export const CELL_FS = /* glsl */ `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in float vTint;
out vec4 o;
uniform vec3 uCam, uL, uFogCol;
uniform float uFogDen, uOpacity, uFill, uGlow, uEnv;
uniform vec3 uFwd;
void main(){
  vec3 N = normalize(vN); if(!gl_FrontFacing) N = -N;
  vec3 V = normalize(uCam - vW);
  float ndl = dot(N, uL);
  float wrap = max(0.0, (ndl + 0.5) / 1.5);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.4);
  vec3 deep = vec3(0.42, 0.015, 0.05);
  vec3 rich = vec3(0.86, 0.07, 0.12);
  vec3 film = vec3(1.0, 0.62, 0.66);
  vec3 body = mix(deep, rich, wrap) * vTint;
  float sss = pow(max(dot(V, -uL), 0.0), 3.0) * 0.55 + fres * 0.65;
  vec3 c = body * (0.22 + 0.95*wrap) + rich * sss * 0.55;
  vec3 H = normalize(uL + V);
  c += pow(max(dot(N, H), 0.0), 70.0) * vec3(1.0, 0.86, 0.86) * 0.7;
  // انعكاس بيئي رطب: ضوء نهاية الوعاء ينعكس على سطح الخلية
  vec3 R = reflect(-V, N);
  float rf = max(dot(R, uFwd), 0.0);
  c += (uFogCol*2.6*pow(rf, 3.0) + vec3(1.0, 0.72, 0.7)*pow(rf, 48.0)*0.5) * (0.15 + 0.45*fres) * uEnv;
  vec3 membrane = film * (0.12 + 0.35*wrap) + film * fres * 1.25;
  c = mix(membrane, c, uFill);
  c += uGlow * fres * vec3(1.0, 0.42, 0.45);
  float d = length(uCam - vW);
  c = mix(c, uFogCol, 1.0 - exp(-d * uFogDen));
  float a = mix(0.06 + 0.7*fres, 1.0, uFill) * uOpacity;
  o = vec4(c, a);
}`;

/** جدار الشريان: نسيج عضوي رطب بخلايا بطانية ممتدة وضوء في عمق الوعاء */
export const VESSEL_VS = /* glsl */ `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec2 aUv;
uniform mat4 uVP;
out vec3 vW; out vec3 vN; out vec2 vUv;
void main(){ vW = aPos; vN = aNor; vUv = aUv; gl_Position = uVP * vec4(aPos, 1.0); }`;

export const VESSEL_FS = /* glsl */ `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec2 vUv;
out vec4 o;
uniform vec3 uCam, uFwd, uFogCol;
uniform float uFogDen, uTime, uAlpha;
${NOISE}
void main(){
  vec3 N = normalize(vN);
  vec3 V = normalize(uCam - vW);
  float ar = vUv.y * 6.2831853;
  vec3 ring = vec3(cos(ar), sin(ar), 0.0);
  float f = fbm(vec3(vUv.x*0.9, ring.x*1.8, ring.y*1.8) + vec3(0.0, 0.0, uTime*0.04));
  float cells = smoothstep(0.42, 0.78, fbm(vec3(vUv.x*2.6, ring.x*5.5, ring.y*5.5)));
  float streak = 0.5 + 0.5*sin(ar*38.0 + f*7.0 + vUv.x*0.6);
  vec3 base = mix(vec3(0.30,0.025,0.05), vec3(0.66,0.11,0.15), f);
  base = mix(base, vec3(0.92,0.38,0.40), cells*0.22);
  base *= 0.82 + 0.18*streak;
  vec3 L = normalize(uCam + uFwd*1.5 + vec3(0.0,0.8,0.0) - vW);
  float ndl = max(dot(N, L), 0.0);
  vec3 H = normalize(L + V);
  float sp = pow(max(dot(N, H), 0.0), 36.0) * (0.35 + 0.5*f);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  vec3 c = base*(0.16 + 0.95*ndl) + sp*vec3(1.0,0.74,0.74) + fres*vec3(0.55,0.08,0.12)*0.5;
  float d = length(uCam - vW);
  vec3 fc = uFogCol * (1.0 + 1.8*pow(max(dot(-V, uFwd), 0.0), 9.0));
  c = mix(c, fc, 1.0 - exp(-d * uFogDen));
  o = vec4(c, uAlpha);
}`;

/** الجزيئات: فوسفوليبيدات الغشاء، الهيموغلوبين ومجموعات الهيم، وجسيمات البلازما */
export const POINTS_VS = /* glsl */ `#version 300 es
layout(location=0) in vec3 aA;
layout(location=1) in vec3 aB;
layout(location=2) in vec3 aN;
layout(location=3) in vec4 aS;
uniform mat4 uView, uProj, uModel;
uniform float uT, uGather, uFill, uAlpha, uFocus, uDof, uPix;
uniform int uMode;
out float vAlpha; out float vKind; out float vCoc; out float vSeed;
void main(){
  vec3 world; float k = 1.0;
  if(uMode == 0){
    float l = clamp((uGather - aS.w) / 0.5, 0.0, 1.0);
    k = l < 0.5 ? 4.0*l*l*l : 1.0 - pow(-2.0*l + 2.0, 3.0)/2.0;
    vec3 drift = 0.2*vec3(sin(uT*0.5 + aS.x*6.28), cos(uT*0.37 + aS.x*9.1), sin(uT*0.29 + aS.x*3.7));
    vec3 tgt = (uModel * vec4(aB, 1.0)).xyz;
    vec3 nW = normalize(mat3(uModel) * aN);
    world = mix(aA + drift, tgt, k) + nW*sin(3.14159*k)*(0.35 + 0.6*aS.x);
  } else if(uMode == 1){
    k = smoothstep(aS.w, aS.w + 0.22, uFill);
    vec3 j = 0.01*vec3(sin(uT*2.3 + aS.x*40.0), sin(uT*1.9 + aS.x*23.0), cos(uT*2.1 + aS.x*17.0));
    world = (uModel * vec4(aB*(0.75 + 0.25*k) + j, 1.0)).xyz;
  } else {
    world = aA;
  }
  vec4 v = uView * vec4(world, 1.0);
  float dist = max(-v.z, 0.05);
  float coc = clamp(abs(dist - uFocus) * uDof, 0.0, 1.0);
  gl_Position = uProj * v;
  gl_PointSize = clamp(aS.y * uPix / dist * (1.0 + coc*3.0), 1.0, 72.0);
  float twinkle = aS.z > 3.5 && aS.z < 4.5 ? 0.6 + 0.4*sin(uT*7.0 + aS.x*50.0) : 1.0;
  vAlpha = uAlpha * (uMode == 1 ? k : 1.0) * twinkle / (1.0 + coc*5.0);
  vKind = aS.z; vCoc = coc; vSeed = aS.x;
}`;

export const POINTS_FS = /* glsl */ `#version 300 es
precision mediump float;
in float vAlpha; in float vKind; in float vCoc; in float vSeed;
out vec4 o;
vec3 kindColor(float k){
  if(k < 0.5) return vec3(1.0, 0.80, 0.74);   // رأس الفوسفوليبيد
  if(k < 1.5) return vec3(0.86, 0.40, 0.30);  // الذيل الدهني
  if(k < 2.5) return vec3(0.98, 0.16, 0.22);  // سلسلة ألفا
  if(k < 3.5) return vec3(0.82, 0.22, 0.42);  // سلسلة بيتا
  if(k < 4.5) return vec3(1.0, 0.62, 0.30);   // الحديد في مجموعة الهيم
  if(k < 5.5) return vec3(1.0, 0.58, 0.52);   // البلازما
  return vec3(1.0, 0.95, 0.88);               // عقد الأكتين
}
void main(){
  vec2 c = gl_PointCoord*2.0 - 1.0;
  float r = dot(c, c);
  if(r > 1.0) discard;
  float sharp = exp(-r*3.2);
  float disk = (1.0 - smoothstep(0.72, 1.0, r)) * (0.55 + 0.45*smoothstep(0.2, 0.95, r));
  float s = mix(sharp, disk*0.8, vCoc);
  vec3 col = kindColor(vKind);
  o = vec4(col * s * vAlpha, 1.0);
}`;

/** شبكة السبكترين: خيوط بين عقد الأكتين تنمو على السطح الداخلي للغشاء */
export const LINES_VS = /* glsl */ `#version 300 es
layout(location=0) in vec3 aP;
layout(location=1) in float aR;
uniform mat4 uVP, uModel;
uniform float uReveal, uAlpha, uT;
out float vA;
void main(){
  vec4 w = uModel * vec4(aP, 1.0);
  gl_Position = uVP * w;
  vA = smoothstep(aR, aR + 0.06, uReveal) * uAlpha * (0.7 + 0.3*sin(uT*3.0 + aR*24.0));
}`;

export const LINES_FS = /* glsl */ `#version 300 es
precision mediump float;
in float vA; out vec4 o;
void main(){ o = vec4(vec3(1.0, 0.86, 0.72) * vA * 0.75, 1.0); }`;

/* ── المعالجة اللاحقة: تصغير، تمويه، عمق الميدان، توهّج، تدرّج لوني ── */
export const DOWN_FS = /* glsl */ `#version 300 es
precision mediump float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex; uniform vec2 uTexel;
void main(){
  vec3 c = texture(uTex, vUv + uTexel*vec2(-1.0,-1.0)).rgb + texture(uTex, vUv + uTexel*vec2(1.0,-1.0)).rgb
         + texture(uTex, vUv + uTexel*vec2(-1.0,1.0)).rgb + texture(uTex, vUv + uTexel*vec2(1.0,1.0)).rgb;
  o = vec4(c*0.25, 1.0);
}`;

export const BLUR_FS = /* glsl */ `#version 300 es
precision mediump float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex; uniform vec2 uDir;
void main(){
  vec3 c = texture(uTex, vUv).rgb * 0.227;
  c += (texture(uTex, vUv + uDir*1.385).rgb + texture(uTex, vUv - uDir*1.385).rgb) * 0.316;
  c += (texture(uTex, vUv + uDir*3.231).rgb + texture(uTex, vUv - uDir*3.231).rgb) * 0.070;
  o = vec4(c, 1.0);
}`;

export const COMPOSITE_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uScene, uBlur, uDepth;
uniform vec2 uRes, uLightUv;
uniform mat4 uInvVP, uPrevVP;
uniform vec3 uCellNow, uCellPrev;
uniform int uTaps;
uniform float uNear, uFar, uFocus, uDof, uBloom, uFade, uRed, uTime, uFlash, uMB, uLeak, uLeakX, uRays;
float lin(float z){ float n = z*2.0 - 1.0; return 2.0*uNear*uFar / (uFar + uNear - n*(uFar - uNear)); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x + 0.03)) / (x*(2.43*x + 0.59) + 0.14), 0.0, 1.0); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  float rawDepth = texture(uDepth, vUv).r;
  vec4 sc = texture(uScene, vUv);

  // ضبابية حركة الكاميرا: نعيد بناء موضع البكسل ونسقطه بمصفوفة الإطار السابق.
  // ما يتحرك مع تيار الدم (ألفا = 1) نقيسه بالنسبة للخلية الرئيسية، فتبقى حادة ويخطّ الجدار حولها.
  vec4 wp = uInvVP * vec4(vUv*2.0 - 1.0, rawDepth*2.0 - 1.0, 1.0);
  wp /= wp.w;
  vec3 pw = wp.xyz + sc.a * (uCellPrev - uCellNow);
  vec4 pc = uPrevVP * vec4(pw, 1.0);
  vec2 prevUv = (pc.xy / max(pc.w, 1e-4)) * 0.5 + 0.5;
  vec2 vel = (vUv - prevUv) * uMB;
  if(pc.w <= 0.0) vel = vec2(0.0);
  float vl = length(vel);
  if(vl > 0.055) vel *= 0.055 / vl;
  vec3 s = sc.rgb;
  if(length(vel) > 0.0015){
    s = vec3(0.0);
    for(int i = 0; i < 8; i++){
      if(i >= uTaps) break;
      float f = float(i) / float(uTaps - 1) - 0.5;
      s += texture(uScene, vUv - vel*f).rgb;
    }
    s /= float(uTaps);
  }

  // عمق الميدان: الخلفية والعناصر الشفافة لا تكتب عمقاً فلا نموّهها هنا
  vec3 b = texture(uBlur, vUv).rgb;
  float d = lin(rawDepth);
  float coc = rawDepth > 0.99999 ? 0.0 : clamp(abs(d - uFocus) / max(uFocus, 0.5) * uDof, 0.0, 1.0);
  vec3 c = mix(s, b, coc);
  vec2 off = (vUv - 0.5) * 0.004;
  c.r = mix(c.r, texture(uScene, vUv + off).r, 0.5);
  c.b = mix(c.b, texture(uScene, vUv - off).b, 0.5);
  c += max(b - 0.28, 0.0) * uBloom;

  // أشعة ضوء حجمية من عمق الشريان
  if(uRays > 0.001){
    vec2 dir = uLightUv - vUv;
    float r = 0.0;
    for(int i = 0; i < 10; i++){
      vec3 sm = texture(uBlur, vUv + dir * (float(i) / 10.0) * 0.92).rgb;
      r += max(dot(sm, vec3(0.45, 0.4, 0.15)) - 0.17, 0.0);
    }
    c += vec3(1.0, 0.52, 0.46) * r * 0.11 * uRays;
  }

  // وهج ضوئي ناعم يعبر الشاشة مع انتقالات السوط
  c += vec3(1.0, 0.5, 0.36) * exp(-pow((vUv.x - uLeakX) * 3.2, 2.0)) * uLeak * 0.2;
  c += uFlash * vec3(1.0, 0.55, 0.55);
  c = aces(c * 1.15);
  vec2 q = (vUv - 0.5) * vec2(uRes.x/uRes.y, 1.0);
  c *= mix(0.55, 1.0, smoothstep(1.05, 0.25, length(q)));
  c += (h2(vUv*uRes + fract(uTime)*91.0) - 0.5) * 0.035;
  c = mix(c, vec3(0.784, 0.118, 0.227), uRed);
  o = vec4(c * uFade, 1.0);
}`;
