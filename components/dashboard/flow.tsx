"use client";

import { useEffect, useRef } from "react";

// The moving silk and the smoked glass panel in front of it, drawn on one canvas.
//
// Why a canvas and not CSS: `backdrop-filter` has to blur the whole screen again on every frame when
// the thing behind it moves. Here the silk is drawn small, blurred small, and only the last step is
// full size, so it stays light on ordinary laptops and phones. The CSS version in member.css is the
// fallback, and it is also what shows before this script runs.
//
// The colours come from the --silk-* and --glass-* variables on .ef-scene in member.css.

const VERTEX = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`;

// 1. The silk: folds of cloth that climb to the right, like the arrow in the logo.
const SILK = `precision highp float;uniform vec2 R,U;uniform float T,L;uniform vec3 P[5];${NOISE}
vec2 dir(vec2 p){float a=6.2831853*hash(p);return vec2(cos(a),sin(a));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
return mix(mix(dot(dir(i),f),dot(dir(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(dir(i+vec2(0,1)),f-vec2(0,1)),dot(dir(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
vec3 silk(float x){x=clamp(x,0.,1.);vec3 k=mix(P[0],P[1],smoothstep(0.,.28,x));k=mix(k,P[2],smoothstep(.22,.58,x));k=mix(k,P[3],smoothstep(.54,.86,x));return mix(k,P[4],smoothstep(.86,1.,x));}
float fold(vec2 p,float t){for(int i=1;i<5;i++){float f=float(i);
p.x+=.7/f*sin(f*1.45*p.y+t*.23+f*1.9);p.y+=.56/f*cos(f*1.25*p.x-t*.19+f*.7);}return p.x*.72+p.y*1.15;}
void main(){vec2 uv=gl_FragCoord.xy/R;float asp=R.x/R.y;vec2 p=vec2((uv.x-.5)*asp,uv.y-.5)*(asp<1.?1.35:1.);
float n=-.60;vec2 s=mat2(cos(n),-sin(n),sin(n),cos(n))*vec2(-p.x,p.y);s=(s+U)*vec2(.9,1.9);
float k=(fold(s,T)*1.9+.35*noise(s*1.4+T*.03))/3.14159,q=fract(k);
float edge=smoothstep(0.,.03,q)*pow(1.-q,1.45),sheet=.72+.28*sin(floor(k)*2.4+1.);
float light=smoothstep(-.55,.55,.5*noise(p+vec2(7.2,T*.02))+.30*p.x+.55*p.y+.12);
gl_FragColor=vec4(sqrt(silk((.88*edge*sheet+.07)*mix(.10,1.06,light)*L)),1.);}`;
// Colours travel between the steps as square roots, which keeps the dark tones smooth in 8 bits.

// 2. A soft blur, run once across and once down.
const BLUR = `precision highp float;uniform sampler2D I;uniform vec2 R,V;
void main(){vec2 uv=gl_FragCoord.xy/R;vec3 c=vec3(0.);float w=0.;
for(int i=-9;i<=9;i++){float f=float(i),g=exp(-f*f/32.);vec3 t=texture2D(I,uv+V*f/R).rgb;c+=t*t*g;w+=g;}
gl_FragColor=vec4(sqrt(c/w),1.);}`;

// 3. The picture: silk outside, glass inside. The side menu is clearer glass than the main pane.
// frost() holds back the brightest folds, so text on the glass always has at least 4.5:1 contrast.
const GLASS = `precision highp float;uniform sampler2D A,B,C;uniform vec2 R;uniform vec4 S;uniform vec3 G,K;uniform float M,T,H;${NOISE}
vec3 at(sampler2D t,vec2 uv){vec3 c=texture2D(t,uv).rgb;return c*c;}
float box(vec2 p){vec2 q=abs(p)-S.zw+G.y;return min(max(q.x,q.y),0.)+length(max(q,0.))-G.y;}
vec3 clear_(vec3 c){return c*.64*H+K*.56;}
vec3 frost(vec3 c){float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.06);return c*.84*H/(1.+l*1.62)+K;}
void main(){vec2 px=gl_FragCoord.xy,uv=px/R,p=px-S.xy;float r=G.z;vec3 col;
if(M>.5){col=at(C,uv);col=col*.62*H/(1.+dot(col,vec3(.3,.59,.11))*1.1)+K*.3;}
else{float d=box(p);
vec3 silk=at(A,uv)*(1.-.62*exp(-max(d,0.)/(38.*r)));
vec2 n=normalize(vec2(box(p+vec2(1.,0.))-d,box(p+vec2(0.,1.))-d)+1e-5);
float e=clamp(1.+d/(16.*r),0.,1.);vec2 bent=uv-n*e*e*30.*r/R;
float x=px.x-(S.x-S.z)-G.x;
vec3 glass=mix(clear_(at(B,bent)),frost(at(C,bent)),smoothstep(-.5*r,.5*r,x));
glass+=vec3(.05,.042,.028)*(1.-smoothstep(0.,1.1*r,abs(x)))*.5;
float lit=.25+.75*pow(abs(dot(n,normalize(vec2(-.45,.9)))),2.);
vec3 behind=at(B,uv+n*10.*r/R);
glass+=(vec3(.10,.085,.058)+behind*.9)*lit*(1.-smoothstep(0.,1.5*r,abs(d+.75*r)));
glass+=behind*.16*lit*exp(min(d,0.)/(7.*r));
col=mix(glass,silk,smoothstep(-.6*r,.6*r,d));}
col+=(hash(px+fract(T))-.5)*(2.2/255.);gl_FragColor=vec4(col,1.);}`;

type Target = { texture: WebGLTexture; buffer: WebGLFramebuffer; w: number; h: number };

function build(gl: WebGLRenderingContext, source: string) {
  const program = gl.createProgram();
  for (const [type, text] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, source],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader); // goes away together with the program
  }
  gl.bindAttribLocation(program, 0, "a");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const names = new Map<string, WebGLUniformLocation | null>();
  return {
    use: () => gl.useProgram(program),
    free: () => gl.deleteProgram(program),
    at(name: string) {
      if (!names.has(name)) names.set(name, gl.getUniformLocation(program, name));
      return names.get(name) ?? null;
    },
  };
}

export type Light = {
  /** Where on the cloth we are looking. Each screen has its own place, so changing screen glides the light. */
  x: number;
  y: number;
  /** 0 is a sleeping market, 1 is the busiest hour of the day. */
  energy: number;
};

/** The colours as the stylesheet has them now, so a theme is a few lines of CSS. */
function palette(scene: Element) {
  const css = getComputedStyle(scene);
  const colour = (name: string) => {
    let hex = css.getPropertyValue(name).trim().slice(1);
    if (hex.length === 3) hex = hex.replace(/./g, "$&$&");
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255 || 0);
  };
  const number = (name: string) => parseFloat(css.getPropertyValue(name)) || 1;
  return {
    silk: new Float32Array([0, 1, 2, 3, 4].flatMap((i) => colour(`--silk-${i}`))),
    light: number("--silk-light"),
    tint: colour("--glass-tint"),
    shade: number("--glass-shade"),
  };
}

export function Flow({ light, moving }: { light: Light; moving: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wanted = useRef({ light, moving });
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    wanted.current = { light, moving };
    wake.current();
  }, [light, moving]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const scene = canvas?.parentElement;
    const gl = canvas?.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!canvas || !scene || !gl) return;

    const silk = build(gl, SILK);
    const blur = build(gl, BLUR);
    const glass = build(gl, GLASS);
    if (!silk || !blur || !glass) return;

    const corners = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const target = (): Target => {
      const texture = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      for (const [key, value] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ])
        gl.texParameteri(gl.TEXTURE_2D, key, value);
      return { texture, buffer: gl.createFramebuffer()!, w: 0, h: 0 };
    };
    const size = (t: Target, w: number, h: number) => {
      t.w = Math.max(2, Math.round(w));
      t.h = Math.max(2, Math.round(h));
      gl.bindTexture(gl.TEXTURE_2D, t.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, t.w, t.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.texture, 0);
    };
    const draw = (to: Target | null) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to?.buffer ?? null);
      gl.viewport(0, 0, to?.w ?? canvas.width, to?.h ?? canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const read = (unit: number, from: Target) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, from.texture);
    };

    const sharp = target();
    const soft = target();
    const softer = target();
    const across = target();

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const now = { ...wanted.current.light };
    const slab = { x: 0, y: 0, w: 0, h: 0, side: 0, radius: 0, ratio: 1, whole: true };
    let phase = 0.42; // a good first picture
    let frame = 0;
    let last = 0;
    let slow = 0;
    let quality = 1; // drops when this device cannot keep up; 0 means a still picture
    let theme = palette(scene);
    const began = performance.now();

    const measure = () => {
      theme = palette(scene);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3_200_000 / (w * h))) * (quality < 1 ? 0.6 : 1);
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      const asp = w / h;
      size(sharp, Math.min(h * 0.5, 460) * asp, Math.min(h * 0.5, 460));
      for (const t of [soft, softer, across]) size(t, 128 * asp, 128);

      const box = scene.querySelector<HTMLElement>("[data-glass]");
      const rect = box?.getBoundingClientRect();
      slab.whole = !box || !rect || getComputedStyle(box).position === "static";
      if (box && rect && !slab.whole) {
        slab.w = rect.width;
        slab.h = rect.height;
        slab.x = rect.left + rect.width / 2;
        slab.y = h - (rect.top + rect.height / 2);
        slab.side = scene.querySelector<HTMLElement>("[data-glass-side]")?.offsetWidth ?? 0;
        slab.radius = parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0;
      }
      slab.ratio = ratio;
    };

    const paint = () => {
      const t = 34 - 24 * Math.cos(phase);
      silk.use();
      gl.uniform2f(silk.at("R"), sharp.w, sharp.h);
      gl.uniform2f(silk.at("U"), 0.6 + now.x, 0.2 + now.y);
      gl.uniform1f(silk.at("T"), t);
      gl.uniform1f(silk.at("L"), (0.86 + 0.2 * now.energy) * theme.light);
      gl.uniform3fv(silk.at("P"), theme.silk);
      draw(sharp);

      blur.use();
      gl.uniform1i(blur.at("I"), 0);
      const pass = (from: Target, to: Target, x: number, y: number) => {
        read(0, from);
        gl.uniform2f(blur.at("R"), to.w, to.h);
        gl.uniform2f(blur.at("V"), x, y);
        draw(to);
      };
      pass(sharp, across, 0.62, 0);
      pass(across, soft, 0, 0.62);
      pass(soft, across, 1.5, 0);
      pass(across, softer, 0, 1.5);

      glass.use();
      read(0, sharp);
      read(1, soft);
      read(2, softer);
      gl.uniform1i(glass.at("A"), 0);
      gl.uniform1i(glass.at("B"), 1);
      gl.uniform1i(glass.at("C"), 2);
      const r = slab.ratio;
      gl.uniform2f(glass.at("R"), canvas.width, canvas.height);
      gl.uniform4f(glass.at("S"), slab.x * r, slab.y * r, (slab.w / 2) * r, (slab.h / 2) * r);
      gl.uniform3f(glass.at("G"), slab.side * r, slab.radius * r, r);
      gl.uniform1f(glass.at("M"), slab.whole ? 1 : 0);
      gl.uniform1f(glass.at("T"), t);
      gl.uniform3f(glass.at("K"), theme.tint[0], theme.tint[1], theme.tint[2]);
      gl.uniform1f(glass.at("H"), theme.shade);
      draw(null);
    };

    const step = (at: number) => {
      frame = requestAnimationFrame(step);
      const gap = at - last;
      if (gap < 30) return; // about 30 pictures a second is plenty for something this slow
      last = at;
      const seconds = Math.min(gap, 100) / 1000;
      const { light: to, moving: run } = wanted.current;
      const go = run && !still.matches;

      const ease = go ? 1 - Math.exp(-seconds * 2.6) : 1;
      now.x += (to.x - now.x) * ease;
      now.y += (to.y - now.y) * ease;
      now.energy += (to.energy - now.energy) * ease;
      if (go && quality) phase += seconds * (0.006 + 0.006 * now.energy);
      paint();

      if (at - began > 2500) slow = gap > 80 && gap < 1500 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 14) {
        slow = 0;
        quality = quality === 1 ? 0.6 : 0;
        measure();
        paint();
      }
      const settled = Math.abs(to.x - now.x) + Math.abs(to.y - now.y) + Math.abs(to.energy - now.energy) < 0.002;
      if ((!go || !quality) && settled) stop();
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const start = () => {
      if (!frame && document.visibilityState === "visible" && !gl.isContextLost()) {
        last = performance.now() - 34;
        frame = requestAnimationFrame(step);
      }
    };
    const onVisible = () => (document.visibilityState === "visible" ? start() : stop());
    const onSize = () => {
      if (gl.isContextLost()) return;
      measure();
      paint();
    };
    const onLost = () => {
      stop();
      scene.removeAttribute("data-drawn");
    };

    wake.current = start;
    measure();
    paint();
    scene.setAttribute("data-drawn", "");
    start();

    const box = scene.querySelector("[data-glass]");
    const sizes = new ResizeObserver(onSize);
    if (box) sizes.observe(box);
    window.addEventListener("resize", onSize);
    document.addEventListener("visibilitychange", onVisible);
    still.addEventListener("change", start);
    canvas.addEventListener("webglcontextlost", onLost);

    return () => {
      stop();
      wake.current = () => {};
      sizes.disconnect();
      window.removeEventListener("resize", onSize);
      document.removeEventListener("visibilitychange", onVisible);
      still.removeEventListener("change", start);
      canvas.removeEventListener("webglcontextlost", onLost);
      scene.removeAttribute("data-drawn");
      for (const t of [sharp, soft, softer, across]) {
        gl.deleteTexture(t.texture);
        gl.deleteFramebuffer(t.buffer);
      }
      for (const p of [silk, blur, glass]) p.free();
      gl.deleteBuffer(corners);
    };
  }, []);

  return <canvas ref={canvasRef} className="ef-flow" aria-hidden="true" />;
}
