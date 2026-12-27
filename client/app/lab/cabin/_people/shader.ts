/* One shader for every figurine: painted clay.
   Depth comes from three things, none of which costs a texture: occlusion baked into every vertex, a fine grain worked
   out per pixel (it roughens the light as well as the colour, and fades out when the figure is small), and a roughness
   per material, itself a little uneven: matte clay and cloth, some gloss on hair, more on spectacles, zari and gold.
   Each vertex carries how far it is from up to four materials (aMat) and occlusion plus three pattern weights (aPat).
   The paint is decided per pixel from those, so edges, borders and motifs stay crisp at any distance. */

export const VERT = /* glsl */ `
attribute vec4 aMat;
attribute vec4 aPat;
varying vec3 vAt;      // where on the figure, in its own metres
varying vec3 vFacing;  // the normal in the figure's own space
varying vec3 vNormal;  // the normal as the camera sees it
varying vec3 vView;
varying vec4 vMat;
varying vec4 vPat;
void main() {
  vAt = position;
  vFacing = normal;
  vNormal = normalMatrix * normal;
  vec4 seen = modelViewMatrix * vec4(position, 1.0);
  vView = seen.xyz;
  vMat = aMat;
  vPat = aPat;
  gl_Position = projectionMatrix * seen;
}`;

