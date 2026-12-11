import { test } from "node:test";
import assert from "node:assert/strict";
import { treeFrame } from "../src/tree.ts";

const lines = (random?: () => number, tick = 0) => treeFrame(tick, random).map((row) => row.map((c) => c.ch).join(""));

test("프레임은 26줄 x 49칸이고 별·선물이 들어 있다", () => {
  const rows = lines();
  assert.equal(rows.length, 26);
  assert.ok(rows.every((r) => r.length === 49));
  assert.ok(rows[1].includes("--*--"));
  for (const fill of ["@", "#", "%", ":", "x", "$"]) assert.ok(rows[25].includes(fill), fill);
});

test("전구만 깜빡이고 나머지 그림은 그대로다", () => {
  const on = lines(() => 0.5);
  const off = lines(() => 0);
  assert.notDeepEqual(on, off);
  on.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch !== off[y][x]) assert.deepEqual([ch, off[y][x]], ["o", "."]);
    }),
  );
});

test("눈은 내려오면서 빈칸에만 그려진다", () => {
  const a = lines(() => 0.5, 0);
  const b = lines(() => 0.5, 2);
  assert.notDeepEqual(a, b);
  a.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch !== b[y][x]) assert.ok([ch, b[y][x]].every((c) => " .*".includes(c)), `${x},${y}: ${ch}${b[y][x]}`);
    }),
  );
});
