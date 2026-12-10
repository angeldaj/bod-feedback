import assert from "node:assert/strict";
import { test } from "node:test";
import {
  breadDrop,
  EXIT,
  LOOP,
  loopTime,
  popScale,
  ribbonProgress,
  LIGHTS,
  STATIC_TIME,
} from "../src/components/pan-de-jamon/scene/timeline.ts";
import { breadVariant, heroBreads } from "../src/components/pan-de-jamon/scene/bread-variants.ts";

test("al empezar el loop el árbol está solo", () => {
  assert.equal(ribbonProgress(0), 0);
  assert.equal(popScale(0, LIGHTS, 0), 0);
  assert.equal(breadDrop(0, 0).scale, 0);
});

test("en el cuadro fijo todo está puesto y los panes apoyados", () => {
  assert.equal(ribbonProgress(STATIC_TIME), 1);
  assert.ok(Math.abs(popScale(STATIC_TIME, LIGHTS, 20) - 1) < 1e-6);
  for (let i = 0; i < 5; i++) {
    const { lift, scale } = breadDrop(STATIC_TIME, i);
    assert.ok(lift < 1e-6, `pan ${i} todavía en el aire: ${lift}`);
    assert.equal(scale, 1);
  }
});

test("al cerrar el loop todo se recogió y vuelve a empezar sin salto", () => {
  const end = EXIT.end + 0.01;
  assert.equal(ribbonProgress(end), 0);
  assert.equal(popScale(end, LIGHTS, 0), 0);
  assert.equal(breadDrop(end, 0).scale, 0);
  assert.equal(loopTime(LOOP + 1.5), 1.5);
  assert.equal(ribbonProgress(loopTime(LOOP)), ribbonProgress(0));
});

test("cada producto recibe su pan", () => {
  assert.equal(breadVariant("Combo Pan de Jamon y Panettone"), "combo");
  assert.equal(breadVariant("Panettone clásico"), "panettone");
  assert.equal(breadVariant("Pan de jamón pequeño"), "pequeno");
  assert.equal(breadVariant("Pan de jamón especial"), "especial");
  assert.equal(breadVariant("Pan de jamón"), "tradicional");
});

test("la base del árbol nunca queda vacía", () => {
  assert.deepEqual(heroBreads(["Combo Pan de Jamon y Panettone"]), ["tradicional", "panettone", "pequeno", "tradicional"]);
  assert.equal(heroBreads([]).length, 4);
  assert.ok(heroBreads(["a", "b pequeño", "c especial", "panettone", "e"]).length <= 5);
});
