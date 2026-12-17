"use client";

import { useEffect, useRef } from "react";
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
  precision highp float;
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
    float radius = mix(0.42, 0.17, uGather);
    float falloff = exp(-dot(delta, delta) / (radius * radius));
    float pull = uActive * falloff;
    vec2 direction = length(uDrag) > 0.001 ? normalize(uDrag) : normalize(delta + vec2(0.001));
    vec2 displacement = -direction * pull * uGather * 0.085;
    displacement += normalize(delta + vec2(0.001)) * pull * uGather * 0.025;
    vec2 distorted = clamp(imageUv + displacement, 0.002, 0.998);
    vec3 color = texture2D(uImage, distorted).rgb;

    float ripple = sin((length(delta) * 42.0 - uTime * 0.7) + dot(delta, direction) * 16.0);
    float folds = exp(-abs(ripple) * 2.3) * falloff * (0.18 + uActive * 0.5);
    float highlight = pow(max(0.0, 1.0 - abs(ripple)), 5.0) * falloff * uSheen;
    float shade = 0.9 + ripple * falloff * (0.07 + uActive * 0.1);
    color *= shade;
    color += vec3(0.95, 0.94, 1.0) * highlight * (0.18 + uActive * 0.38);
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
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function Satin({ src, alt, gather = 0.72, sheen = 0.8 }: SatinProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5, dx: 0, dy: 0, active: 0 });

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
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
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

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const uniforms = {
      image: uniform("uImage"), imageSize: uniform("uImageSize"), canvasSize: uniform("uCanvasSize"),
      pointer: uniform("uPointer"), drag: uniform("uDrag"), active: uniform("uActive"),
      gather: uniform("uGather"), sheen: uniform("uSheen"), time: uniform("uTime"),
    };
    gl.uniform1i(uniforms.image, 0);
    gl.uniform1f(uniforms.gather, Math.min(1, Math.max(0, gather)));
    gl.uniform1f(uniforms.sheen, Math.min(1, Math.max(0, sheen)));

    let frame = 0;
    let started = 0;
    let isVisible = false;
    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(bounds.width * dpr));
      canvas.height = Math.max(1, Math.round(bounds.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniforms.canvasSize, bounds.width, bounds.height);
    };
    const draw = (now: number) => {
      frame = 0;
      if (!image.complete || !image.naturalWidth) return;
      if (!started) started = now;
      gl.uniform2f(uniforms.imageSize, image.naturalWidth, image.naturalHeight);
      const pointer = pointerRef.current;
      gl.uniform2f(uniforms.pointer, pointer.x, pointer.y);
      gl.uniform2f(uniforms.drag, pointer.dx, pointer.dy);
      gl.uniform1f(uniforms.active, pointer.active);
      gl.uniform1f(uniforms.time, (now - started) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (isVisible) frame = window.requestAnimationFrame(draw);
    };
    const uploadImage = () => {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      canvas.classList.add("is-ready");
      resize();
      if (isVisible && !frame) frame = window.requestAnimationFrame(draw);
    };
    image.onload = uploadImage;
    const observer = new ResizeObserver(resize);
    const visibility = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible && image.complete && image.naturalWidth && !frame) {
        frame = window.requestAnimationFrame(draw);
      } else if (!isVisible && frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    observer.observe(canvas);
    visibility.observe(canvas);
    image.src = src;
    if (image.complete && image.naturalWidth) uploadImage();

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      visibility.disconnect();
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    };
  }, [src, gather, sheen]);

  function move(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const nextX = (event.clientX - bounds.left) / bounds.width;
    const nextY = (event.clientY - bounds.top) / bounds.height;
    const pointer = pointerRef.current;
    if (event.buttons) {
      pointer.dx = nextX - pointer.x;
      pointer.dy = nextY - pointer.y;
      pointer.active = 1;
    }
    pointer.x = nextX;
    pointer.y = nextY;
  }

  function release() {
    pointerRef.current.active = 0;
    pointerRef.current.dx = 0;
    pointerRef.current.dy = 0;
  }

  return (
    <div
      className="satin-canvas"
      onPointerMove={move}
      onPointerDown={(event) => { if (event.button === 0) event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      role="img"
      aria-label={`${alt}. Faites glisser pour plisser le tissu et déplacer ses reflets.`}
    >
      <img className="satin-fallback" src={src} alt="" />
      <canvas ref={canvasRef} className="satin-webgl" aria-hidden="true" />
    </div>
  );
}
