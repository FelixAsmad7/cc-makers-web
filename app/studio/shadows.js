// Orthographic projection of the sample outlines onto the studio table.
// A grazing view of the plane compresses depth into a narrow shadow.
// Compute from world matrices so dragging, hinges and zoom stay in sync.
import { Vector3 } from "three";
import { splitRadius } from "./motion.js";

function hull(p) {
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const side = (points) => {
    const stack = [];
    for (const v of points) {
      while (stack.length >= 2) {
        const a = stack[stack.length - 2],
          b = stack[stack.length - 1];
        if ((b[0] - a[0]) * (v[1] - a[1]) > (b[1] - a[1]) * (v[0] - a[0])) break;
        stack.pop();
      }
      stack.push(v);
    }
    stack.pop();
    return stack;
  };
  return side(p).concat(side(p.reverse()));
}

export function studioFloor(ground) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const point = new Vector3();
  ground.appendChild(canvas);
  return (rig, view, sweep, dim) => {
    const { w, h, scale } = view;
    const depth = 2.355 + sweep * 0.36;
    const floor = h / 2 + depth * scale;
    const tilt = 0.079 + 0.018 * sweep;
    const ratio = Math.min(2, 1800 / w);
    const width = Math.round(w * ratio);
    const height = Math.round(h * ratio * 0.27);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w + 1, h * 0.27 + 1);
    const light = dim ? -0.84 : 0.87;
    function project(matrix, x, y, z) {
      point.set(x, y, z).applyMatrix4(matrix);
      const rise = Math.max(0, depth + point.y);
      return [
        w / 2 + (point.x + light * rise) * scale,
        floor - 0.73 * h + scale * (point.z * tilt + (0.008 + 0.021 * sweep) * rise + 0.012 * point.x),
      ];
    }
    rig.children[0].children.forEach((tag, i) => {
      const cast = [];
      const { outline, halfDepth } = tag.userData;
      for (const [x, y] of outline) {
        for (const z of [-halfDepth, halfDepth]) cast.push(project(tag.matrixWorld, x, y, z));
      }
      const path = hull(cast);
      if (!path.length) return;
      const start = dim ? path.at(-1)[0] : path[0][0];
      const fade = ctx.createLinearGradient(start, 0, start + scale * light * 4.4, 0);
      const ink = dim ? "10,13,14" : "85,51,30";
      fade.addColorStop(0, "rgba(" + ink + ",0.40)");
      fade.addColorStop(1, "rgba(" + ink + ",0.06)");
      ctx.globalAlpha = i ? 0.64 : 0.84;
      ctx.fillStyle = fade;
      ctx.shadowColor = "rgba(" + ink + ",0.39)";
      ctx.shadowBlur = scale * ratio * 0.067;
      ctx.beginPath();
      for (const v of path) ctx.lineTo(...v);
      ctx.closePath();
      ctx.fill();
      const ring = tag.getObjectByName("split-ring").matrixWorld;
      ctx.beginPath();
      for (let j = 0; j <= 40; j++) {
        const a = (j * Math.PI) / 20;
        ctx.lineTo(...project(ring, Math.cos(a) * splitRadius, Math.sin(a) * splitRadius, 0));
      }
      ctx.closePath();
      ctx.globalAlpha = 0.064;
      ctx.strokeStyle = "rgb(" + ink + ")";
      ctx.lineWidth = scale * 0.04;
      ctx.stroke();
    });
  };
}
