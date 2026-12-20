// Draws the marble live, so the gold can catch a moving light.
// The white slab carries carved lettering and can split open along its main crack.

const VERTEX = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size, slabSize, light;
uniform float grow, open, fade, blackGrow, hasWhite, hasText, drift;
uniform float crack[128];
uniform sampler2D white, whiteGold, whiteOrder, black, blackGold, blackOrder, letters;
out vec4 colour;

const vec3 BRONZE = vec3(0.357, 0.239, 0.078), GOLD = vec3(0.773, 0.627, 0.349), PALE = vec3(0.965, 0.886, 0.69);

// Same framing as CSS object-fit: cover.
vec2 cover(vec2 p, float zoom) {
  float s = max(size.x / slabSize.x, size.y / slabSize.y) * zoom;
  return (p - size * 0.5) / (slabSize * s) + 0.5;
}
float crackAt(float y) {
  float f = clamp(y, 0.0, 1.0) * 127.0;
  int i = int(min(f, 126.0));
  return mix(crack[i], crack[i + 1], f - float(i));
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float rough(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

// Folded metal leaf: it mirrors a banded room, so each fold flashes from bronze to pale gold.
vec3 metal(vec3 n, vec2 p, float height, float shade) {
  vec2 toLight = (light - p) / size.y;
  vec3 l = normalize(vec3(toLight * 1.5, 0.7));
  vec3 r = 2.0 * n.z * n - vec3(0.0, 0.0, 1.0);
  float spec = max(dot(r, l), 0.0);
  float near = exp(-dot(toLight, toLight) * 2.2);
  float band = 0.5 + 0.5 * sin(r.x * 4.2 - r.y * 5.4 + toLight.x * 3.4 + toLight.y * 2.6 + height * 3.0);
  float t = clamp(0.04 + 0.40 * max(dot(n, l), 0.0) + 0.40 * band + 0.16 * near, 0.0, 1.0) * shade;
  vec3 c = t < 0.55 ? mix(BRONZE, GOLD, t / 0.55) : mix(GOLD, PALE, (t - 0.55) / 0.45);
  return c + pow(spec, 20.0) * (0.25 + 0.75 * near) * shade;
}

vec4 leaf(sampler2D tex, sampler2D order, vec2 uv, vec2 p, float amount) {
  vec2 e = 1.2 / slabSize;
  float h = texture(tex, uv).r;
  float dx = texture(tex, uv + vec2(e.x, 0)).r - texture(tex, uv - vec2(e.x, 0)).r;
  float dy = texture(tex, uv + vec2(0, e.y)).r - texture(tex, uv - vec2(0, e.y)).r;
  vec3 n = normalize(vec3(-dx * 5.5, -dy * 5.5, 1.0));
  float when = texture(order, uv).r * 0.97;
  float shown = smoothstep(amount + 0.004, amount - 0.018, when);
  float front = exp(-abs(when - amount) * 60.0) * step(0.001, amount) * step(amount, 0.999);
  vec3 c = metal(n, p, h, 1.0) + front * vec3(1.0, 0.82, 0.45) * 0.9;
  return vec4(c, smoothstep(0.06, 0.2, h) * shown);
}

// Window light falling across polished stone.
float beams(vec2 p) {
  float u = (p.x * 0.80 + p.y * 0.60) / size.y + drift;
  return 0.5 + 0.28 * sin(u * 3.1) + 0.22 * sin(u * 7.3 + 1.3);
}

vec3 whiteSlab(vec2 p) {
  vec2 uv = cover(p, 1.0);
  vec3 c = texture(white, uv).rgb;
  vec2 d = (light - p) / size.y;
  c *= mix(vec3(0.925, 0.915, 0.90), vec3(1.0), smoothstep(0.25, 0.75, beams(p)));
  c += 0.03 * exp(-dot(d, d) * 4.0);
  vec4 g = leaf(whiteGold, whiteOrder, uv, p, grow);
  c = mix(c, g.rgb, g.a);
  if (hasText > 0.5) {
    // Carved letters: a V-shaped cut lined with dark gold.
    vec2 t = p / size, e = 1.5 / size;
    float a = texture(letters, t).r;
    float dx = textureLod(letters, t + vec2(e.x * 2.0, 0), 2.2).r - textureLod(letters, t - vec2(e.x * 2.0, 0), 2.2).r;
    float dy = textureLod(letters, t + vec2(0, e.y * 2.0), 2.2).r - textureLod(letters, t - vec2(0, e.y * 2.0), 2.2).r;
    vec3 n = normalize(vec3(dx * 2.4, dy * 2.4, 0.8));
    vec3 cut = metal(n, p, 0.4, 0.52) * 0.62;
    // A lit lip below the cut and a soft shadow above it.
    float lip = textureLod(letters, t - vec2(e.x, e.y * 1.4), 1.0).r - textureLod(letters, t + vec2(e.x, e.y * 1.4), 1.0).r;
    c += clamp(lip, 0.0, 1.0) * 0.10 * (1.0 - a);
    c -= clamp(-lip, 0.0, 1.0) * 0.22 * (1.0 - a);
    c = mix(c, cut, a);
  }
  return c;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 buv = cover(p, 1.10 - 0.08 * clamp(open, 0.0, 1.0));
  vec3 under = texture(black, buv).rgb;
  vec2 d = (light - p) / size.y;
  under *= 0.82 + 0.5 * exp(-dot(d, d) * 2.6);
  vec4 bg = leaf(blackGold, blackOrder, buv, p, blackGrow);
  under = mix(under, bg.rgb, bg.a);
  if (hasWhite < 0.5) { colour = vec4(under, 1.0); return; }

  float travel = open * size.x * 0.74;
  vec2 shift = vec2(travel, travel * 0.05);
  vec2 pl = p + shift, pr = p - shift;
  float s = max(size.x / slabSize.x, size.y / slabSize.y) * slabSize.x;
  float el = (crackAt(cover(pl, 1.0).y) - cover(pl, 1.0).x) * s;   // Pixels inside the left half.
  float er = (cover(pr, 1.0).x - crackAt(cover(pr, 1.0).y)) * s;   // Pixels inside the right half.
  vec3 c;
  if (el >= 0.0) c = whiteSlab(pl);
  else if (er >= 0.0) c = whiteSlab(pr);
  else {
    // Between the halves: the broken faces, then their shadow on the black stone.
    float thick = min(open * 260.0, 16.0) * (size.y / 900.0);
    float gap = min(-el, -er);
    float faceWidth = thick * (0.65 + 0.7 * rough(vec2(p.y * 0.05, el < er ? 3.0 : 9.0)));
    under *= 1.0 - 0.75 * exp(-gap / (70.0 * size.y / 900.0));
    if (gap < faceWidth) {
      float k = gap / max(faceWidth, 1.0);
      vec3 n = normalize(vec3((rough(p * 0.11) - 0.5) * 1.6 + (el > er ? -0.5 : 0.5), (rough(p * 0.13 + 7.0) - 0.5) * 1.6, 0.9));
      c = metal(n, p, k, 0.85) * (1.0 - 0.6 * k);
    } else c = under;
  }
  colour = vec4(mix(c, under, fade), 1.0);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

async function picture(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

export async function createSlab(canvas, { split = false, drawLetters } = {}) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("WebGL 2 is not available");

  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const at = (name) => gl.getUniformLocation(program, name);

  const units = { white: 0, whiteGold: 1, whiteOrder: 2, black: 3, blackGold: 4, blackOrder: 5, letters: 6 };
  function upload(name, source) {
    gl.activeTexture(gl.TEXTURE0 + units[name]);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  for (const [name, unit] of Object.entries(units)) gl.uniform1i(at(name), unit);

  const files = { black: "black", blackGold: "black-gold", blackOrder: "black-order" };
  if (split) Object.assign(files, { white: "slab", whiteGold: "slab-gold", whiteOrder: "slab-order" });
  const blank = new ImageData(1, 1);
  for (const name of Object.keys(units)) if (!files[name]) upload(name, blank);
  const names = Object.keys(files);
  const images = await Promise.all(names.map((n) => picture(`/img/${files[n]}.webp`)));
  names.forEach((n, i) => upload(n, images[i]));
  gl.uniform2f(at("slabSize"), images[0].naturalWidth, images[0].naturalHeight);
  gl.uniform1f(at("hasWhite"), split ? 1 : 0);
  if (split) gl.uniform1fv(at("crack[0]"), await (await fetch("/img/crack.json")).json());

  const state = { grow: 0, open: 0, fade: 0, blackGrow: 0, drift: 0, light: [0.3, 0.25] };
  const places = Object.fromEntries(["grow", "open", "fade", "blackGrow", "drift"].map((n) => [n, at(n)]));
  const lightAt = at("light"), sizeAt = at("size");
  const text = document.createElement("canvas");

  function resize() {
    const scale = Math.min(devicePixelRatio || 1, 1.75);
    const w = Math.round(canvas.clientWidth * scale), h = Math.round(canvas.clientHeight * scale);
    if (!w || !h) return;
    canvas.width = text.width = w;
    canvas.height = text.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(sizeAt, w, h);
    if (drawLetters) {
      const ctx = text.getContext("2d");
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#fff";
      ctx.save();
      ctx.scale(scale, scale);
      drawLetters(ctx, w / scale, h / scale);
      ctx.restore();
      upload("letters", text);
    }
    gl.uniform1f(at("hasText"), drawLetters ? 1 : 0);
    draw();
  }

  function draw() {
    for (const name in places) gl.uniform1f(places[name], state[name]);
    gl.uniform2f(lightAt, state.light[0] * canvas.width, state.light[1] * canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  resize();
  new ResizeObserver(resize).observe(canvas);
  return { state, draw };
}
