import assert from "node:assert/strict";
import { test } from "node:test";
import {
  nationalDigits,
  formatNational,
  toE164,
  toPhoneE164,
  VE_MOBILE_OPERATORS,
} from "../src/lib/phone-ve.ts";

test("normaliza números pegados sin duplicar el prefijo fijo +58", () => {
  for (const value of [
    "4241234567",
    "0424 123 4567",
    "+58 424 123 4567",
    "584241234567",
    "00584241234567",
  ]) {
    assert.equal(nationalDigits(value), "4241234567");
    assert.equal(toE164(nationalDigits(value)), "+584241234567");
  }
  assert.equal(nationalDigits("+58 424"), "424");
  assert.equal(nationalDigits("+58"), "");
  assert.equal(formatNational("4241234567"), "424 123 4567");
});

test("perfil y pedidos conservan teléfonos fijos de contacto", () => {
  assert.equal(toPhoneE164(nationalDigits("0212 123 4567")), "+582121234567");
  assert.equal(toPhoneE164(nationalDigits("+58 424 123 4567")), "+584241234567");
  for (const value of ["", "424", "0424123456", "42412345678"]) assert.equal(toPhoneE164(value), null);
});

test("solo completa móviles venezolanos válidos, conservando edición parcial", () => {
  for (const operator of VE_MOBILE_OPERATORS)
    assert.equal(toE164(`${operator}1234567`), `+58${operator}1234567`);
  for (const value of ["", "424", "424123456", "42412345678", "2121234567"])
    assert.equal(toE164(value), null);
  assert.equal(formatNational("4241"), "424 1");
});
