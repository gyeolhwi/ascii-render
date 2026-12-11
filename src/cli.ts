import { treeFrame } from "./tree.ts";

// "#rrggbb" → ANSI 24비트 전경색
const ansi = (hex: string) =>
  `\x1b[1;38;2;${parseInt(hex.slice(1, 3), 16)};${parseInt(hex.slice(3, 5), 16)};${parseInt(hex.slice(5, 7), 16)}m`;

let tick = 0;
// 인자로 문구를 주면 잠시 뒤 트리 가운데에 알림 창으로 띄운다
const message = process.argv[2];

const frame = () =>
  treeFrame(tick++)
    .map((row) => row.map((c) => (c.color ? ansi(c.color) + c.ch : c.ch)).join("") + "\x1b[0m")
    .join("\n") + "\n";

if (!process.stdout.isTTY) {
  // 파일이나 파이프로 보낼 때는 색 코드 없이 한 장만 출력한다
  process.stdout.write(treeFrame().map((row) => row.map((c) => c.ch).join("").trimEnd()).join("\n") + "\n");
} else {
  process.stdout.write("\x1b[?25l\x1b[2J"); // 커서 숨김, 화면 지움
  // 한글·이모지는 터미널에서 두 칸을 차지한다
  const width = (s: string) => [...s].reduce((n, ch) => n + (ch.codePointAt(0)! > 0x2e7f ? 2 : 1), 0);
  const full = `echo "${message}"`;
  const w = width(full) + 7; // "  % " + 명령 + 커서 한 칸 + 오른쪽 여백 두 칸
  const pad = (s: string) => s + " ".repeat(w - width(s));
  const body = "\x1b[1;97;48;2;58;58;60m";
  const bar = `\x1b[48;2;80;80;82m \x1b[38;2;255;95;87m●\x1b[38;2;254;188;46m ●\x1b[38;2;40;200;64m ●${" ".repeat(w - 6)}`;
  const col = Math.max(1, Math.floor((49 - w) / 2) + 1);
  // 알림은 작은 터미널 창 모양이다. echo 명령이 한 글자씩 쳐지고, 다 치면 출력이 찍힌다.
  // t 는 창이 뜬 뒤 지난 0.1초 단위 시간이다.
  const notice = (t: number) => {
    if (!message || t < 0) return "";
    const typed = full.slice(0, t);
    const done = t >= full.length + 4;
    const rows = [
      bar,
      `${body}  % \x1b[38;2;90;247;142m${typed.slice(0, 5)}\x1b[38;2;243;249;157m${typed.slice(5)}\x1b[97m${done ? " " : "█"}${" ".repeat(w - 5 - width(typed))}`,
      body + pad(done ? `  ${message}` : ""),
      body + pad(done ? "  % █" : ""),
    ];
    // 트리 한가운데(26줄 중 12~15줄)에 덮어 그리고 커서를 트리 아래로 되돌린다
    return rows.map((row, i) => `\x1b[${12 + i};${col}H${row}\x1b[0m`).join("") + "\x1b[27;1H";
  };

  // 타이핑이 보이도록 0.1초마다 그리되, 트리는 전처럼 0.4초마다만 바꾼다
  let n = 0;
  let tree = "";
  const draw = () => {
    if (n % 4 === 0) tree = frame();
    process.stdout.write("\x1b[H" + tree + notice(n - 20) + "Ctrl+C 로 종료\n");
    n++;
  };
  draw();
  setInterval(draw, 100);
  process.on("SIGINT", () => {
    process.stdout.write("\x1b[?25h"); // 커서 복구
    process.exit();
  });
}
