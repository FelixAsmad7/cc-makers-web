// All parts are dimensioned in model space. Z is the print axis on the front
// faces. The same indexed meshes feed the WebGL and software renderers.
import * as T from "three";
import { posePair, splitRadius } from "./motion.js";

const TAU = 2 * Math.PI;
const dark = "#303339",
  bone = "#d7c8b4",
  ink = "#256e84",
  bronze = "#444349";
const clamp = (x, min, max) => Math.max(min, Math.min(x, max));
const V = (x, y) => new T.Vector2(x, y);
function outline(points, radius = 0) {
  const s = new T.Shape();
  const pts = points.map(([x, y]) => V(x, y));
  pts.forEach((p, i) => {
    const prev = pts[(i + pts.length - 1) % pts.length],
      next = pts[(i + 1) % pts.length];
    const a = p.clone().lerp(prev, Math.min(0.46, radius / prev.distanceTo(p)));
    const b = p.clone().lerp(next, Math.min(0.46, radius / next.distanceTo(p)));
    if (i) s.lineTo(a.x, a.y);
    else s.moveTo(a.x, a.y);
    if (radius) s.quadraticCurveTo(p.x, p.y, b.x, b.y);
  });
  s.closePath();
  return s;
}
const rect = (w, h, r, x = 0, y = 0) =>
  outline(
    [
      [x - w / 2, y - h / 2],
      [x + w / 2, y - h / 2],
      [x + w / 2, y + h / 2],
      [x - w / 2, y + h / 2],
    ],
    r,
  );
