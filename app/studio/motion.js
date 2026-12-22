// Measured poses from the five-second keychain shot. The reference passes
// straight through a second printed face. Rock the parts back at the edge
// instead, keeping the real unprinted back on the single-sided samples.
// Columns: time, yaw, pitch, roll, large ring pitch, swivel and in-plane twist.
// prettier-ignore
const charcoal = [
  [0,    26, -12, -14, -46, -11,-10],
  [0.5,   2, -13, -16, -40, -11, -3],
  [1,   -27, -10, -13, -36, -11,  1],
  [1.5, -66,  -7,  -7, -19,  -4,  0],
  [1.67,-89,  -5,  -5, -12,   0,  0],
  [1.86,-70,  -4,  -3, -10,   1,  0],
  [2,   -58,  -4,  -2,  -8,  -8,  0],
  [2.5, -35,  -5,  -1,  -1, -14, -1],
  [3,   -11,  -6,  -4, -13,  -6, -3],
  [3.5,  15,  -8,  -7, -27,  10, -9],
  [4,    18, -10, -11, -36,   4, -5],
  [4.5,  20, -12, -13, -42,   0, -6],
  [5.05, 26, -12, -14, -46, -11,-10],
];
// prettier-ignore
const sand = [
  [0,     11, -15,  -3, -39,   0, -2],
  [0.5,    3, -14,  -4, -41,   3, -1],
  [1,    -11, -11,  -6, -41,  -6,  0],
  [1.5,  -35,  -9, -11, -32, -12,  1],
  [1.9,  -72,  -8, -11, -21,  -7,  1],
  [2.06, -89,  -7, -10, -18,   0,  0],
  [2.25, -71,  -6,  -8, -13,   7,  0],
  [2.5,  -52,  -6,  -6,  -4,  -8,  0],
  [3,    -23,  -7,  -4, -15,  -9,  0],
  [3.5,    9, -10,  -3, -25,  13, -6],
  [4,     15, -11,  -3, -34,   6, -4],
  [4.5,   13, -13,  -3, -38,   3, -3],
  [5.05,  11, -15,  -3, -39,   0, -2],
];
// Lens, lateral drift, body spacing, distance to the second tag, lift,
// height of the second tag relative to the first, and window-light sweep.
// prettier-ignore
const camera = [
  [0,    0.928,  0,    1.151, 0.902, 0,    -0.146, 0],
  [0.5,  0.938, -0.02, 1.167, 0.908, 0.008,-0.142, 0.13],
  [1,    0.962, -0.11, 1.169, 0.925, 0.016,-0.132, 0.32],
  [1.5,  0.984, -0.23, 1.121, 0.939, 0.024,-0.112, 0.61],
  [2,    1.010, -0.14, 1.075, 0.945, 0.026,-0.097, 0.84],
  [2.5,  1.039, -0.08, 1.085, 0.949, 0.014,-0.091, 0.97],
  [3,    1.058, -0.071,1.142, 0.951, 0.005,-0.090, 1],
  [3.5,  1.067, -0.069,1.159, 0.949,-0.005,-0.093, 0.91],
  [4,    1.047, -0.077,1.164, 0.937,-0.023,-0.103, 0.77],
  [4.5,  0.990, -0.045,1.160, 0.917,-0.016,-0.121, 0.4],
  [5.05, 0.928,  0,    1.151, 0.902, 0,    -0.146, 0],
];
export const duration = camera.at(-1)[0];
export const splitRadius = 0.839;
export const jointHeight = 1.79;

// Periodic cubic Hermite interpolation. Set tangents to zero at extrema:
// the tags decelerate into their edge views without flipping over.
function track(keys) {
  const count = keys.length - 1;
  const slopes = keys.map((row, i) => {
    const left = keys[(i + count - 1) % count];
    const right = keys[(i + 1) % count];
    const dt0 = row[0] - left[0] + (i === 0 ? duration : 0);
    const dt1 = right[0] - row[0] + (i === count ? duration : 0);
    return row.map((x, j) => {
      const l = (x - left[j]) / dt0;
      const r = (right[j] - x) / dt1;
      return l * r > 0 ? (2 * l * r) / (l + r) : 0;
    });
  });
  return (t) => {
    let i = 0;
    while (i < count - 1 && t > keys[i + 1][0]) i++;
    const a = keys[i],
      b = keys[i + 1],
      dt = b[0] - a[0],
      u = (t - a[0]) / dt;
    const k = u * u * (3 - 2 * u);
    return a
      .slice(1)
      .map(
        (x, j) =>
          x +
          k * (b[j + 1] - x) +
          dt * u * (1 - u) * ((1 - u) * slopes[i][j + 1] - u * slopes[i + 1][j + 1]),
      );
  };
}
const lead = track(charcoal),
  follow = track(sand),
  lens = track(camera);
const deg = Math.PI / 180;

function poseTag(tag, angles) {
  const [yaw, pitch, roll, hinge, swivel, twist] = angles;
  tag.rotation.set(pitch * deg, yaw * deg, roll * deg, "ZXY");
  const ring = tag.getObjectByName("split-ring");
  ring.rotation.set(hinge * deg, swivel * deg, twist * deg, "YXZ");
  // Pivot on a point inside the small connector. Its centre moves as the
  // ring inclines, keeping the two pieces of steel interlocked.
  ring.position.set(0, splitRadius, 0).applyQuaternion(ring.quaternion);
  ring.position.y += jointHeight;
}

export function posePair(holder, seconds) {
  const t = ((seconds % duration) + duration) % duration;
  const [scale, pan, gap, relative, lift, offset, sweep] = lens(t);
  const [first, second] = holder.children;
  first.position.set(-gap, lift, 0.45);
  second.position.set(gap, lift + offset, -0.45);
  second.scale.setScalar(relative);
  poseTag(first, lead(t));
  poseTag(second, follow(t));
  return { scale, pan, sweep };
}

// Fit the entire camera path, including the raised rings at mid-turn.
// Keep the same envelope across colours, logos and print styles.
export function framePair(rig, seconds, w, h) {
  const shot = posePair(rig.children[0], seconds);
  const pixels = Math.min(w / (w < 520 ? 5.56 : 5.6), h / (h < 550 ? 6.4 : 6.22));
  rig.scale.setScalar(shot.scale * (1.07 - 0.07 * shot.sweep));
  rig.position.set(shot.pan, 0.04 - 0.32 * shot.sweep, 0);
  return { pixels, sweep: shot.sweep };
}
