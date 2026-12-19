import assert from "node:assert/strict";
import { test } from "node:test";
import { breadDescription, breadFrontUrl, breadImage, breadImageUrl, breadTexture } from "../src/components/pan-de-jamon/bread-images.ts";
import { splitBreadName, splitPrice, splitSize } from "../src/components/pan-de-jamon/bread-copy.ts";
import { existsSync } from "node:fs";
import { BACKDROP, box, counterSlots, DISPLAY, FLOATERS, HOUSES, MAX_BREADS, MIDDLE, STANDS, snowLayers, WORLD } from "../src/components/pan-de-jamon/villa/layout.ts";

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

for (const [name, texture] of [
  ["Pan De Jamon Hojaldre", "madera"],
  ["Pan de Jamón Especial Grande", "terciopelo"],
  ["Pan de Jamón Especial Pequeño", "terciopelo"],
  ["Pan de Jamón Tradicional A", "mantel"],
  ["Pan de Jamón Tradicional B", "mantel"],
  ["Pan de Jamón Tradicional Pequeño", "lino"],
  ["Combo Pan de Jamon y Panettone", "kraft"],
  ["Pan de jamón", "mantel"],
]) {
  test(`${name} recibe la textura ${texture}`, () => {
    assert.equal(breadTexture(name), texture);
  });
}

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

test("los panes nuevos tienen su imagen, su título y su descripción", () => {
  for (const [name, image, title] of [
    ["Pan De Jamon Croissant Especial", "croissant-especial", "Croissant especial"],
    ["Pan de Jamon Trad. Croissant", "croissant-tradicional", "Tradicional croissant"],
    ["Pan de Jamon C/Pistacho", "pistacho", "Con pistacho"],
    ["Pan de Jamon Extra Especial", "extra-especial", "Extra especial"],
    ["Pan de Jamon de Pavo", "pavo", "De pavo"],
  ]) {
    assert.equal(breadImage(name), image);
    assert.equal(splitBreadName(name).title, title);
    for (const url of [breadImageUrl(name), breadFrontUrl(name)]) {
      assert.ok(existsSync(new URL(`../public${url}`, import.meta.url)), url);
    }
    assert.ok(breadDescription(name, "").length > 80, name);
    assert.equal(breadDescription(name, "La del panel"), "La del panel");
  }
  assert.equal(breadDescription("Pan de Jamón Tradicional A", ""), "");
});

test("las casas quedan dentro del lienzo y paradas en la base", () => {
  for (const piece of HOUSES) {
    assert.ok(piece.x - piece.w / 2 >= 0 && piece.x + piece.w / 2 <= WORLD.width, `fuera de los lados: ${piece.x}`);
    assert.ok(piece.y >= WORLD.shelf, `flotando sobre la base: ${piece.y}`);
  }
});

test("los panes del mostrador no tapan las casas", () => {
  // El pan más alto (el combo) mide ~1/3 de su ancho: aun así su borde de
  // arriba queda por debajo de la línea donde se paran las casas.
  const houseFloor = Math.min(...HOUSES.map((house) => house.y));
  for (const c of Object.values(STANDS)) {
    assert.ok(DISPLAY.breadBase - c.bread / 3.08 >= houseFloor, `el pan tapa las casas: ${c.bread}`);
  }
  assert.ok(DISPLAY.breadBase < DISPLAY.sign && DISPLAY.sign < WORLD.height, "el letrero va en el frente");
});

test("en el teléfono los panes entran completos en la parte visible de la villa", () => {
  // Con la villa de 880px corrida -65% en una pantalla de 360px.
  const world = 880;
  const left = ((0.65 * world - 360 / 2) / world) * WORLD.width;
  const right = ((0.65 * world + 360 / 2) / world) * WORLD.width;
  const m = STANDS.mobile;
  for (const x of counterSlots(m, MAX_BREADS)) {
    const half = Math.max(m.bread, m.signWidth) / 2;
    assert.ok(x - half >= left && x + half <= right, `pan cortado en ${x}`);
  }
});

test("los panes se reparten a lo largo del mostrador", () => {
  for (const c of Object.values(STANDS)) {
    assert.deepEqual(counterSlots(c, 0), []);
    assert.deepEqual(counterSlots(c, 1), [(c.left + c.right) / 2]);
    assert.equal(counterSlots(c, 9).length, MAX_BREADS);
    const slots = counterSlots(c, MAX_BREADS);
    for (let i = 1; i < slots.length; i++) assert.ok(slots[i] - slots[i - 1] >= c.bread, "panes encimados");
    assert.ok(slots[0] > c.left && slots.at(-1) < c.right);
  }
});

test("cada pan tiene su versión de frente para el mostrador", () => {
  for (const name of ["Combo Pan de Jamon y Panettone", "Pan de Jamón Especial Grande", "Pan de Jamón Especial Pequeño", "Pan De Jamon Hojaldre", "Pan de Jamón Tradicional A", "Pan de Jamón Tradicional B", "Pan de Jamón Tradicional Pequeño"]) {
    const url = breadFrontUrl(name);
    assert.ok(existsSync(new URL(`../public${url}`, import.meta.url)), url);
  }
});

test("cada adorno cuelga en el cielo y se balancea a su propio ritmo", () => {
  for (const piece of FLOATERS) {
    assert.ok(piece.float && piece.y < WORLD.shelf, piece.src);
    assert.ok(piece.swingDuration >= 4 && piece.swingDuration <= 7, piece.src);
    const mobileX = piece.mobileX ?? piece.x;
    assert.ok(mobileX - piece.w / 2 >= 0 && mobileX + piece.w / 2 <= WORLD.width, piece.src);
  }
  assert.equal(new Set(FLOATERS.map((piece) => piece.swingDuration)).size, FLOATERS.length);
  assert.equal(new Set(FLOATERS.map((piece) => piece.delay)).size, FLOATERS.length);
  assert.equal(FLOATERS.filter((piece) => piece.knot).length, 2);
});

test("box convierte coordenadas del lienzo a porcentajes", () => {
  assert.deepEqual(box(700, WORLD.height, 140), { left: "45%", bottom: "0%", width: "10%" });
});

test("cada pieza nevada tiene sus tres capas de nieve en disco", () => {
  const snowy = [...BACKDROP, ...HOUSES, ...MIDDLE].filter((piece) => piece.snowy);
  assert.ok(snowy.length >= HOUSES.length);
  for (const piece of snowy) {
    const layers = snowLayers(piece.src);
    assert.equal(layers.length, 3);
    for (const layer of layers) {
      assert.ok(existsSync(new URL(`../public${layer}`, import.meta.url)), layer);
    }
  }
  assert.deepEqual(snowLayers("/pan-de-jamon/villa/casa-kiosko.webp"), [
    "/pan-de-jamon/villa/nieve/casa-kiosko-1.webp",
    "/pan-de-jamon/villa/nieve/casa-kiosko-2.webp",
    "/pan-de-jamon/villa/nieve/casa-kiosko-3.webp",
  ]);
});

test("los árboles se sacuden cada uno a su propio ritmo", () => {
  const trees = [...BACKDROP, ...MIDDLE].filter((piece) => piece.sway !== undefined);
  assert.equal(trees.length, 8);
  for (const tree of trees) {
    assert.ok(tree.sway >= 4 && tree.sway <= 6, tree.src);
  }
});