export const FRAG = /* glsl */ `
#include <common>
#include <lights_pars_begin>
uniform vec3 uPaint[4];
uniform vec4 uCloth;  // which of the four materials is the patterned cloth, edged with a border, skin, hair, shiny
uniform vec4 uEdged;
uniform vec4 uSkin;
uniform vec4 uHair;
uniform vec4 uShiny;
uniform vec4 uRough;  // how matte each of the four materials is: 1 is dry clay, 0 is glass
uniform mat3 normalMatrix;
uniform float uHands; // 1 on a body: the lines between the fingers are painted where the mesh says a hand is
uniform float uWeave; // how the cloth is painted: 0 zari and butis, 1 handloom with a plain border, 2 checks, 3 plain, 4 khadi
uniform vec3 uZari;
uniform vec3 uTrim;
uniform sampler2D uFace;
uniform vec4 uFaceRect;  // x, y, width, height on the front of the head
uniform vec2 uFaceCell;
uniform float uFaceOn;
uniform float uSoft;  // 1 on one of the softer women's heads of round 3, and nowhere else: hair with light and dark in it
uniform float uEdge;  // on those heads: how wide the soft edge between skin and hair is, in the mesh's paint distances
uniform float uGrey;  // on those heads: how much grey is in the hair at the temples, as a few fine streaks
varying vec3 vAt;
varying vec3 vFacing;
varying vec3 vNormal;
varying vec3 vView;
varying vec4 vMat;
varying vec4 vPat;

float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float cloud(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
/** 1 below the edge, 0 above it, one pixel soft. */
float under(float edge, float x) { float a = max(fwidth(x), 1e-5); return 1.0 - smoothstep(edge - a, edge + a, x); }

void main() {
  vec3 n = normalize(vNormal), v = normalize(-vView);

  // which paint: the nearest material wins, and a brush never keeps a perfectly straight line
  float wobble = (cloud(vAt * 55.0) - 0.5) * 0.02;
  vec4 w = vec4(1.0, 0.0, 0.0, 0.0);
  float best = vMat.x;
  for (int i = 1; i < 4; i++) {
    float d = best - vMat[i] + wobble, soft = max(fwidth(d), 1e-5);
    // on the softer heads no edge of paint is a cut line: it is steadier, and wide enough that the mesh's corners do not show in it as a saw
    if (uSoft > 0.5) { d -= 0.7 * wobble; soft = max(1.6 * soft, i == 1 ? uEdge : 0.0); }
    vec4 one = vec4(0.0); one[i] = 1.0;
    w = mix(w, one, smoothstep(-1.0, 1.0, d / soft));
    best = min(best, vMat[i]);
  }
  vec3 paint = uPaint[0] * w.x + uPaint[1] * w.y + uPaint[2] * w.z + uPaint[3] * w.w;
  float cloth = dot(w, uCloth), edged = dot(w, uEdged), skin = dot(w, uSkin), hair = dot(w, uHair);
  float gloss = 1.0 + 1.2 * dot(w, uShiny), metal = 0.0;
  // a pattern is laid flat on whichever way the cloth faces
  vec2 across = abs(vFacing.y) > 0.7 ? vAt.xz : abs(vFacing.x) > abs(vFacing.z) ? vAt.zy : vAt.xy;

  if (edged > 0.001) {
    // zari: a band along every edge of the saree, a thread inside it, and small butis over the rest
    float b = vPat.y;
    float band = under(0.43, b), thread = under(0.61, b) - under(0.54, b);
    float around = atan(vAt.x, vAt.z) / 6.2831853;
    // butis are set out round a standing figure; on a seated one, across whichever way the cloth faces
    vec2 g = vPat.w > 0.5 ? vec2(around * 22.0, vAt.y / 0.068) : across / vec2(0.062, 0.068);
    g.x += 0.5 * mod(floor(g.y), 2.0);
    vec2 c = (fract(g) - 0.5) * vec2(0.062, 0.068);
    float buti = under(0.0105, abs(c.x) + abs(c.y)) * (1.0 - under(0.78, b)) * cloth * step(uWeave, 0.5);
    // a handloom border is the pale thread, wide, with two dark lines in it
    if (uWeave > 0.5) { band = under(0.62, b); thread = 0.0; }
    float twist = 0.5 + 0.5 * sin(around * 900.0 + vAt.y * 260.0);
    float fine = 1.0 - smoothstep(0.15, 0.7, fwidth(vAt.y) * 260.0);
    vec3 gold = uZari * (0.86 + 0.2 * twist * fine);
    float zari = max(max(band, thread), buti);
    if (uWeave > 0.5) gold = mix(uTrim, uPaint[1], under(0.5, b) - under(0.42, b) + under(0.2, b) - under(0.12, b));
    // the weave: fine threads both ways, lost when she is small
    float weave = sin(vAt.y * 1500.0) * sin(around * 9000.0);
    float near = 1.0 - smoothstep(0.1, 0.5, fwidth(vAt.y) * 1500.0);
    vec3 woven = mix(uPaint[0], uTrim, 0.5 + 0.5 * weave) ;
    vec3 body = mix(paint, woven, 0.16 * near * cloth);
    paint = mix(paint, mix(body, gold, zari), edged);
    gloss += 1.6 * zari * edged * step(uWeave, 0.5);
    metal = zari * edged * step(uWeave, 0.5);
  }

  if (uWeave > 1.5 && uWeave < 2.5) {
    // gingham: pale threads both ways, palest where they cross
    vec2 q = across / 0.036, f = abs(fract(q) - 0.5);
    float a = max(max(fwidth(q.x), fwidth(q.y)), 1e-5);
    vec2 on = smoothstep(0.25 - a, 0.25 + a, f);
    paint = mix(paint, mix(uPaint[0], uTrim, 0.5 * (on.x + on.y)), cloth);
  }
  if (uWeave > 3.5) paint *= 1.0 + cloth * (0.09 * (cloud(vAt * vec3(26.0, 460.0, 26.0)) - 0.5) + 0.06 * (cloud(vAt * vec3(460.0, 26.0, 460.0)) - 0.5)); // khadi: slubs in the yarn

  if (hair > 0.001) {
    // combed strands: the baked comb angle, read as fine and coarse streaks
    vec2 cs = vPat.zw * 2.0 - 1.0;
    float a = atan(cs.y, cs.x), sure = smoothstep(0.2, 0.55, length(cs));
    if (uSoft > 0.5) {
      // her hair lies in locks, as it is sculpted (see herHair3 in scripts/people/head.mjs): the back of a lock is lighter and the valley between two
      // darker, the strands in it are fine, a few of them catch the light as a warm brown, and it has a soft sheen and no hard shine.
      // Everyone else's hair is painted as it always was, below
      float lock = 0.5 + 0.3 * cos(a * 5.0 + 1.0) + 0.22 * cos(a * 8.0 + 0.3) + 0.13 * cos(a * 13.0 + 2.3);
      float fine = 0.5 + 0.3 * sin(a * 29.0 + 2.0 * sin(a * 6.0)) + 0.2 * sin(a * 67.0 + 1.3);
      float lit = clamp(0.72 * fine + 0.28 * lock, 0.0, 1.0);
      paint = mix(paint, paint * (0.56 + 0.8 * lit * lit) + vec3(0.04, 0.018, 0.004) * lit * lit, hair * sure);
      // the first grey: a few fine strands at the temples, and nowhere else
      // (and only where a strand is wider than a pixel: smaller than that they are grain, not hair)
      float strand = smoothstep(0.975, 0.998, 0.5 + 0.5 * sin(a * 23.0 + 0.7)) * smoothstep(0.08, 0.1, abs(vAt.x)) * smoothstep(0.185, 0.21, vAt.y) * smoothstep(0.31, 0.26, vAt.y) * smoothstep(-0.03, 0.01, vAt.z)
        * (1.0 - smoothstep(0.0009, 0.0022, length(fwidth(vAt))));
      paint = mix(paint, vec3(0.4, 0.38, 0.36), 0.8 * uGrey * strand * hair * sure);
      gloss += hair * (0.4 * lit - 0.7);
    } else {
      float strand = 0.5 + 0.3 * sin(a * 17.0 + 1.7 * sin(a * 5.0)) + 0.2 * sin(a * 31.0 + 0.8);
      paint *= mix(1.0, 0.66 + 0.72 * strand, hair * sure);
      gloss += 1.4 * hair * strand;
    }
  }

  if (uHands > 0.5) {
    // the lines between the fingers: a mitten of clay, and the painter's brush
    float u = vPat.z * 4.0, on = smoothstep(0.55, 0.9, vPat.w) * step(0.4, u) * step(u, 3.6);
    paint *= 1.0 - 0.34 * under(0.075, abs(fract(u + 0.5) - 0.5)) * on * skin;
    // a thin chain at the neck: the mesh marks where one may lie (a half in the last weight) and how far from it a point is
    float zone = 1.0 - smoothstep(0.08, 0.3, abs(vPat.w - 0.5));
    float link = under(0.026, abs(vPat.y - 0.5)) * zone * skin;
    paint = mix(paint, uZari * (0.82 + 0.26 * sin(vAt.x * 1100.0)), link);
    metal = max(metal, link);
  }

  if (uFaceOn > 0.5) {
    vec2 uv = (vAt.xy - uFaceRect.xy) / uFaceRect.zw;
    vec2 edge = smoothstep(0.0, 0.06, uv) * smoothstep(0.0, 0.06, 1.0 - uv);
    float on = edge.x * edge.y * skin * smoothstep(0.05, 0.3, vFacing.z);
    paint = mix(paint, texture2D(uFace, (uFaceCell + clamp(uv, 0.0, 1.0)) * 0.5).rgb, on);
  }

  // hand-painted: the colour is never quite even, and the brush ran mostly up and down
  paint *= 0.94 + 0.1 * cloud(vAt * 15.0) + 0.05 * cloud(vAt * vec3(70.0, 10.0, 70.0));

  // roughness, never quite even; and the grain of the clay, which only the matte parts have
  float rough = mix(clamp(dot(w, uRough) + 0.16 * (cloud(vAt * 48.0) - 0.5), 0.06, 1.0), 0.16, metal);
  float grain = rough * (1.0 - smoothstep(0.0008, 0.003, length(fwidth(vAt))));
  vec3 gp = vAt * 430.0;
  // where the grain has faded out (a small figure, a phone's fewer pixels) its four samples are not taken at all
  float g0 = 0.5;
  if (grain > 0.02) {
    g0 = cloud(gp);
    float deep = 0.42;
    if (uSoft > 0.5) deep *= 1.0 - 0.55 * skin; // her skin is smoother clay: less of the grain, on those heads only
    n = normalize(n - normalMatrix * (vec3(cloud(gp + vec3(0.7, 0.0, 0.0)), cloud(gp + vec3(0.0, 0.7, 0.0)), cloud(gp + vec3(0.0, 0.0, 0.7))) - g0) * deep * grain);
  }
  paint *= 1.0 + (g0 - 0.5) * 0.07 * grain;

  vec3 key = vec3(0.0), keyFrom = vec3(0.0, 1.0, 0.0), sky = vec3(0.0);
  #if NUM_DIR_LIGHTS > 0
    key = directionalLights[0].color; keyFrom = directionalLights[0].direction;
  #endif
  #if NUM_HEMI_LIGHTS > 0
    sky = getHemisphereLightIrradiance(hemisphereLights[0], n);
  #endif

  // wrapped light, so the turn from lit to shaded is soft, as on matte clay
  float open = vPat.x * vPat.x * (3.0 - 2.0 * vPat.x);
  float lit = max((dot(n, keyFrom) + 0.42) / 1.42, 0.0);
  // the light on the turning edges: sky. On the softer heads her hair is one dark warm mass: the light on it is evened out over crown, side and
  // front, the sky on it is warm, and almost none of it is left on the edge, where it turned the hair into a grey hood. Her skin keeps half its edge
  vec3 edge = sky;
  if (uSoft > 0.5) {
    lit = mix(lit, 0.5, 0.6 * hair);
    sky *= mix(vec3(1.0), vec3(0.62, 0.5, 0.4), hair);
    edge = sky * mix(vec3(1.0), vec3(0.3, 0.2, 0.12), hair) * (1.0 - 0.5 * skin);
  }
  // in a crease the paint pools: deeper and a little warmer, not just darker
  vec3 pooled = mix(paint * paint * vec3(1.25, 1.0, 0.92), paint, 0.25 + 0.75 * open);
  vec3 colour = pooled * (key * lit * mix(0.5, 1.0, open) + sky * mix(0.3, 1.0, open)) * RECIPROCAL_PI;

  // the highlight from the key light, tight and bright where the surface is smooth and broad and faint where it is matte; and a little sky on the turning edges
  float facing = max(dot(n, normalize(keyFrom + v)), 0.0);
  float sheen = (mix(1.5, 0.2, rough) * pow(facing, mix(140.0, 14.0, rough)) + 0.08 * pow(facing, 6.0)) * step(0.0, dot(n, keyFrom));
  float rim = pow(1.0 - max(dot(n, v), 0.0), 4.0);
  colour += (key * sheen * 0.3 * gloss + edge * rim * mix(0.46, 0.2, rough)) * open * RECIPROCAL_PI;

  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
}`;
