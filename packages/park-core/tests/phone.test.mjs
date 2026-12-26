import test from "node:test";
import assert from "node:assert/strict";
import { formatFacilityPhone } from "../src/phone.ts";

test("formats complete numbers without adding digits to the dial address", () => {
  for (const [input, display, href] of [
    ["029939900", "02-993-9900", "tel:029939900"],
    ["(02) 2091 3253", "02-2091-3253", "tel:0220913253"],
    ["042-123-4567", "042-123-4567", "tel:0421234567"],
    ["01012345678", "010-1234-5678", "tel:01012345678"],
    ["15881234", "1588-1234", "tel:15881234"],
    ["+82 2-993-9900", "+82-2-993-9900", "tel:+8229939900"],
  ]) assert.deepEqual(formatFacilityPhone(input), { display, href });
});

test("blocks decimal artifacts, incomplete numbers, placeholders and mixed fields", () => {
  for (const value of [null, undefined, "", "미확인", "-", "00000000", "29939900.0", "29939900",
    "220913253", "993-9900", "02-000-0000", "02-993-9900 / 02-2091-3253", "tel:02-993-9900"]) {
    assert.equal(formatFacilityPhone(value), null, String(value));
  }
});
