import * as T from "three";
import { model, palette } from "./models";
import { software } from "./software";
import { webgl } from "./gpu";
import { framePair, duration } from "./motion.js";
import { studioFloor } from "./shadows.js";

const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
const X = new T.Vector3(1, 0, 0),
  Y = new T.Vector3(0, 1, 0);
const identity = new T.Quaternion();

export function createStudio(mount, ground, onPlayback) {
  const floor = studioFloor(ground);
  const scene = new T.Scene(),
    swivel = new T.Group(),
    arm = new T.Group();
  arm.add(swivel);
  scene.add(arm);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let canvas,
    device,
    hardware = false,
    context = null;
  function createDevice(gpu) {
    device?.dispose();
    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    mount.replaceChildren(canvas);
    context = gpu
      ? canvas.getContext("webgl2", {
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        })
      : null;
    hardware = !!context;
    if (hardware) {
      canvas.addEventListener("webglcontextlost", fallback);
      try {
        device = webgl(canvas, context);
        return;
      } catch {
        hardware = false;
      }
    }
    if (context) {
      createDevice(false);
      return;
    }
    device = software(canvas);
  }
  function fallback() {
    if (stopped || !hardware) return;
    createDevice(false);
    schedule();
  }
  createDevice(true);
  let prevId,
    opts,
    artwork,
    rig,
    paint,
    dim = false,
    pending = 0,
    stopped = false,
    visible = true,
    paused = false;
  let playing = !reduced.matches,
    seconds = 0,
    lastFrame = 0;
  let velocity = [0, 0],
    zoom = 1,
    goal = 1,
    spinning = 0,
    homing = false,
    last = 0,
    lastInput = 0,
    transition = 0,
    dir = 1,
    entering = false;
  const drag = new Map(),
    spinQ = new T.Quaternion();
  function rotate(dx, dy) {
    swivel.quaternion.premultiply(spinQ.setFromAxisAngle(Y, dx));
    swivel.quaternion.premultiply(spinQ.setFromAxisAngle(X, dy));
  }
  function schedule() {
    if (!stopped && visible && !document.hidden && !paused && !pending && rig)
      pending = requestAnimationFrame(render);
  }
  function setPlayback(value) {
    playing = value;
    lastFrame = 0;
    onPlayback(value);
    schedule();
  }
  function interrupt() {
    if (prevId === "keychain" && playing) setPlayback(false);
  }
  function togglePlayback() {
    if (
      !playing &&
      (goal !== 1 || swivel.quaternion.angleTo(identity) > 0.001 || spinning || velocity.some(Boolean))
    ) {
      home();
    }
    setPlayback(!playing);
  }
  function touch() {
    lastInput = performance.now();
    homing = false;
    spinning = 0;
    velocity = [0, 0];
    schedule();
  }
  function reset() {
    interrupt();
    seconds = 0;
    home();
  }
  function home() {
    touch();
    transition = 0;
    goal = 1;
    if (reduced.matches) {
      swivel.quaternion.identity();
      zoom = goal;
    } else homing = true;
  }
  function zoomTo(k) {
    interrupt();
    goal = clamp(k, 0.54, 2.72);
    if (reduced.matches) zoom = goal;
    lastInput = performance.now();
    schedule();
  }
  function zoomBy(factor) {
    zoomTo(goal * factor);
  }
  function spin() {
    interrupt();
    touch();
    spinning = 2 * Math.PI;
  }
  function move(e) {
    if (!drag.has(e.pointerId)) return;
    const p = drag.get(e.pointerId),
      dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    const distance = () => {
      const [a, b] = [...drag.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const before = drag.size === 2 ? distance() : 0;
    const dt = Math.max(12, e.timeStamp - p.time);
    drag.set(e.pointerId, { x: e.clientX, y: e.clientY, time: e.timeStamp });
    touch();
    if (drag.size === 2) {
      if (before > 0) zoomBy(distance() / before);
    } else {
      const rate = Math.PI / Math.max(204, Math.min(mount.clientWidth, mount.clientHeight) * 0.83 * zoom);
      rotate(dx * rate, dy * rate);
      if (!reduced.matches) velocity = [dx, dy].map((d) => clamp((d * rate * 1000) / dt, -3.25, 3.25));
    }
  }
  function down(e) {
    if (e.button !== 0) return;
    interrupt();
    mount.setPointerCapture(e.pointerId);
    drag.set(e.pointerId, { x: e.clientX, y: e.clientY, time: e.timeStamp });
    touch();
    mount.classList.add("grabbed");
  }
  function release(e) {
    const p = drag.get(e.pointerId);
    if (!p) return;
    if (e.timeStamp - p.time > 70 || drag.size > 1) velocity = [0, 0];
    drag.delete(e.pointerId);
    if (!drag.size) mount.classList.remove("grabbed");
    lastInput = performance.now();
    schedule();
  }
  function scroll(e) {
    if (
      !e.ctrlKey &&
      mount.clientWidth < 540 &&
      window.innerWidth <= 860 &&
      !document.querySelector(".immersive")
    )
      return;
    e.preventDefault();
    zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0017)));
  }
  function key(e) {
    const arrows = {
      ArrowLeft: [-0.24, 0],
      ArrowRight: [0.24, 0],
      ArrowDown: [0, 0.24],
      ArrowUp: [0, -0.24],
    };
    if (arrows[e.key]) {
      interrupt();
      touch();
      rotate(...arrows[e.key]);
    } else if (e.key === "+" || e.key === "=") zoomBy(1.22);
    else if (e.key === "-") zoomBy(0.81);
    else if (e.key === "0") reset();
    else if (e.key === " ") spin();
    else return;
    e.preventDefault();
  }
  function disposeRig() {
    if (!rig) return;
    swivel.remove(rig);
    rig.traverse((m) => {
      if (m.isMesh) {
        m.geometry.dispose();
        m.material.dispose();
      }
    });
  }
  function update(id, config, art, night) {
    const changed = id !== prevId;
    if (changed || config.finish !== opts?.finish || config.nfc !== opts?.nfc || art !== artwork) {
      disposeRig();
      rig = model(id, config, art);
      swivel.add(rig);
      if (changed) {
        swivel.quaternion.identity();
        ground.classList.toggle("projected", id === "keychain");
        seconds = lastFrame = transition = 0;
        if (id === "keychain") onPlayback(playing);
        zoom = goal = 1;
        touch();
        if (!reduced.matches && (prevId || id !== "keychain")) {
          entering = !prevId;
          const sort = ["keychain", "magnet", "coaster", "cards", "stand", "plaque"];
          dir = entering ? 1 : Math.sign(sort.indexOf(id) - sort.indexOf(prevId));
          transition = performance.now();
        }
      }
    }
    prevId = id;
    opts = config;
    artwork = art;
    dim = night;
    paint = palette(config.base);
    schedule();
  }
  function render(now) {
    pending = 0;
    if (stopped || !rig || !visible || paused || document.hidden) return;
    const isKey = prevId === "keychain";
    const animate = isKey && playing && !drag.size;
    // Match the 24 Hz source on the software path. Keep gestures responsive.
    if (
      animate &&
      lastFrame &&
      !transition &&
      !homing &&
      !spinning &&
      zoom === goal &&
      now - lastFrame < (hardware ? 1000 / 60 : 1000 / 24) - 1
    ) {
      schedule();
      return;
    }
    if (animate && lastFrame) seconds = (seconds + clamp((now - lastFrame) / 1000, 0, 0.15)) % duration;
    lastFrame = animate ? now : 0;
    const w = mount.clientWidth,
      h = mount.clientHeight;
    if (!w || !h) return;
    const dt = clamp((now - last) / 1000, 0.001, 0.068);
    last = now;
    const k = (rate) => 1 - Math.exp(-rate * dt);
    zoom += (goal - zoom) * k(12);
    if (Math.abs(zoom - goal) < 0.002) zoom = goal;
    if (!drag.size) {
      if (Math.abs(velocity[0]) + Math.abs(velocity[1]) > 0.037) {
        rotate(velocity[0] * dt, velocity[1] * dt);
        velocity = velocity.map((a) => a * Math.exp(-dt * 7.8));
      } else velocity = [0, 0];
      if (spinning > 0) {
        const step = Math.min(spinning, dt * 5.1, spinning * k(5.1));
        rotate(step, 0);
        spinning -= step;
        if (spinning < 0.005) {
          rotate(spinning, 0);
          spinning = 0;
        }
      }
      if (homing) {
        swivel.quaternion.slerp(identity, k(10));
        if (swivel.quaternion.angleTo(identity) < 0.006) {
          swivel.quaternion.identity();
          homing = false;
        }
      }
    }
    const [a, b] = rig.userData.fit;
    const compact = w < 520;
    const shot = isKey ? framePair(rig, seconds, w, h) : null;
    const sweep = shot?.sweep ?? 0;
    const pixels = shot?.pixels ?? Math.min((w * (compact ? 0.94 : 0.89)) / a, (h * 0.79) / b);
    const scale = pixels * zoom;
    const idle =
      !isKey && hardware && !reduced.matches && !drag.size && !spinning
        ? clamp((now - lastInput - 3200) / 1100, 0, 1)
        : 0;
    let ease = 0;
    if (transition) {
      if (drag.size) transition = 0;
      const f = clamp((now - transition) / 560, 0, 1);
      ease = Math.pow(1 - f, 3);
      if (f === 1) transition = 0;
    }
    if (entering) ease *= 0.24;
    arm.rotation.set(
      idle * Math.sin(now * 0.0008) * 0.032,
      idle * Math.sin(now * 0.00052) * 0.104 + dir * ease * 1.22,
      0,
    );
    arm.position.set(
      (dir * ease * w * 0.39) / scale,
      (0.008 * h) / scale + idle * Math.sin(now * 0.0014) * b * 0.009,
      0,
    );
    arm.scale.setScalar(1 - 0.6 * ease);
    const moving = !!(
      transition ||
      homing ||
      spinning ||
      velocity[0] ||
      velocity[1] ||
      zoom !== goal ||
      drag.size
    );
    ground.style.opacity = String((1 - ease) * clamp(1 - (zoom - 1) * 3, 0, 1));
    if (!shot) {
      ground.style.width = Math.min(w * 0.97, pixels * a * 0.85 * zoom) + "px";
      ground.style.top = 0.492 * h + pixels * b * 0.548 + "px";
      ground.style.transform =
        "translate(-50%,-50%) scale(" + (0.97 - 0.06 * idle * Math.sin(now * 0.0014)) + ")";
    } else if (ground.style.width) {
      ground.style.width = ground.style.top = ground.style.transform = "";
    }
    const view = { w, h, scale, sweep, animate, isKey };
    try {
      device.render(scene, view, paint, dim, !moving);
      if (shot) {
        floor(rig, view, sweep, dim);
        mount.closest(".viewer")?.style.setProperty("--sweep", sweep.toFixed(3));
      }
    } catch (err) {
      if (hardware) {
        fallback();
        return;
      }
      throw err;
    }
    mount.setAttribute("data-ready", "true");
    if (!drag.size && (moving || animate || (!isKey && !reduced.matches && hardware))) schedule();
  }
  const listeners = {
    pointerdown: down,
    pointermove: move,
    pointerup: release,
    pointercancel: release,
    lostpointercapture: release,
    wheel: scroll,
    dblclick: reset,
    keydown: key,
  };
  Object.entries(listeners).forEach(([name, fn]) => mount.addEventListener(name, fn, { passive: false }));
  const size = new ResizeObserver(schedule);
  size.observe(mount);
  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    lastFrame = 0;
    schedule();
  });
  watch.observe(mount);
  function visibility() {
    lastFrame = 0;
    schedule();
  }
  function reduceMotion() {
    if (reduced.matches) setPlayback(false);
    schedule();
  }
  document.addEventListener("visibilitychange", visibility);
  reduced.addEventListener("change", reduceMotion);
  return {
    update,
    reset,
    zoomBy,
    spin,
    togglePlayback,
    pause(value) {
      if (paused !== value) lastFrame = 0;
      paused = value;
      if (!paused) schedule();
    },
    dispose() {
      stopped = true;
      cancelAnimationFrame(pending);
      Object.entries(listeners).forEach(([name, fn]) => mount.removeEventListener(name, fn));
      document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", reduceMotion);
      size.disconnect();
      watch.disconnect();
      device.dispose();
      disposeRig();
      mount.replaceChildren();
      ground.replaceChildren();
    },
  };
}
