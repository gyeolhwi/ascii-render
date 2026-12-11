import { test } from "node:test";
import assert from "node:assert/strict";
import { render } from "../src/render.ts";

const black = [0, 0, 0, 255];
const white = [255, 255, 255, 255];
const gray = [140, 140, 140, 255];

test("밝기에 따라 문자가 정해지고 줄마다 개행된다", () => {
  assert.equal(render([...black, ...white, ...gray, ...white], 2, 2), " @\n+@");
});

test("투명한 픽셀은 공백이 된다", () => {
  assert.equal(render([255, 255, 255, 0], 1, 1), " ");
});

test("배열 길이가 크기와 다르면 오류를 낸다", () => {
  assert.throws(() => render(black, 2, 2));
});
