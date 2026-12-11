import assert from "node:assert/strict";
import { test } from "node:test";
import { breadImage } from "../src/components/pan-de-jamon/bread-images.ts";
import { splitBreadName, splitPrice, splitSize } from "../src/components/pan-de-jamon/bread-copy.ts";
import { box, CRATES, FLOATERS, HOUSES, WORLD } from "../src/components/pan-de-jamon/villa/layout.ts";

test("cada producto recibe la imagen de su pan", () => {
  assert.equal(breadImage("Pan De Jamon Hojaldre"), "hojaldre");
  assert.equal(breadImage("Pan de Jamón Especial Grande"), "especial-grande");
  assert.equal(breadImage("Pan de Jamón Especial Pequeño"), "especial-pequeno");
  assert.equal(breadImage("Pan de Jamón Tradicional A"), "tradicional-a");
  assert.equal(breadImage("Pan de Jamón Tradicional B"), "tradicional-b");
  assert.equal(breadImage("Pan de Jamón Tradicional Pequeño"), "tradicional-pequeno");
  assert.equal(breadImage("Combo Pan de Jamon y Panettone"), "combo");
  assert.equal(breadImage("Pan de jamón"), "tradicional-a");
});

test("la tarjeta destaca lo que distingue a cada pan", () => {
  assert.deepEqual(splitBreadName("Pan de Jamón Especial Grande"), { kicker: "Pan de jamón", title: "Especial grande" });
  assert.deepEqual(splitBreadName("Pan De Jamon Hojaldre"), { kicker: "Pan de jamón", title: "Hojaldre" });
  assert.deepEqual(splitBreadName("Pan de Jamón Tradicional A"), { kicker: "Pan de jamón", title: "Tradicional A" });
  assert.deepEqual(splitBreadName("Pan de Jamón Especial Pequeño"), { kicker: "Pan de jamón", title: "Especial pequeño" });
  assert.deepEqual(splitBreadName("Combo Pan de Jamon y Panettone"), { kicker: null, title: "Combo Pan de Jamon y Panettone" });
  assert.deepEqual(splitSize("Ideal para la cena navideña. 38 cm · 800 g"), { text: "Ideal para la cena navideña.", size: "38 cm · 800 g" });
  assert.deepEqual(splitSize("Sin medidas"), { text: "Sin medidas", size: null });
  assert.deepEqual(splitPrice("$23,28"), { symbol: "$", whole: "23", cents: ",28" });
});

test("las casas y los cajones quedan dentro del lienzo y sobre la repisa", () => {
  for (const piece of [...HOUSES, ...CRATES.map((c) => ({ ...c, w: 124 }))]) {
    assert.ok(piece.x - piece.w / 2 >= 0 && piece.x + piece.w / 2 <= WORLD.width, `fuera de los lados: ${piece.x}`);
    assert.ok(piece.y >= WORLD.shelf, `flotando sobre la repisa: ${piece.y}`);
  }
  assert.ok(FLOATERS.every((f) => f.y < WORLD.shelf), "los adornos que flotan van en el cielo");
});

test("box convierte coordenadas del lienzo a porcentajes", () => {
  assert.deepEqual(box(700, 560, 140), { left: "45%", bottom: "0%", width: "10%" });
});
