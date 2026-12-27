"use client";

import React, { useEffect, useRef } from "react";

/**
 * Full-bleed animated background: slow, blurred, warm "wheat field" streaks
 * made with domain-warped noise, plus film grain. Pure WebGL, no assets.
 *
 * - Follows the pointer gently (the field bends toward the cursor).
 * - Pauses when off-screen; renders a single still frame for reduced motion.
 * - Falls back to a CSS gradient if WebGL is unavailable.
 */

const VERT = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;   // 0..1, eased
uniform float u_seed;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + u_seed) * 43758.5453); }

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 6; i++) { v += a * noise(p); p = r * p * 2.02; a *= 0.5; }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 p = uv;
  p.x *= u_res.x / u_res.y;

  float t = u_time * 0.035;

  // Stretch diagonally so the noise reads as long, soft "stalks".
  mat2 rot = mat2(0.86, -0.5, 0.5, 0.86);
  vec2 q = rot * p * vec2(1.0, 3.2);

  // Pointer bends the field.
  vec2 m = (u_mouse - 0.5) * vec2(0.6, 0.35);
  q += m;

  vec2 w = vec2(fbm(q + vec2(0.0, t)), fbm(q + vec2(5.2, 1.3 - t)));
  vec2 w2 = vec2(fbm(q + 3.0 * w + vec2(1.7, 9.2) + t * 0.6), fbm(q + 3.0 * w + vec2(8.3, 2.8) - t * 0.4));
  float n = fbm(q + 2.4 * w2);

  // Fine, out-of-focus "stalks": noise stretched hard along one axis, bent by the warp.
  vec2 sq = rot * p;
  float stalks = fbm(vec2(sq.x * 9.0 + w2.x * 3.0, sq.y * 0.9 + t * 0.8));
  float stalks2 = fbm(vec2(sq.x * 17.0 - w.y * 2.0, sq.y * 1.4 - t * 0.5));
  n = n * 0.72 + stalks * 0.2 + stalks2 * 0.08;

  // Spread the value range so we get both deep shadows and bright wheat highlights.
  n = smoothstep(0.22, 0.85, n);

  // Warm palette: umber → caramel → wheat → cream highlight.
  vec3 c0 = vec3(0.19, 0.12, 0.07);
  vec3 c1 = vec3(0.43, 0.28, 0.16);
  vec3 c2 = vec3(0.68, 0.50, 0.31);
  vec3 c3 = vec3(0.90, 0.80, 0.65);
  vec3 col = mix(c0, c1, smoothstep(0.0, 0.35, n));
  col = mix(col, c2, smoothstep(0.3, 0.7, n));
  col = mix(col, c3, smoothstep(0.68, 1.0, n) * 0.8);

  // Soft light leak from the upper right, darker bottom for legible text.
  col += vec3(0.10, 0.07, 0.04) * smoothstep(0.9, 0.0, distance(uv, vec2(0.85, 0.9)));
  col *= mix(0.72, 1.08, smoothstep(0.0, 0.8, uv.y));


  gl_FragColor = vec4(col, 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn(gl.getShaderInfoLog(s));
    return null;
  }
  return s;
}

export default function GrainShader({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false });
    if (!gl) {
      fallbackRef.current?.classList.remove("hidden");
      return;
    }

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) {
      fallbackRef.current?.classList.remove("hidden");
      return;
    }
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "u_res");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uMouse = gl.getUniformLocation(prog, "u_mouse");
    gl.uniform1f(gl.getUniformLocation(prog, "u_seed"), Math.random() * 10);

    // Render at reduced resolution: it's a blurry field anyway, and it's much cheaper.
    const SCALE = 0.35;
    const resize = () => {
      const w = Math.max(1, Math.floor(canvas.clientWidth * SCALE));
      const h = Math.max(1, Math.floor(canvas.clientHeight * SCALE));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(uRes, w, h);
    };

    const target = { x: 0.5, y: 0.5 };
    const mouse = { x: 0.5, y: 0.5 };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      target.x = (e.clientX - r.left) / r.width;
      target.y = 1 - (e.clientY - r.top) / r.height;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);

    let raf = 0;
    const start = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      resize();
      mouse.x += (target.x - mouse.x) * 0.03;
      mouse.y += (target.y - mouse.y) * 0.03;
      gl.uniform1f(uTime, (now - start) / 1000 + 20);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    if (reduced) {
      resize();
      gl.uniform1f(uTime, 20);
      gl.uniform2f(uMouse, 0.5, 0.5);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else {
      raf = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      // Don't force-lose the context: React dev mode re-mounts and would get a dead context back.
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <div className={`${className ?? ""} overflow-hidden`} aria-hidden>
      {/* Heavy blur gives the soft, out-of-focus look; scale hides the blurred edges. */}
      <canvas ref={canvasRef} className="size-full scale-110 blur-[18px] animate-fade-in" />
      {/* Crisp film grain on top. */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.22] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>\")",
        }}
      />
      <div
        ref={fallbackRef}
        className="absolute inset-0 hidden"
        style={{
          background:
            "radial-gradient(ellipse at 70% 20%, #c9a77c 0%, transparent 55%), linear-gradient(160deg, #6b4a2e, #2a1a10 70%)",
        }}
      />
    </div>
  );
}
