import { test } from "node:test";
import assert from "node:assert/strict";
import { Box3, Vector3 } from "three";
import { model, palette } from "../app/studio/models.js";
import { catalogue, price, defaults, startingPrice, dial } from "../app/catalogue.ts";
import { framePair, duration, splitRadius, jointHeight } from "../app/studio/motion.js";
import { clientKey, limitMessage, limits } from "../app/api/enquiry/limits.ts";

test("Every catalogued configuration has renderable, centred 3D geometry", () => {
  for (const item of catalogue) {
    for (const finish of item.finishes) {
      for (const nfc of item.fixedNfc ? [true] : [false, true]) {
        const scene = model(item.id, { ...defaults(item), finish, nfc });
        const bounds = new Box3().setFromObject(scene, true);
        assert.ok(bounds.getCenter(new Vector3()).length() < 0.001);
        assert.ok(bounds.getSize(new Vector3()).z > 0.05);
        scene.traverse((mesh) => {
          if (!mesh.isMesh) return;
          const { position, normal } = mesh.geometry.attributes;
          assert.equal(position.count, normal.count);
          assert.ok(position.array.every(Number.isFinite));
          assert.ok(normal.array.every(Number.isFinite));
          assert.ok(mesh.geometry.index.count > 0);
          const colour = mesh.userData.pigment;
          assert.match(palette("#33363c")[colour] ?? colour, /^#[0-9a-f]{6}$/i);
        });
      }
    }
  }
});
test("Front-only and fully sculpted keychains use different amounts of material", () => {
  const thickness = (finish) =>
    model("keychain", {
      finish,
      nfc: false,
    }).children[0].children[0].children[0].geometry.attributes.position.array.filter(
      (_, i) => i % 3 === 2,
    );
  assert.ok(Math.max(...thickness("Full 3D")) > Math.max(...thickness("Raised")));
});
test("No estimated totals appear before rates are approved. Configurable tiers are inclusive.", () => {
  const item = catalogue[0],
    opts = defaults(item);
  for (const entry of catalogue) assert.equal(price(entry, defaults(entry), 2), null);
  const sample = {
    ...item,
    rates: [
      { from: 1, unit: 2 },
      { from: 10, unit: 1, extraColour: 1, nfc: 0.5, finish: { Raised: 0.5 }, setup: 2 },
    ],
  };
  assert.equal(price(sample, { ...opts, qty: 9 }, 2), "$18.00");
  assert.equal(price(sample, { ...opts, qty: 10 }, 2), "$32.00");
});

test("Starting prices are labelled per product and phone links dial Australia", () => {
  const shown = Object.fromEntries(catalogue.map((c) => [c.id, startingPrice(c)]));
  assert.equal(shown.keychain, "From AUD $4.50");
  assert.equal(shown.stand, "From AUD $14");
  assert.equal(shown.cards, null);
  for (const item of catalogue) assert.ok(item.minimum.length > 0);
  assert.equal(dial("0412 345 678"), "tel:+61412345678");
  assert.equal(dial("+61 412 345 678"), "tel:+61412345678");
});

test("The loop closes continuously and the two tags reach profile at different times", () => {
  const rig = model("keychain", defaults(catalogue[0]));
  function pose(seconds) {
    const { pixels, sweep } = framePair(rig, seconds, 710, 675);
    rig.updateMatrixWorld(true);
    const data = [pixels, sweep];
    rig.traverse((node) => {
      if (node.isGroup) data.push(...node.matrixWorld.elements);
    });
    return data;
  }
  const start = pose(0);
  assert.deepEqual(pose(duration), start);
  const before = pose(duration - 0.0001),
    after = pose(0.0001);
  for (let i = 0; i < start.length; i++) {
    assert.ok(Math.abs(before[i] - after[i]) < 0.001);
    assert.ok(Math.abs(before[i] + after[i] - 2 * start[i]) < 0.00001);
  }
  const [lead, follow] = rig.children[0].children;
  pose(1.67);
  assert.ok(Math.abs(lead.rotation.y) > 1.54);
  assert.ok(Math.abs(follow.rotation.y) < 1.2);
  pose(2.06);
  assert.ok(Math.abs(follow.rotation.y) > 1.54);
  assert.ok(Math.abs(lead.rotation.y) < 1.2);
});

test("Both split rings stay attached and inside the preview throughout the shot", () => {
  for (const finish of catalogue[0].finishes) {
    const rig = model("keychain", { ...defaults(catalogue[0]), finish });
    for (let i = 0; i <= 122; i++) {
      const t = (duration * i) / 122;
      // The composition in model units stays the same across viewports.
      framePair(rig, t, 710, 675);
      rig.updateMatrixWorld(true);
      const bounds = new Box3().setFromObject(rig, true);
      for (const [width, height] of [
        [335, 325],
        [390, 366],
        [664, 533],
        [710, 675],
        [1350, 815],
        [360, 742],
      ]) {
        const { pixels } = framePair(rig, t, width, height);
        const top = 0.492 * height - pixels * bounds.max.y;
        const base = 0.492 * height - pixels * bounds.min.y;
        assert.ok(top > 0.032 * height && base < 0.945 * height);
        assert.ok(Math.max(-bounds.min.x, bounds.max.x) * pixels < width * 0.47);
      }
      for (const tag of rig.children[0].children) {
        const ring = tag.getObjectByName("split-ring");
        const hinge = new Vector3(0, -splitRadius, 0).applyQuaternion(ring.quaternion).add(ring.position);
        assert.ok(hinge.distanceTo(new Vector3(0, jointHeight, 0)) < 0.000001);
        assert.ok(Math.abs(tag.rotation.y) < Math.PI / 2);
      }
    }
  }
});

test("Quote requests accept matching smart options and reject impossible ones", async () => {
  const { formSchema } = await import("../app/api/enquiry/schema.ts");
  const base = {
    name: "Sam",
    email: "sam@example.com",
    phone: "0412 345 678",
    business: "",
    message: "",
    type: "quote",
    company_url: "",
  };
  const specs = {
    product: "keychain",
    base: "#33363c",
    finish: "Raised",
    qty: 50,
    dimensions: "45–65 mm",
    colours: "2",
    design: "Logo only",
    nfc: true,
    connection: "NFC + QR backup",
    linkType: "Updatable link",
    destination: "Google reviews",
    url: "https://example.com",
    fulfilment: "Adelaide local pickup",
  };
  const ok = (s, extra = {}) => formSchema.safeParse({ ...base, ...extra, specs: { ...specs, ...s } }).success;
  assert.ok(ok({}));
  // A QR-only piece has no chip, so the NFC switch must be off.
  assert.ok(!ok({ connection: "QR code only" }));
  assert.ok(ok({ nfc: false, connection: "QR code only" }));
  // Without smart tech there is no link to configure.
  assert.ok(!ok({ nfc: false, connection: "No smart tech" }));
  assert.ok(ok({ nfc: false, connection: "No smart tech", linkType: "", destination: "", url: "" }));
  // NFC cards always carry a chip.
  assert.ok(!ok({ product: "cards", finish: "Flat", nfc: false, connection: "QR code only" }));
  assert.ok(!ok({ fulfilment: "Drone" }));
  assert.ok(!ok({}, { phone: "call me" }));
  assert.ok(ok({}, { phone: "" }));
  // Older clients that send no phone still validate.
  const withoutPhone = { ...base };
  delete withoutPhone.phone;
  assert.ok(formSchema.safeParse({ ...withoutPhone, specs }).success);
});

test("Bundle enquiries name a known pack and only travel as contact messages", async () => {
  const { formSchema } = await import("../app/api/enquiry/schema.ts");
  const { bundles } = await import("../app/catalogue.ts");
  const ids = new Set(catalogue.map((c) => c.id));
  for (const b of bundles) for (const p of b.products) assert.ok(ids.has(p), b.id + " lists " + p);
  const contact = {
    name: "Sam",
    email: "sam@example.com",
    business: "",
    message: "",
    type: "contact",
    company_url: "",
  };
  const ok = (extra) => formSchema.safeParse({ ...contact, ...extra }).success;
  // The bundle stands in for the message.
  assert.ok(ok({ bundle: "venue" }));
  assert.ok(!ok({}));
  assert.ok(ok({ message: "Hello" }));
  assert.ok(!ok({ bundle: "free-stuff" }));
  assert.ok(!ok({ type: "home", bundle: "venue" }));
});

test("Plaques have no sample photo and stay out of the Photo view", () => {
  const plaque = catalogue.find((c) => c.id === "plaque");
  assert.equal(plaque.sample, false);
  assert.ok(plaque.fixedNfc);
  assert.equal(startingPrice(plaque), null);
});

test("Enquiry limits stop floods without blocking a normal customer", async () => {
  assert.equal(limitMessage({ burst: 0, daily: 0, site: 0 }), null);
  assert.equal(limitMessage({ burst: limits.burst.max - 1, daily: 3, site: 10 }), null);
  assert.match(limitMessage({ burst: limits.burst.max, daily: 5, site: 10 }), /wait/);
  assert.match(limitMessage({ burst: 0, daily: limits.daily.max, site: 10 }), /wait/);
  assert.match(limitMessage({ burst: 0, daily: 0, site: limits.site.max }), /a lot of enquiries/);
  // The stored key is a salted hash: stable for one visitor, never the IP itself.
  const a = await clientKey("203.0.113.7", "salt"), b = await clientKey("203.0.113.7", "salt");
  assert.equal(a, b);
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.ok(!a.includes("203.0.113.7"));
  assert.notEqual(a, await clientKey("203.0.113.8", "salt"));
  assert.notEqual(a, await clientKey("203.0.113.7", "other"));
});
