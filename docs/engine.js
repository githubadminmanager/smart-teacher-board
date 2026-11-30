// A very small cartoon 3D renderer: flat colours in soft steps and dark outlines.
// No libraries. Used only by the homepage world (world.js).
(function () {
  'use strict';

  /* ---------- 4x4 matrices, stored by columns as WebGL wants them ---------- */
  const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  function mul(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  }
  const chain = (...list) => list.reduce(mul, identity());
  const move = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const size = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  const rotX = (a) => [1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1];
  const rotY = (a) => [Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1];
  const rotZ = (a) => [Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  // A matrix whose "up" is the direction d.
  function standOn(d) {
    const up = unit(d);
    const right = unit(cross(up, Math.abs(up[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1]));
    const front = cross(right, up);
    return [...right, 0, ...up, 0, ...front, 0, 0, 0, 0, 1];
  }
  function perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2), d = 1 / (near - far);
    return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * d, -1, 0, 0, 2 * far * near * d, 0];
  }
  function lookAt(eye, target) {
    const z = unit(sub(eye, target)), x = unit(cross([0, 1, 0], z)), y = cross(z, x);
    const dot = (a) => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, dot(x), dot(y), dot(z), 1];
  }

  const colour = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const at = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
  const turn = (m, p) => unit([m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]]);

  /* ---------- shapes: lists of corners [position, shading normal, outline direction] ---------- */
  function box(w, h, d) {
    const x = w / 2, y = h / 2, z = d / 2, out = [];
    const faces = [
      [[0, 0, 1], [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]]],
      [[0, 0, -1], [[x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]]],
      [[1, 0, 0], [[x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]]],
      [[-1, 0, 0], [[-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]]],
      [[0, 1, 0], [[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]]],
      [[0, -1, 0], [[-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]]]
    ];
    for (const [n, q] of faces) {
      for (const i of [0, 1, 2, 0, 2, 3]) out.push([q[i], n, unit([Math.sign(q[i][0]), Math.sign(q[i][1]), Math.sign(q[i][2])])]);
    }
    return out;
  }
  function tube(top, bottom, h, seg = 14, caps = true) {
    const out = [], y = h / 2;
    const point = (r, a, py) => [Math.cos(a) * r, py, Math.sin(a) * r];
    const edge = (a, s) => unit([Math.cos(a), s * 0.8, Math.sin(a)]);
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2;
      const slope = (bottom - top) / h;
      const na = unit([Math.cos(a), slope, Math.sin(a)]), nb = unit([Math.cos(b), slope, Math.sin(b)]);
      const A = [point(bottom, a, -y), na, edge(a, -1)], B = [point(bottom, b, -y), nb, edge(b, -1)];
      const C = [point(top, b, y), nb, edge(b, 1)], D = [point(top, a, y), na, edge(a, 1)];
      out.push(A, C, B, A, D, C);
      if (!caps) continue;
      if (top > 0) out.push([[0, y, 0], [0, 1, 0], [0, 1, 0]], [point(top, b, y), [0, 1, 0], edge(b, 1)], [point(top, a, y), [0, 1, 0], edge(a, 1)]);
      if (bottom > 0) out.push([[0, -y, 0], [0, -1, 0], [0, -1, 0]], [point(bottom, a, -y), [0, -1, 0], edge(a, -1)], [point(bottom, b, -y), [0, -1, 0], edge(b, -1)]);
    }
    return out;
  }
  function ball(r, seg = 14, rings = 10) {
    const out = [];
    const v = (i, j) => {
      const a = (i / seg) * Math.PI * 2, b = (j / rings) * Math.PI - Math.PI / 2;
      const n = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)];
      return [[n[0] * r, n[1] * r, n[2] * r], n, n];
    };
    for (let j = 0; j < rings; j++) {
      for (let i = 0; i < seg; i++) out.push(v(i, j), v(i + 1, j + 1), v(i + 1, j), v(i, j), v(i, j + 1), v(i + 1, j + 1));
    }
    return out;
  }
  // A roof: a triangle pushed along z.
  function roof(w, h, d) {
    const x = w / 2, z = d / 2, out = [];
    const L = [-x, 0, z], R = [x, 0, z], T = [0, h, z], l = [-x, 0, -z], r = [x, 0, -z], t = [0, h, -z];
    const mid = [0, h / 3, 0];
    const tri = (a, b, c) => {
      const n = unit(cross(sub(b, a), sub(c, a)));
      for (const p of [a, b, c]) out.push([p, n, unit(sub(p, mid))]);
    };
    tri(L, R, T); tri(r, l, t); tri(L, T, t); tri(L, t, l); tri(T, R, r); tri(T, r, t); tri(L, l, r); tri(L, r, R);
    return out;
  }

  /* ---------- a bundle of coloured shapes drawn in one go ---------- */
  class Bundle {
    constructor() { this.data = []; }
    add(shape, matrix, hex) {
      const c = typeof hex === 'string' ? colour(hex) : null;
      for (const [p, n, o] of shape) {
        const wp = at(matrix, p);
        this.data.push(...wp, ...turn(matrix, n), ...turn(matrix, o), ...(c || colour(hex(wp))));
      }
      return this;
    }
  }

  const SOLID_VS = `attribute vec3 p, n, o, c; uniform mat4 view, model; uniform mediump float line; uniform mediump vec3 eye;
    varying vec3 vc, vn, vw;
    void main() {
      vec4 w = model * vec4(p, 1.0);
      if (line > 0.0) w.xyz += normalize(mat3(model) * o) * line * clamp(distance(w.xyz, eye) * 0.075, 0.5, 2.6);
      vw = w.xyz; vn = mat3(model) * n; vc = c; gl_Position = view * w;
    }`;
  const SOLID_FS = `precision mediump float; varying vec3 vc, vn, vw; uniform float line; uniform vec3 eye, ink, sky;
    void main() {
      if (line > 0.0) { gl_FragColor = vec4(ink, 1.0); return; }
      vec3 n = normalize(vn), sun = normalize(vec3(0.45, 0.75, 0.55));
      float d = dot(n, sun);
      float step = mix(mix(0.70, 0.86, smoothstep(-0.25, -0.19, d)), 1.04, smoothstep(0.28, 0.34, d));
      vec3 shade = vc * step;
      shade = mix(shade, shade * vec3(0.86, 0.93, 1.12), 1.0 - smoothstep(-0.25, 0.34, d));
      float rim = pow(1.0 - max(dot(n, normalize(eye - vw)), 0.0), 3.0);
      shade += vec3(0.16, 0.2, 0.22) * rim;
      float far = smoothstep(34.0, 66.0, distance(vw, eye));
      gl_FragColor = vec4(mix(shade, sky, far * 0.55), 1.0);
    }`;
  const FLAT_VS = `attribute vec3 p; attribute vec2 t; uniform mat4 view, model; varying vec2 vt;
    void main() { vt = t; gl_Position = view * model * vec4(p, 1.0); }`;
  const FLAT_FS = `precision mediump float; varying vec2 vt; uniform sampler2D map; uniform float fade;
    void main() { vec4 c = texture2D(map, vt); gl_FragColor = vec4(c.rgb, c.a) * fade; }`;

  function createRenderer(canvas) {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    function program(vs, fs, attributes, uniforms) {
      const p = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, source);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return {
        p,
        a: Object.fromEntries(attributes.map((n) => [n, gl.getAttribLocation(p, n)])),
        u: Object.fromEntries(uniforms.map((n) => [n, gl.getUniformLocation(p, n)]))
      };
    }
    const solid = program(SOLID_VS, SOLID_FS, ['p', 'n', 'o', 'c'], ['view', 'model', 'line', 'eye', 'ink', 'sky']);
    const flat = program(FLAT_VS, FLAT_FS, ['p', 't'], ['view', 'model', 'map', 'fade']);

    const upload = (numbers) => {
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(numbers), gl.STATIC_DRAW);
      return buffer;
    };
    const mesh = (bundle) => ({ buffer: upload(bundle.data), count: bundle.data.length / 12 });
    // A flat picture: w x h, facing +z, centred.
    const panel = (w, h) => {
      const x = w / 2, y = h / 2;
      return { buffer: upload([-x, -y, 0, 0, 1, x, -y, 0, 1, 1, x, y, 0, 1, 0, -x, -y, 0, 0, 1, x, y, 0, 1, 0, -x, y, 0, 0, 0]), count: 6 };
    };
    function picture(source) {
      const texture = gl.createTexture();
      const put = () => {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      };
      put();
      return { texture, update: put };
    }

    function attribute(location, count, stride, offset) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, count, gl.FLOAT, false, stride, offset);
    }

    // solids: [{ mesh, model, line }]   flats: [{ panel, picture, model, fade }]
    function draw(view, eye, solids, flats) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.disable(gl.BLEND);
      gl.useProgram(solid.p);
      for (const n of Object.values(flat.a)) gl.disableVertexAttribArray(n);
      gl.uniformMatrix4fv(solid.u.view, false, view);
      gl.uniform3fv(solid.u.eye, eye);
      gl.uniform3fv(solid.u.ink, colour('#173247'));
      gl.uniform3fv(solid.u.sky, colour('#a9dfe0'));
      for (const item of solids) {
        gl.bindBuffer(gl.ARRAY_BUFFER, item.mesh.buffer);
        ['p', 'n', 'o', 'c'].forEach((name, i) => attribute(solid.a[name], 3, 48, i * 12));
        gl.uniformMatrix4fv(solid.u.model, false, item.model);
        const width = item.line === undefined ? 0.03 : item.line;
        if (width > 0) {
          gl.cullFace(gl.FRONT);
          gl.uniform1f(solid.u.line, width);
          gl.drawArrays(gl.TRIANGLES, 0, item.mesh.count);
        }
        gl.cullFace(gl.BACK);
        gl.uniform1f(solid.u.line, 0);
        gl.drawArrays(gl.TRIANGLES, 0, item.mesh.count);
      }
      gl.useProgram(flat.p);
      for (const n of Object.values(solid.a)) gl.disableVertexAttribArray(n);
      gl.uniformMatrix4fv(flat.u.view, false, view);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.CULL_FACE);
      for (const item of flats) {
        gl.bindBuffer(gl.ARRAY_BUFFER, item.panel.buffer);
        attribute(flat.a.p, 3, 20, 0);
        attribute(flat.a.t, 2, 20, 12);
        gl.bindTexture(gl.TEXTURE_2D, item.picture.texture);
        gl.uniform1i(flat.u.map, 0);
        gl.uniform1f(flat.u.fade, item.fade === undefined ? 1 : item.fade);
        gl.uniformMatrix4fv(flat.u.model, false, item.model);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
    }
    return { gl, mesh, panel, picture, draw };
  }

  window.Toon = {
    createRenderer, Bundle, box, tube, ball, roof,
    identity, mul, chain, move, size, rotX, rotY, rotZ, standOn, perspective, lookAt, unit
  };
})();
