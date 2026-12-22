// Orthographic fallback for machines without WebGL2. Render the Three.js scene
// directly with a z-buffer and barycentric interpolation of normals and UVs.
// Normal, depth, print direction and albedo are shaded in a deferred pass.
import { Matrix3 } from "three";
const colour = (hex) => parseInt(hex.slice(1), 16);
const TAU = Math.PI * 2,
  sq = (a) => a * a,
  sat = (a) => Math.min(1, Math.max(0, a));
const bytes = new WeakMap();
function pixels(art) {
  if (!bytes.has(art)) {
    const c = document.createElement("canvas");
    c.width = art.width;
    c.height = art.height;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(art, 0, 0);
    bytes.set(art, ctx.getImageData(0, 0, c.width, c.height).data);
  }
  return bytes.get(art);
}
export function software(canvas) {
  const ctx = canvas.getContext("2d", { alpha: true });
  let W = 0,
    H = 0,
    image,
    depth,
    normalX,
    normalY,
    normalZ,
    albedo,
    paths;
  let trans = new Float32Array(0);
  let scan = new Uint8ClampedArray(0);
  let budget = 665000,
    frames = 0,
    elapsed = 0;
  const normal = new Matrix3();
  const cache = new Map();
  function size(w, h) {
    W = w;
    H = h;
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    const key = W + "x" + H;
    let buffers = cache.get(key);
    if (!buffers) {
      if (cache.size > 1) cache.delete(cache.keys().next().value);
      const n = W * H,
        floats = () => new Float32Array(n);
      buffers = [
        ctx.createImageData(W, H),
        floats(),
        floats(),
        floats(),
        floats(),
        new Int32Array(n),
        floats(),
      ];
      cache.set(key, buffers);
    }
    [image, depth, normalX, normalY, normalZ, albedo, paths] = buffers;
    depth.fill(-1e6);
    image.data.fill(0);
  }
  function triangles(mesh, scale, paint) {
    const { position, normal: n, uv } = mesh.geometry.attributes;
    const { kind, pigment, art } = mesh.userData;
    const index = mesh.geometry.index.array;
    const p = position.array,
      a = n.array;
    const m = mesh.matrixWorld.elements,
      d = normal.getNormalMatrix(mesh.matrixWorld).elements;
    const rgb = kind === 1 ? -1 : colour(paint[pigment] || pigment);
    const texture = art ? pixels(art) : null;
    if (trans.length < position.count * 8) trans = new Float32Array(position.count * 8);
    const v = trans;
    for (let i = 0, o = 0; i < p.length; i += 3, o += 8) {
      const x = p[i],
        y = p[i + 1],
        z = p[i + 2];
      const nx = a[i],
        ny = a[i + 1],
        nz = a[i + 2];
      v[o] = (x * m[0] + y * m[4] + z * m[8] + m[12]) * scale + W * 0.5;
      v[o + 1] = H * 0.5 - (x * m[1] + y * m[5] + z * m[9] + m[13]) * scale;
      v[o + 2] = (x * m[2] + y * m[6] + z * m[10] + m[14]) * scale;
      v[o + 3] = nx * d[0] + ny * d[3] + nz * d[6];
      v[o + 4] = nx * d[1] + ny * d[4] + nz * d[7];
      v[o + 5] = nx * d[2] + ny * d[5] + nz * d[8];
      v[o + 6] = texture ? uv.getX(i / 3) * art.width : (x * 0.719 + y * 0.695) * 59;
      v[o + 7] = texture ? (1 - uv.getY(i / 3)) * art.height : z * 71;
    }
    const smooth = sat((scale - 68) / 135);
    for (let i = 0; i < index.length; i += 3) {
      const A = index[i] * 8,
        B = index[i + 1] * 8,
        C = index[i + 2] * 8;
      const ax = v[A],
        ay = v[A + 1],
        bx = v[B],
        by = v[B + 1],
        cx = v[C],
        cy = v[C + 1];
      const abx = bx - ax,
        aby = by - ay,
        acx = cx - ax,
        acy = cy - ay;
      const area = abx * acy - aby * acx;
      if (area >= -0.000001) continue;
      const l = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
        r = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx)));
      const t = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
        b = Math.min(H - 1, Math.floor(Math.max(ay, by, cy)));
      if (t > b || l > r) continue;
      const dx = acy / area,
        dy = -acx / area,
        ex = -aby / area,
        ey = abx / area;
      const az = v[A + 2],
        dz = v[B + 2] - az,
        ez = v[C + 2] - az;
      const top = Math.abs(a[index[i] * 3 + 2]) > 0.86;
      const o = top ? 6 : 7;
      for (let y = t; y <= b; y++) {
        let u = (l - ax) * dx + (y - ay) * dy,
          w = (l - ax) * ex + (y - ay) * ey;
        for (let x = l, s = y * W + l; x <= r; x++, s++, u += dx, w += ex) {
          if (u < -0.00001 || w < -0.00001 || u + w > 1.00001) continue;
          const z = az + dz * u + ez * w;
          if (depth[s] >= z) continue;
          const k = 1 - u - w;
          if (texture) {
            const tx = Math.min(
              art.width - 1,
              Math.max(0, (k * v[A + 6] + u * v[B + 6] + w * v[C + 6]) | 0),
            );
            const ty = Math.min(
              art.height - 1,
              Math.max(0, (k * v[A + 7] + u * v[B + 7] + w * v[C + 7]) | 0),
            );
            const q = (ty * art.width + tx) * 4;
            if (texture[q + 3] < 110) continue;
            albedo[s] = (texture[q] << 16) | (texture[q + 1] << 8) | texture[q + 2];
            paths[s] = 0;
          } else {
            albedo[s] = rgb;
            paths[s] =
              rgb === -1
                ? 0
                : Math.sin((k * v[A + o] + u * v[B + o] + w * v[C + o]) * TAU) *
                  (top ? 0.041 : 0.085) *
                  smooth;
          }
          depth[s] = z;
          normalX[s] = k * v[A + 3] + u * v[B + 3] + w * v[C + 3];
          normalY[s] = k * v[A + 4] + u * v[B + 4] + w * v[C + 4];
          normalZ[s] = k * v[A + 5] + u * v[B + 5] + w * v[C + 5];
        }
      }
    }
  }
  function light(scale, dim, detail, view) {
    const out = image.data;
    const samples = detail ? (view.animate ? 8 : 22) : 6;
    const studio = view.isKey && !dim;
    const sweep = view.sweep || 0;
    const noise = view.isKey ? 7.2 : 11.4;
    const shifts = [];
    for (let k = 0; k < samples; k++) {
      const dist = Math.max(1, scale * (0.012 + 0.186 * sq(k / samples)));
      const angle = 2.4 * k + 0.72;
      const dx = Math.round(dist * Math.cos(angle)),
        dy = Math.round(dist * Math.sin(angle));
      const strength = 1 - Math.max(0, (dx * 0.51 + dy * 0.85) / dist) * 0.66;
      shifts.push([dx + dy * W, dx, dy, 0.7 + 0.36 * dist, strength / samples]);
    }
    const lx = dim ? 0.66 : -0.43,
      ly = dim ? 0.43 : 0.64,
      lz = dim ? 0.62 : 0.64;
    for (let j = 0; j < depth.length; j++) {
      const z = depth[j];
      if (z < -900000) continue;
      let x = normalX[j],
        y = normalY[j],
        n = normalZ[j];
      const len = 1 / Math.sqrt(x * x + y * y + n * n + 0.00001);
      x *= len;
      y *= len;
      n *= len;
      const h = (j / W) | 0,
        w = j - W * h;
      const xx = w / W - 0.5,
        yy = h / H - 0.5;
      const p = albedo[j];
      let ao = 0;
      for (let i = 0; i < samples; i++) {
        const tap = shifts[i];
        const delta = depth[j + tap[0]] - z;
        if (delta > 0.15 && delta < scale * 0.98) {
          const reach = delta * n + x * tap[1] - y * tap[2];
          if (reach > tap[3])
            ao += tap[4] * Math.min(1, (reach - tap[3]) / (tap[3] * 1.3)) * (1 - delta / scale);
        }
      }
      const shadow = Math.max(0.37, 1 - ao * 1.27);
      let seed = Math.imul(w, 33683) ^ Math.imul(h, 13331);
      seed = Math.imul(seed ^ (seed >>> 15), 1103515245);
      const grain = (seed >>> 17) / 32767 - 0.5;
      const s = j * 4;
      if (p === -1) {
        // Polished steel reflects the softboxes, two black flags and the warm floor.
        const u = 2 * n * x + 0.19 * xx,
          v = 2 * n * y - 0.24 * yy,
          f = 2 * n * n - 1;
        const bar = v + 0.26 * u + 0.14 * f + 0.11 * sweep;
        let a = 40 + 85 * sat(bar + 0.32) + 34 * sat(-f);
        a += 149 * sat((bar - 0.156) * 18) * sat((0.72 - bar) * 9);
        a += 115 * sat(1 - Math.abs(bar + 0.48) * 6.1);
        a += 184 * sat(1 - Math.abs(u + 0.405 * f - 0.37) * 5.7) * sat((v + 0.74) * 10);
        a *= 1 - 0.86 * sat(1 - Math.abs(bar + 0.062) * 10.5);
        a *= 1 - 0.82 * sat(1 - Math.abs(u + 0.33 * f + 0.62) * 8);
        a += 117 * sat(1 - Math.abs(bar - 0.87) * 11) + 126 * sat(1 - Math.abs(u + 0.84) * 14);
        a += 110 * sat(1 - n * 6);
        a = (a + grain * 4) * shadow;
        out[s] = a * 1.018;
        out[s + 1] = a;
        out[s + 2] = a * (dim ? 1.09 : 0.963);
      } else {
        const r = p >> 16,
          g = (p >> 8) & 255,
          b = p & 255;
        const l = x * lx + y * ly + n * lz;
        const shine = Math.max(0, -0.3 * x + 0.41 * y + 0.861 * n);
        const side = sat(n);
        const edge = 1 - side;
        const gloss = sq(shine * shine);
        let spec = 32 * gloss * gloss * gloss + 12 * gloss + edge * edge * edge * 13 + side * 3.5;
        let light =
          0.423 + 0.34 * Math.max(0, l) + 0.178 * l + 0.075 * y + 0.16 * n - 0.145 * yy - 0.083 * xx;
        if (studio) {
          const stripe = sat(1 - 4 * Math.abs(xx - 0.77 * yy + 0.43 - sweep * 0.85));
          spec = spec * 0.57 + (8.6 + stripe * 5) * side;
          light += 0.097 * side - 0.06 * Math.max(0, l) + 0.039 * stripe;
        }
        const val = (Math.min(light, 1.04) + paths[j]) * shadow * (dim ? 0.88 : 1);
        const white = (spec * (1 - (0.64 * g) / 255) + grain * noise) * shadow;
        out[s] = r * val + white * (studio ? 1.05 : 1);
        out[s + 1] = g * val + white;
        out[s + 2] = b * val + white * (studio ? 0.935 : 1.02);
      }
      out[s + 3] = 255;
    }
  }
  // Filter just the silhouette and sub-pixel steel highlights. Use
  // premultiplied coverage to avoid a dark fringe over the warm wall.
  function filterEdges() {
    const out = image.data;
    if (scan.length < out.length) scan = new Uint8ClampedArray(out.length);
    scan.set(out);
    const neighbours = [-1, 1, -W, W];
    for (let j = W + 1; j < depth.length - W - 1; j++) {
      const i = 4 * j;
      const solid = scan[i + 3];
      if (
        solid &&
        albedo[j] !== -1 &&
        scan[i - 1] &&
        scan[i + 7] &&
        scan[i - 4 * W + 3] &&
        scan[i + 4 * W + 3]
      )
        continue;
      if (!solid && !scan[i - 1] && !scan[i + 7] && !scan[i - 4 * W + 3] && !scan[i + 4 * W + 3])
        continue;
      const centre = solid ? 6 : 0;
      let r = scan[i] * centre,
        g = scan[i + 1] * centre,
        b = scan[i + 2] * centre,
        n = centre;
      for (const step of neighbours) {
        const s = 4 * (j + step);
        if (!scan[s + 3]) continue;
        r += scan[s];
        g += scan[s + 1];
        b += scan[s + 2];
        n++;
      }
      if (!n) continue;
      out[i] = r / n;
      out[i + 1] = g / n;
      out[i + 2] = b / n;
      out[i + 3] = 25.5 * n;
    }
  }
  return {
    render(scene, view, paint, dim, detail) {
      const timed = view.animate && detail && frames < 14;
      const start = timed ? performance.now() : 0;
      const ratio = detail
        ? view.animate
          ? Math.min(1.6, Math.sqrt(budget / (view.w * view.h)))
          : Math.min(2, Math.sqrt(2500000 / (view.w * view.h)))
        : Math.min(1.1, Math.sqrt(345000 / (view.w * view.h)));
      size(Math.max(1, Math.round(view.w * ratio)), Math.max(1, Math.round(view.h * ratio)));
      scene.updateMatrixWorld(true);
      scene.traverseVisible((m) => {
        if (m.isMesh) triangles(m, view.scale * ratio, paint);
      });
      light(view.scale * ratio, dim, detail, view);
      if (view.isKey && view.animate) filterEdges();
      ctx.putImageData(image, 0, 0);
      // Ignore warm-up. Lower only the moving preview budget on slower
      // CPUs. Pausing or releasing a drag always restores print detail.
      if (timed) {
        frames++;
        if (frames > 4) elapsed += Math.min(150, performance.now() - start);
        if (frames === 14 && elapsed > 525) budget = 460000;
      }
    },
    dispose() {
      cache.clear();
    },
  };
}
