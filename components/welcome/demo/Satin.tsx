"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";

type SatinProps = {
  src: string;
  alt: string;
  /** How much fabric the pointer gathers, from a point to a fistful. */
  gather?: number;
  /** Strength of the moving satin sheen. */
  sheen?: number;
};

const vertexShader = `
  attribute vec2 aPosition;
  varying vec2 vUv;
  void main() {
    vUv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const fragmentShader = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  varying vec2 vUv;
  uniform sampler2D uImage;
  uniform vec2 uImageSize;
  uniform vec2 uCanvasSize;
  uniform vec2 uPointer;
  uniform vec2 uDrag;
  uniform float uActive;
  uniform float uGather;
  uniform float uSheen;
  uniform float uTime;

  void main() {
    vec2 uv = vUv;
    float canvasAspect = uCanvasSize.x / uCanvasSize.y;
    float imageAspect = uImageSize.x / uImageSize.y;
    vec2 cover = canvasAspect > imageAspect
      ? vec2(1.0, imageAspect / canvasAspect)
      : vec2(canvasAspect / imageAspect, 1.0);
    vec2 imageUv = (uv - 0.5) * cover + 0.5;

    vec2 point = vec2(uPointer.x, 1.0 - uPointer.y);
    vec2 delta = uv - point;
    vec2 away = normalize(delta + vec2(0.0001));
    float radius = mix(0.45, 0.2, uGather);
    float falloff = exp(-dot(delta, delta) / (radius * radius));
    float pull = uActive * falloff;

    vec2 direction = length(uDrag) > 0.001 ? normalize(uDrag) : away;
    vec2 displacement = -direction * pull * uGather * 0.12;
    displacement += away * pull * uGather * 0.035;
    vec2 distorted = clamp(imageUv + displacement, 0.002, 0.998);
    vec3 color = texture2D(uImage, distorted).rgb;

    float ripple = sin(length(delta) * 42.0 - uTime * 0.9 + dot(delta, direction) * 16.0);
    float folds = exp(-abs(ripple) * 2.3) * falloff * (0.18 + uActive * 0.5);
    float highlight = pow(max(0.0, 1.0 - abs(ripple)), 5.0) * falloff * uSheen;
    float shade = 0.92 + ripple * falloff * (0.06 + uActive * 0.12);
    color *= shade;
    color += vec3(0.95, 0.94, 1.0) * highlight * (0.2 + uActive * 0.5);
    color -= vec3(0.12, 0.13, 0.17) * folds;
    gl_FragColor = vec4(color, 1.0);
  }
`;

function createShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error("[Satin] shader error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

type PointerState = {
  x: number; // cible
  y: number;
  dirX: number; // direction du geste (normalisée)
  dirY: number;
  hovering: boolean;
  pressed: boolean;
};

export default function Satin({ src, alt, gather = 0.8, sheen = 0.8 }: SatinProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const pointerRef = useRef<PointerState>({
    x: 0.5, y: 0.5, dirX: 0, dirY: 0, hovering: false, pressed: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", { alpha: false, antialias: true, powerPreference: "low-power" });
    if (!canvas || !gl) return;

    const vertex = createShader(gl, gl.VERTEX_SHADER, vertexShader);
    const fragment = createShader(gl, gl.FRAGMENT_SHADER, fragmentShader);
    if (!vertex || !fragment) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("[Satin] link error:", gl.getProgramInfoLog(program));
      return;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const image = new window.Image();
    image.decoding = "async";
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const loc = (name: string) => gl.getUniformLocation(program, name);
    const u = {
      image: loc("uImage"), imageSize: loc("uImageSize"), canvasSize: loc("uCanvasSize"),
      pointer: loc("uPointer"), drag: loc("uDrag"), active: loc("uActive"),
      gather: loc("uGather"), sheen: loc("uSheen"), time: loc("uTime"),
    };
    gl.uniform1i(u.image, 0);
    gl.uniform1f(u.gather, Math.min(1, Math.max(0, gather)));
    gl.uniform1f(u.sheen, Math.min(1, Math.max(0, sheen)));

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // état lissé (ce qui est réellement envoyé au shader)
    const smooth = { x: 0.5, y: 0.5, dx: 0, dy: 0, active: 0 };
    let frame = 0;
    let last = 0;
    let started = 0;
    let isVisible = false;

    const resize = () => {
      const b = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(b.width * dpr));
      canvas.height = Math.max(1, Math.round(b.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.canvasSize, b.width, b.height);
    };

    const draw = (now: number) => {
      frame = 0;
      if (!image.complete || !image.naturalWidth) return;
      if (!started) { started = now; last = now; }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - started) / 1000;
      const p = pointerRef.current;

      // cible : le pointeur, ou une lente dérive quand personne n'interagit
      const idle = !p.hovering && !p.pressed;
      const targetX = idle ? 0.5 + (reduceMotion ? 0 : 0.2 * Math.sin(t * 0.5)) : p.x;
      const targetY = idle ? 0.5 + (reduceMotion ? 0 : 0.14 * Math.cos(t * 0.37)) : p.y;
      const targetActive = p.pressed ? 1 : p.hovering ? 0.38 : 0.14;
      const targetDx = idle ? Math.cos(t * 0.5) : p.dirX;
      const targetDy = idle ? -Math.sin(t * 0.37) : p.dirY;

      const k = 1 - Math.exp(-dt * (p.pressed ? 14 : 7));
      smooth.x += (targetX - smooth.x) * k;
      smooth.y += (targetY - smooth.y) * k;
      smooth.dx += (targetDx - smooth.dx) * k;
      smooth.dy += (targetDy - smooth.dy) * k;
      smooth.active += (targetActive - smooth.active) * (1 - Math.exp(-dt * 6));

      gl.uniform2f(u.imageSize, image.naturalWidth, image.naturalHeight);
      gl.uniform2f(u.pointer, smooth.x, smooth.y);
      gl.uniform2f(u.drag, smooth.dx, smooth.dy);
      gl.uniform1f(u.active, smooth.active);
      gl.uniform1f(u.time, reduceMotion ? 0 : t);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (isVisible) frame = window.requestAnimationFrame(draw);
    };

    const start = () => {
      if (isVisible && !frame) frame = window.requestAnimationFrame(draw);
    };

    const uploadImage = () => {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      resize();
      setReady(true);
      start();
    };

    image.onload = uploadImage;
    const resizeObserver = new ResizeObserver(resize);
    const visibility = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible) start();
      else if (frame) { window.cancelAnimationFrame(frame); frame = 0; }
    });
    resizeObserver.observe(canvas);
    visibility.observe(canvas);
    image.src = src;
    if (image.complete && image.naturalWidth) uploadImage();

    return () => {
      window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibility.disconnect();
      image.onload = null;
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    };
  }, [src, gather, sheen]);

  function update(event: PointerEvent<HTMLDivElement>) {
    const b = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - b.left) / b.width;
    const y = (event.clientY - b.top) / b.height;
    const p = pointerRef.current;
    const mx = x - p.x;
    const my = y - p.y;
    const len = Math.hypot(mx, my);
    if (len > 0.0008) {
      // direction du geste, lissée
      p.dirX += (mx / len - p.dirX) * 0.3;
      p.dirY += (my / len - p.dirY) * 0.3;
    }
    p.x = x;
    p.y = y;
  }

  function down(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const p = pointerRef.current;
    p.pressed = true;
    p.hovering = true;
    p.dirX = 0;
    p.dirY = 0;
    update(event);
  }

  function enter(event: PointerEvent<HTMLDivElement>) {
    pointerRef.current.hovering = true;
    update(event);
  }

  function release() {
    pointerRef.current.pressed = false;
  }

  function leave(event: PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) return;
    pointerRef.current.hovering = false;
    pointerRef.current.pressed = false;
  }

  return (
    <div
      className="relative h-full w-full cursor-grab touch-none select-none overflow-hidden active:cursor-grabbing"
      onPointerEnter={enter}
      onPointerMove={update}
      onPointerDown={down}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onPointerLeave={leave}
      role="img"
      aria-label={`${alt}. Faites glisser pour plisser le tissu et déplacer ses reflets.`}
    >
      {/* Image de secours : visible tant que WebGL n'est pas prêt (ou indisponible) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${
          ready ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}