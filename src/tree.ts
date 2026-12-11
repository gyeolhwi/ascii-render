export type Cell = { ch: string; color: string };

const W = 49;
const H = 26;
const CX = 24;
const GREENS = ["#2e8b57", "#3cb371", "#228b22"];
const LIGHTS = ["#ff4d4d", "#ffd93d", "#4dabff", "#ff7ad9", "#ff9f43", "#5ef2f2"];
// [x, 폭(홀수), 높이, 채움 문자, 상자 색, 리본 색]. 바닥은 모두 마지막 줄에 맞춘다
const PRESENTS: [number, number, number, string, string, string][] = [
  [0, 5, 2, "@", "#b388ff", "#ffd93d"],
  [6, 7, 4, "#", "#ff4d4d", "#ffd93d"],
  [15, 5, 3, "%", "#4dabff", "#ffffff"],
  [29, 5, 2, ":", "#ff7ad9", "#5ef2f2"],
  [35, 7, 5, "x", "#ff9f43", "#ff4d4d"],
  [43, 5, 3, "$", "#5ef2f2", "#ff7ad9"],
];

// 전구 위치와 잎 무늬가 프레임마다 바뀌지 않도록 좌표로만 정한다
const hash = (x: number, y: number) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

// 한 프레임을 만든다. random 은 전구와 별의 켜짐 상태를, tick 은 눈의 위치를 정한다.
export function treeFrame(tick = 0, random: () => number = Math.random): Cell[][] {
  const grid: Cell[][] = Array.from({ length: H }, () =>
    Array.from({ length: W }, () => ({ ch: " ", color: "" })),
  );
  const put = (x: number, y: number, ch: string, color: string) => {
    grid[y][x] = { ch, color };
  };
  const text = (x: number, y: number, s: string, color: string) =>
    [...s].forEach((ch, i) => put(x + i, y, ch, color));

  const star = random() < 0.5 ? "#ffd700" : "#fff8c4";
  text(CX, 0, "|", star);
  text(CX - 2, 1, "--*--", star);

  let y = 2;
  for (const [from, to] of [[1, 5], [3, 9], [5, 13]]) {
    for (let hw = from; hw <= to; hw++, y++) {
      for (let x = CX - hw; x <= CX + hw; x++) {
        const h = hash(x, y);
        if (x === CX - hw) put(x, y, "/", GREENS[0]);
        else if (x === CX + hw) put(x, y, "\\", GREENS[0]);
        else if (h % 5 === 0) {
          const r = random();
          if (r < 0.3) put(x, y, ".", "#556b55");
          else if (r > 0.9) put(x, y, "*", "#ffffff");
          else put(x, y, "o", LIGHTS[(h >>> 4) % LIGHTS.length]);
        } else put(x, y, "^'^\"^`"[h % 6], GREENS[h % 3]);
      }
    }
  }
  for (; y < H; y++) text(CX - 2, y, "|||||", "#8b5a2b");

  for (const [x, w, h, fill, box, ribbon] of PRESENTS) {
    const top = H - h;
    const midX = (w - 1) / 2;
    const midY = h >= 3 ? Math.floor(h / 2) : -1;
    text(x + midX - 1, top - 1, ">o<", ribbon);
    for (let yy = 0; yy < h; yy++) {
      for (let xx = 0; xx < w; xx++) {
        const onX = xx === midX;
        const onY = yy === midY;
        put(x + xx, top + yy, onX && onY ? "+" : onX ? "|" : onY ? "-" : fill, onX || onY ? ribbon : box);
      }
    }
  }
  // 눈: 빈칸에만 그려서 나무와 선물 뒤로 내리는 것처럼 보인다
  for (let x = 0; x < W; x++) {
    for (let k = 0; k < 2; k++) {
      const h = hash(x, 100 + k);
      const period = H + (h % 12);
      // 눈송이마다 한 칸 내려오는 데 1~2틱이 걸린다
      const y = ((h >>> 8) + Math.floor(tick / (1 + (h % 2)))) % period;
      if (y < H && grid[y][x].ch === " ") put(x, y, h % 3 ? "." : "*", h % 3 ? "#9fb0c4" : "#e8f0fa");
    }
  }
  return grid;
}