function hole(s, x, y, r) {
  const h = new T.Path();
  h.absarc(x, y, r, 0, TAU, false);
  s.holes.push(h);
}
function circle(r, inner = 0) {
  const s = new T.Shape();
  s.absarc(0, 0, r, 0, TAU, false);
  if (inner) hole(s, 0, 0, inner);
  return s;
}
function arc(r, width, a, b, rounded = false) {
  const s = new T.Shape();
  s.absarc(0, 0, r + width / 2, a, b, false);
  if (rounded) s.absarc(r * Math.cos(b), r * Math.sin(b), width / 2, b, b + Math.PI, false);
  s.absarc(0, 0, r - width / 2, b, a, true);
  if (rounded) s.absarc(r * Math.cos(a), r * Math.sin(a), width / 2, a + Math.PI, a + TAU, false);
  s.closePath();
  return s;
}
// Weld coincident vertices only across smooth parts of a bevel. Keeping
// creases separate avoids highlights bleeding onto flat print surfaces.
function bevelMesh(s, height, b, segments = 12) {
  const g = new T.ExtrudeGeometry(s, {
    depth: Math.max(0.001, height - 2 * b),
    steps: 1,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 3,
    curveSegments: segments,
  });
  g.translate(0, 0, b);
  const p = g.attributes.position,
    n = g.attributes.normal;
  const seen = new Map(),
    vertices = [],
    normals = [],
    ix = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = n.getX(i),
      c = n.getY(i),
      d = n.getZ(i);
    const key = Math.round(x * 1e5) + ":" + Math.round(y * 1e5) + ":" + Math.round(z * 1e5);
    let ids = seen.get(key);
    if (!ids) {
      ids = [];
      seen.set(key, ids);
    }
    let j = -1;
    for (const k of ids) {
      const u = normals[k],
        v = normals[k + 1],
        w = normals[k + 2];
      if (a * u + c * v + d * w > 0.76 * Math.sqrt(u * u + v * v + w * w)) {
        j = k;
        break;
      }
    }
    if (j === -1) {
      j = vertices.length;
      ids.push(j);
      vertices.push(x, y, z);
      normals.push(a, c, d);
    } else {
      normals[j] += a;
      normals[j + 1] += c;
      normals[j + 2] += d;
    }
    ix.push(j / 3);
  }
  g.dispose();
  const out = new T.BufferGeometry();
  out.setIndex(ix);
  out.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  out.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  out.normalizeNormals();
  return out;
}
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function part(parent, geo, pigment, x = 0, y = 0, z = 0, kind = 0) {
  const mat = new T.MeshBasicMaterial();
  const mesh = new T.Mesh(geo, mat);
  mesh.userData = { pigment, kind };
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function slab(parent, path, thickness, b, color, z, x = 0, y = 0, steps = 10) {
  return part(parent, bevelMesh(path, thickness, b, steps), color, x, y, z);
}
function disc(parent, r, depth, bevel, color, z, hole = 0) {
  return slab(parent, circle(r, hole), depth, bevel, color, z, 0, 0, 44);
}
function frame(w, h, r, stroke) {
  const s = rect(w, h, r);
  s.holes.push(rect(w - stroke * 2, h - stroke * 2, Math.max(0.002, r - stroke)));
  return s;
}
function signal(parent, x, y, z, k, color, h, count = 4) {
  const g = group(parent, x, y, z);
  g.scale.set(k, k, 1);
  for (let i = 0; i < count; i++) {
    const r = 0.07 + i * 0.087;
    slab(g, arc(r, 0.037, -0.754, 0.754, true), h, Math.min(h * 0.22, 0.007), color, 0, 0, 0, 9);
  }
  return g;
}
function triangleMark(g, z, h, paint) {
  const b = Math.min(0.011, h * 0.28);
  // Two open ribbons interlocked in a triangular monogram.
  const a = outline(
    [
      [-0.772, -0.531],
      [0, 0.793],
      [0.18, 0.48],
      [0.119, 0.377],
      [0, 0.59],
      [-0.595, -0.432],
      [0.342, -0.432],
      [0.399, -0.531],
    ],
    0.012,
  );
  const c = outline(
    [
      [-0.442, -0.34],
      [0.276, 0.896],
      [1.004, -0.34],
    ],
    0.013,
  );
  c.holes.push(
    outline(
      [
        [-0.262, -0.24],
        [0.276, 0.69],
        [0.825, -0.24],
      ],
      0.005,
    ),
  );
  const mark = group(g, -0.06, -0.365, z);
  mark.scale.set(0.903, 0.944, 1);
  slab(mark, a, h, b, paint, 0);
  slab(mark, c, h, b, paint, 0);
  slab(
    mark,
    outline(
      [
        [0.105, 0.164],
        [0.163, 0.271],
        [0.625, -0.531],
        [0.515, -0.531],
      ],
      0.01,
    ),
    h,
    b,
    paint,
    0.001,
  );
}
function squareMark(g, z, h, color) {
  const mark = group(g, 0, -0.205, z);
  mark.rotation.z = Math.PI / 4;
  const b = Math.min(h * 0.24, 0.012);
  for (const [size, stroke] of [
    [1.1, 0.056],
    [0.558, 0.062],
  ]) {
    slab(mark, frame(size, size, 0.035, stroke), h, b, color, 0);
  }
  const a = slab(mark, frame(1.112, 1.112, 0.035, 0.056), h, b, color, 0.002);
  a.rotation.z = 0.332;
}
// Extract the outline of the alpha mask at print-preview resolution.
// The wall mesh connects the coloured top surface to its physical base.
const masks = new WeakMap();
function logoMask(art) {
  if (masks.has(art)) return masks.get(art);
  const c = document.createElement("canvas");
  const scale = Math.min(1, 180 / Math.max(art.width, art.height));
  const w = (c.width = Math.max(1, Math.round(art.width * scale))),
    h = (c.height = Math.max(1, Math.round(art.height * scale)));
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(art, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const solid = (x, y) => x >= 0 && x < w && y >= 0 && y < h && data[(x + y * w) * 4 + 3] > 110;
  const edges = [];
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (!solid(i, j)) continue;
      const left = i / w,
        right = (i + 1) / w,
        top = 1 - j / h,
        bot = 1 - (j + 1) / h;
      const mark = (a, b, c, d) => edges.push([a, b, c, d, (i + 0.5) / w, 1 - (j + 0.5) / h]);
      if (!solid(i, j - 1)) mark(right, top, left, top);
      if (!solid(i - 1, j)) mark(left, top, left, bot);
      if (!solid(i, j + 1)) mark(left, bot, right, bot);
      if (!solid(i + 1, j)) mark(right, bot, right, top);
    }
  masks.set(art, edges);
  return edges;
}
function addLogo(g, art, x, y, z, w, h, thickness = 0.003) {
  const ratio = art.width / art.height;
  const width = Math.min(w, h * ratio),
    height = Math.min(h, w / ratio);
  const geo = new T.PlaneGeometry(width, height);
  part(g, geo, "#ffffff", x, y, z, 2).userData.art = art;
  if (thickness < 0.006) return;
  const vertices = [],
    uvs = [],
    indices = [];
  for (const [a, b, c, d, u, v] of logoMask(art)) {
    const e = vertices.length / 3;
    const x0 = (a - 0.5) * width,
      x1 = (c - 0.5) * width,
      y0 = (b - 0.5) * height,
      y1 = (d - 0.5) * height;
    vertices.push(x0, y0, -thickness, x1, y1, -thickness, x1, y1, 0, x0, y0, 0);
    uvs.push(u, v, u, v, u, v, u, v);
    indices.push(e, e + 1, e + 2, e, e + 2, e + 3);
  }
  if (indices.length) {
    const walls = new T.BufferGeometry();
    walls.setIndex(indices);
    walls.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    walls.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    walls.computeVertexNormals();
    part(g, walls, "#ffffff", x, y, z, 2).userData.art = art;
  }
}
function coil(parent, r, thick, y, phase, turns = 1.93) {
  const style = group(parent, 0, y, 0);
  const vs = [],
    ns = [],
    indices = [];
  const segments = 156,
    sides = 18;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments,
      a = t * TAU * turns + phase;
    const ca = Math.cos(a),
      sa = Math.sin(a);
    for (let j = 0; j <= sides; j++) {
      const theta = (j * TAU) / sides,
        c = Math.cos(theta),
        s = Math.sin(theta);
      const rad = r + thick * c;
      vs.push(rad * ca, rad * sa, thick * (s * 0.725 + (t - 0.5) * turns * 1.46));
      ns.push(c * ca, c * sa, s);
      if (i < segments && j < sides) {
        const k = i * (sides + 1) + j;
        indices.push(k, k + sides + 1, k + 1, k + 1, k + sides + 1, k + sides + 2);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new T.Float32BufferAttribute(vs, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(ns, 3));
  part(style, geo, "#b5b4af", 0, 0, 0, 1);
  for (const i of [0, 1]) {
    const a = i * turns * TAU + phase;
    const cap = part(
      style,
      new T.CircleGeometry(thick, sides),
      "#99999a",
      r * Math.cos(a),
      r * Math.sin(a),
      thick * (i - 0.5) * turns * 1.46,
      1,
    );
    cap.rotation.order = "ZXY";
    cap.rotation.set(i ? -Math.PI / 2 : Math.PI / 2, 0, a);
    cap.scale.y = 0.725;
  }
  return style;
}
function tag(parent, cfg, front, art) {
  const base = front ? "base" : "alternate",
    paint = front ? "accent" : "contrast";
  const thickness = cfg.finish === "Full 3D" ? 0.435 : 0.317;
  const h = cfg.finish === "Flat" ? 0.005 : cfg.finish === "Raised" ? 0.074 : 0.16;
  const g = group(parent);
  const edge = [
    [0.53, 1.535],
    [1.055, 0.94],
    [1.055, -1.035],
    [0.575, -1.546],
    [-0.575, -1.546],
    [-1.055, -1.035],
    [-1.055, 0.94],
    [-0.53, 1.535],
  ];
  const s = outline(edge, 0.173);
  hole(s, 0, 1.235, 0.153);
  const z = thickness * 0.5;
  g.userData = { outline: edge, halfDepth: z };
  slab(g, s, thickness, 0.041, base, -z, 0, 0, 22);
  // A narrow outline follows the outermost pass of the print head.
  const inset = outline(
    edge.map(([x, y]) => [x * 0.978, y * 0.985]),
    0.15,
  );
  inset.holes.push(
    outline(
      edge.map(([x, y]) => [x * 0.966, y * 0.976]),
      0.148,
    ),
  );
  slab(g, inset, 0.003, 0.001, "edge" + (front ? "A" : "B"), z);
  if (art) addLogo(g, art, 0, -0.216, z + h, 1.59, 1.55, h);
  else if (front) triangleMark(g, z + 0.0002, h, paint);
  else squareMark(g, z + 0.0002, h, paint);
  if (cfg.nfc && front) signal(g, 0.443, 0.712, z, 1.04, paint, h * 0.78);
  if (cfg.finish === "Full 3D") {
    const reverse = group(g);
    reverse.rotation.y = Math.PI;
    if (art) addLogo(reverse, art, 0, -0.15, z + h, 1.65, 1.6, h);
    else if (front) triangleMark(reverse, z, h, paint);
    else squareMark(reverse, z, h, paint);
  }
  // Jump ring passes through a true hole in the tag. The larger ring is
  // a two-turn helical strip, viewed edge-on at some angles.
  const hoop = coil(g, 0.365, 0.049, 1.592, 1.56);
  hoop.rotation.set(-0.05, front ? 1.39 : 1.72, 0, "YXZ");
  const ring = coil(g, splitRadius, 0.053, 0, -0.28);
  ring.name = "split-ring";
  return g;
}
function pair(parent, cfg, art) {
  tag(parent, cfg, true, art);
  tag(parent, cfg, false, art);
  posePair(parent, 0);
}
function coaster(parent, cfg, front, art) {
  const g = group(parent);
  const base = front ? "base" : "alternate",
    paint = front ? "accent" : "alternate";
  const h = cfg.finish === "Flat" ? 0.005 : 0.076;
  disc(g, 1.81, 0.195, 0.033, base, -0.12);
  disc(g, 1.79, 0.059, 0.018, base, 0.075, 1.647);
  if (art) addLogo(g, art, 0, 0, 0.075 + h, 2.18, 1.94, h);
  else {
    disc(g, 0.663, h, Math.min(0.012, h * 0.25), paint, 0.075, 0.555);
    if (!front) for (const r of [1.02, 1.329]) disc(g, r, h, 0.012 * (h > 0.01), paint, 0.075, r - 0.117);
    else {
      for (const [k, offset] of [
        [0.91, 0],
        [1.208, Math.PI],
      ]) {
        const s = group(g, 0, 0, 0.075);
        s.rotation.z = offset + 0.38;
        for (const ang of [0, Math.PI]) {
          slab(
            s,
            arc(k, 0.1, ang + 0.09, ang + Math.PI - 0.09),
            h,
            Math.min(0.011, h * 0.2),
            paint,
            0,
            0,
            0,
            38,
          );
        }
      }
      for (const ang of [0.38, 0.38 + Math.PI]) {
        const line = group(g, 0, 0, 0.076);
        line.rotation.z = ang;
        slab(line, rect(0.4, 0.205, 0.008), h, Math.min(0.009, h * 0.24), paint, 0.001, 1.059, 0);
      }
    }
  }
  if (cfg.nfc && front)
    signal(
      g,
      art ? 1 : -0.197,
      art ? 0.868 : 0,
      0.076,
      art ? 0.96 : 1.23,
      front ? "engrave" : dark,
      h * 0.55,
    );
  return g;
}
function coasters(parent, cfg, art) {
  const a = coaster(parent, cfg, true, art),
    b = coaster(parent, cfg, false, art);
  a.rotation.set(-0.861, -0.09, -0.19, "YXZ");
  a.position.set(0.61, -0.826, 1.1);
  b.rotation.set(-0.26, 0.61, 0.25, "YXZ");
  b.position.set(-0.825, 0.585, -0.996);
  b.scale.setScalar(0.945);
}
function magnet(parent, cfg, art) {
  const g = group(parent);
  g.rotation.set(-0.79, 0.17, 0.58, "ZXY");
  const h = cfg.finish === "Flat" ? 0.009 : cfg.finish === "Raised" ? 0.118 : 0.257;
  const b = Math.min(0.014, h * 0.2);
  const s = outline(
    [
      [-1.69, 1.2],
      [-1.04, 1.2],
      [-0.74, 1.45],
      [0.77, 1.45],
      [1, 1.21],
      [1.68, 1.21],
      [1.68, -1.19],
      [1.11, -1.19],
      [0.878, -1.48],
      [-0.858, -1.48],
      [-1.11, -1.19],
      [-1.69, -1.19],
    ],
    0.05,
  );
  slab(g, s, 0.239, 0.036, "base", -0.16);
  disc(g, 0.94, 0.045, 0.01, "#424243", -0.203);
  const tri = (p, z, paint) => slab(g, outline(p, 0.018), h, b, paint, z);
  if (art) addLogo(g, art, 0, 0, 0.08 + h, 2.47, 1.72, h);
  else {
    tri(
      [
        [-1.2, -0.46],
        [0.17, 1.3],
        [1.07, -0.46],
      ],
      0.08,
      "accent",
    );
    tri(
      [
        [-0.339, -0.3],
        [0.27, 0.77],
        [0.772, -0.3],
      ],
      0.081 + h,
      "accent",
    );
    tri(
      [
        [-1, -0.423],
        [-0.691, 0.091],
        [-0.385, -0.423],
      ],
      0.081 + h,
      "alternate",
    );
    tri(
      [
        [-1.463, 0.51],
        [-0.747, 0.74],
        [-1.089, -0.02],
      ],
      0.08,
      "alternate",
    );
    tri(
      [
        [-0.8, 1.22],
        [-0.136, 1.22],
        [-0.768, 0.799],
      ],
      0.08,
      "alternate",
    );
    tri(
      [
        [-0.673, -1.03],
        [0.387, -1.03],
        [0.355, -1.347],
      ],
      0.08,
      "alternate",
    );
    tri(
      [
        [0.53, -1.03],
        [0.883, -1.03],
        [0.632, -1.35],
      ],
      0.08,
      "alternate",
    );
    for (const r of [0.42, 0.627])
      slab(g, arc(r, 0.105, -0.753, 1.757), h, b, "alternate", 0.08, 0.744, 0.555, 27);
    for (const y of [-0.64, -0.853]) slab(g, rect(2.88, 0.092, 0.011), h, b, "alternate", 0.08, 0, y);
  }
  if (cfg.nfc) signal(g, 1.1, -0.3, 0.08, 1, "accent", h);
}
function cards(parent, cfg, art) {
  const h = cfg.finish === "Flat" ? 0.004 : 0.044;
  const g = group(parent),
    a = group(g),
    b = group(g);
  g.rotation.x = -0.37;
  for (const [c, front] of [
    [a, true],
    [b, false],
  ]) {
    slab(c, rect(4.43, 2.768, 0.184), 0.082, 0.019, front ? "base" : "alternate", -0.045);
    if (art) addLogo(c, art, 0, 0, 0.04 + h, 2.26, 1.525, h);
    else {
      const motif = group(c, -1.481, -0.424, 0.04);
      motif.scale.set(0.535, 0.535, 1);
      if (front) triangleMark(motif, 0, h, "accent");
      else squareMark(motif, 0, h, "contrast");
    }
    signal(c, 1.55, 0.936, 0.04, 1.06, front ? "accent" : "contrast", h);
    const back = group(c, 0, 0, -0.046);
    back.rotation.y = Math.PI;
    if (art) addLogo(back, art, 0, 0, 0.003, 2.26, 1.525);
    else squareMark(back, 0, 0.003, front ? "accent" : "contrast");
  }
  a.rotation.set(-0.123, -0.09, 0.446, "ZXY");
  a.position.set(-0.147, 0.195, 0.53);
  b.rotation.z = -0.258;
  b.position.set(0.334, -0.36, -0.509);
  qr(b, 1.579, -0.74, 0.04, 0.039, "contrast");
}
// Decorative QR-style sample: three finder squares and a fixed scatter of
// modules. It is not a scannable code.
function qr(parent, x, y, z, dot, pigment) {
  const map = group(parent, x, y, z);
  for (let i = 0; i < 21; i++)
    for (let j = 0; j < 21; j++) {
      const a = Math.max(Math.abs(i - 3), Math.abs(j - 3)),
        b = Math.max(Math.abs(i - 17), Math.abs(j - 17)),
        c = Math.max(Math.abs(i - 3), Math.abs(j - 17));
      const k = Math.min(a, b, c);
      if (k <= 4 ? k < 2 || k === 3 : Math.cos(i * 97.1 + j * 139) > 0.04)
        part(map, new T.BoxGeometry(dot, dot, 0.002), pigment, (i - 10) * dot, (j - 10) * dot, 0.002);
    }
  return map;
}
function stand(parent, cfg, art) {
  const g = group(parent);
  g.rotation.set(0.272, -0.582, 0, "XYZ");
  const base = group(g, 0, -1.823, 0);
  base.rotation.x = -Math.PI / 2;
  disc(base, 1.728, 0.297, 0.056, "base", 0);
  disc(base, 1.541, 0.096, 0.037, "base", 0.291);
  const foot = group(g, 0, -0.9, 0.024);
  foot.rotation.x = -0.32;
  slab(foot, rect(1.217, 1.471, 0.062), 0.505, 0.044, "base", -0.29);
  const head = group(g, 0, 0.52, 0);
  head.rotation.x = -0.547;
  const s = rect(2.464, 2.912, 0.282);
  s.holes.push(rect(1.34, 0.208, 0.091, 0, 1.168));
  for (const x of [-1.044, 1.044]) s.holes.push(rect(0.098, 1.816, 0.047, x, -0.019));
  slab(head, s, 0.31, 0.058, "base", -0.141);
  slab(head, rect(1.719, 1.913, 0.173), 0.05, 0.023, "base", 0.17, 0, -0.058);
  const h = cfg.finish === "Flat" ? 0.006 : 0.066;
  if (art) {
    addLogo(head, art, 0, 0.147, 0.22 + h, 1.41, 1.039, h);
    signal(head, -0.133, -0.656, 0.222, 1.341, "accent", h);
  } else {
    for (const dir of [-1, 1]) {
      const w = signal(head, dir * 0.035, 0.212, 0.22, 1.59, "accent", h, 5);
      if (dir === -1) w.rotation.z = Math.PI;
    }
    const text = group(head, 0, -0.536, 0.22);
    text.scale.set(0.82, 0.815, 1);
    const bar = (x, y, width, height, rot = 0) => {
      slab(text, rect(width, height, 0.005), h, Math.min(0.01, h * 0.28), "accent", 0, x, y).rotation.z =
        rot;
    };
    bar(-0.552, 0, 0.053, 0.352);
    bar(-0.314, 0, 0.053, 0.352);
    bar(-0.433, 0, 0.052, 0.403, 0.61);
    bar(-0.13, 0, 0.052, 0.352);
    bar(-0.014, 0.145, 0.253, 0.055);
    bar(-0.03, 0, 0.207, 0.052);
    slab(text, arc(0.157, 0.053, 0.722, TAU - 0.722), h, Math.min(0.01, h * 0.28), "accent", 0, 0.362, 0);
  }
  for (const x of [-0.651, 0.651]) {
    slab(head, rect(0.719, 0.23, 0.114), 0.696, 0.047, "base", 0.096, x, -1.293);
    slab(head, rect(0.704, 0.424, 0.131), 0.197, 0.062, "base", 0.629, x, -1.176);
  }
}
// A freestanding guest Wi-Fi plaque in front of a square wall plaque.
// Both backs stay flat: one rests on a rear leg, the other on adhesive pads.
function plaques(parent, cfg, art) {
  const h = cfg.finish === "Flat" ? 0.005 : 0.062;
  const b = Math.min(0.012, h * 0.25);
  const front = group(parent, -0.62, -0.12, 0.55);
  front.rotation.set(-0.06, -0.36, 0, "YXZ");
  slab(front, rect(2.5, 3.3, 0.17), 0.2, 0.036, "base", -0.1);
  slab(front, frame(2.2, 3.0, 0.11, 0.052), h, b, "accent", 0.1);
  if (art) addLogo(front, art, 0, 0.5, 0.1 + h, 1.65, 1.25, h);
  else {
    const wifi = signal(front, 0, 0.42, 0.1, 1.9, "accent", h);
    wifi.rotation.z = Math.PI / 2;
    slab(front, circle(0.085), h, b, "accent", 0.1, 0, 0.42, 24);
    for (const [w, y] of [
      [1.46, -0.3],
      [1.02, -0.52],
    ])
      slab(front, rect(w, 0.1, 0.03), h, b, "accent", 0.1, 0, y);
  }
  qr(front, -0.42, -1.04, 0.1, 0.03, "accent");
  signal(front, 0.5, -1.04, 0.1, 0.95, "accent", h);
  // Rear leg hinged near the top, angled back to the desk.
  const leg = group(front, 0, 0.35, -0.1);
  leg.rotation.x = 0.44;
  slab(leg, rect(1.0, 2.0, 0.09), 0.1, 0.025, "base", -0.1, 0, -0.98);

  const wall = group(parent, 1.32, 0.52, -0.9);
  wall.rotation.set(-0.04, 0.42, 0.05, "YXZ");
  slab(wall, rect(2.2, 2.2, 0.2), 0.16, 0.03, "alternate", -0.08);
  if (art) addLogo(wall, art, 0, 0.14, 0.08 + h, 1.5, 1.2, h);
  else {
    const mark = group(wall, 0, 0.34, 0.08);
    mark.scale.set(0.8, 0.8, 1);
    squareMark(mark, 0, h, "contrast");
  }
  slab(wall, rect(0.9, 0.085, 0.03), h, b, "contrast", 0.08, -0.26, -0.7);
  signal(wall, 0.6, -0.7, 0.08, 0.88, "contrast", h);
}
const makers = { keychain: pair, magnet, coaster: coasters, cards, stand, plaque: plaques };
export function model(id, cfg, art) {
  const pivot = new T.Group(),
    holder = group(pivot);
  makers[id](holder, cfg, art);
  holder.updateMatrixWorld();
  const box = new T.Box3().setFromObject(holder, true);
  holder.position.sub(box.getCenter(new T.Vector3()));
  const size = box.getSize(new T.Vector3());
  pivot.userData.fit = [size.x, size.y];
  return pivot;
}
export function palette(base) {
  const [r, g, b] = [1, 3, 5].map((n) => parseInt(base.slice(n, n + 2), 16));
  const light = (r * 3 + g * 6 + b) / 10 > 148;
  const alternate = light ? dark : bone;
  const edge = (hex) =>
    "#" +
    [1, 3, 5]
      .map((i) =>
        clamp(parseInt(hex.slice(i, i + 2), 16) - 5, 0, 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("");
  return {
    base,
    engrave: edge(edge(base)),
    alternate,
    accent: light ? dark : base === "#33363c" ? ink : "#efe4cf",
    contrast: light ? "#ecdfcb" : bronze,
    edgeA: edge(base),
    edgeB: edge(alternate),
  };
}
