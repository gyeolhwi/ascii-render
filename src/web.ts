import { render } from "./render.ts";
import { treeFrame } from "./tree.ts";

// 작품 목록: 주소의 ?id= 값으로 고른다. 작품을 추가하려면 여기에 한 줄을 더한다.
const WORKS: Record<string, { message?: string }> = {
  "snow-tree": {},
  "mj-7k2x9q": { message: "미정이 메리크리스마스" },
};

const ENVELOPE_CLOSED = String.raw`



 _____________________
|\                   /|
| \                 / |
|  \      <3       /  |
|   \_____________/   |
|                     |
|_____________________|`;

const ENVELOPE_OPEN = String.raw`
     _____________
    /             \
   /               \
 _/_________________\_
|                     |
|                     |
|       [ <3 ]        |
|                     |
|                     |
|_____________________|`;

// 작품 하나만 보여 준다: 봉투가 저절로 열리고, 트리가 나오고, 문구가 있으면 알림 창이 뜬다
function showWork(message?: string) {
  document.querySelector<HTMLElement>("#home")!.hidden = true;
  const work = document.querySelector<HTMLElement>("#work")!;
  work.hidden = false;
  const tree = work.querySelector<HTMLPreElement>(".tree")!;
  const envelope = work.querySelector<HTMLElement>("#envelope")!;
  const notice = work.querySelector<HTMLElement>(".notice")!;
  const [cmd, str, rest, msg] = ["cmd", "str", "rest", "msg"].map((c) => notice.querySelector<HTMLElement>(`.${c}`)!);

  let tick = 0;
  const drawTree = () => {
    const nodes: Node[] = [];
    for (const row of treeFrame(tick++)) {
      // 같은 색이 이어지는 칸은 span 하나로 묶는다
      for (let x = 0; x < row.length; ) {
        let end = x;
        while (end < row.length && row[end].color === row[x].color) end++;
        const span = document.createElement("span");
        span.style.color = row[x].color;
        span.textContent = row.slice(x, end).map((c) => c.ch).join("");
        nodes.push(span);
        x = end;
      }
      nodes.push(document.createTextNode("\n"));
    }
    tree.replaceChildren(...nodes);
  };
  drawTree();

  if (message) {
    str.textContent = `"${message}"`;
    msg.textContent = message;
  } else notice.remove();

  // 움직임 줄이기 설정을 켠 사용자에게는 봉투·깜빡임·타이핑 없이 완성된 화면을 보여 준다
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    envelope.remove();
    return;
  }
  setInterval(drawTree, 400);

  const art = envelope.querySelector("pre")!;
  art.textContent = ENVELOPE_CLOSED;
  setTimeout(() => (art.textContent = ENVELOPE_OPEN), 1000);
  setTimeout(() => envelope.classList.add("opened"), 1800);
  envelope.addEventListener("transitionend", () => envelope.remove());
  if (!message) return;

  // 알림 창이 뜰 때마다 echo 명령을 한 글자씩 치고, 다 치면 출력이 찍힌다
  const cmdLength = cmd.textContent!.length;
  const full = cmd.textContent! + str.textContent!;
  let typing = 0;
  const type = (e: AnimationEvent) => {
    // 커서 깜빡임 애니메이션 이벤트도 올라오므로 창 자신의 것만 받는다
    if (e.target !== notice) return;
    clearInterval(typing);
    let n = -12; // 창이 다 뜰 때까지 약 1초 기다린다
    const step = () => {
      const shown = Math.max(0, Math.min(n, full.length));
      cmd.textContent = full.slice(0, Math.min(shown, cmdLength));
      str.textContent = full.slice(cmdLength, shown);
      rest.textContent = full.slice(shown);
      const done = n >= full.length + 4;
      notice.classList.toggle("done", done);
      if (done) clearInterval(typing);
      n++;
    };
    step();
    typing = setInterval(step, 90);
  };
  // 알림 창 애니메이션은 봉투가 열린 뒤(3초 지연)에 시작한다
  notice.addEventListener("animationstart", type);
  notice.addEventListener("animationiteration", type);
}

const id = new URLSearchParams(location.search).get("id") ?? "";
if (Object.hasOwn(WORKS, id)) showWork(WORKS[id].message);

const file = document.querySelector<HTMLInputElement>("#file")!;
const cols = document.querySelector<HTMLInputElement>("#cols")!;
const save = document.querySelector<HTMLButtonElement>("#save")!;
const out = document.querySelector<HTMLPreElement>("#out")!;
const gallery = document.querySelector<HTMLDivElement>("#gallery")!;

let bitmap: ImageBitmap | undefined;
let name = "ascii";

function draw() {
  if (!bitmap) return;
  const w = Math.min(400, Math.max(10, Math.round(cols.valueAsNumber) || 100));
  // 글자는 세로가 가로의 약 2배라 세로 샘플을 절반으로 줄인다
  const h = Math.max(1, Math.round(((w * bitmap.height) / bitmap.width) * 0.5));
  const ctx = new OffscreenCanvas(w, h).getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  out.textContent = render(ctx.getImageData(0, 0, w, h).data, w, h);
  save.disabled = false;
}

async function load(f: File) {
  try {
    bitmap = await createImageBitmap(f);
  } catch {
    bitmap = undefined;
    save.disabled = true;
    out.textContent = "이미지를 읽을 수 없습니다.";
    return;
  }
  name = f.name.replace(/\.[^.]+$/, "");
  draw();
}

file.onchange = () => {
  if (file.files?.[0]) load(file.files[0]);
};
cols.oninput = draw;
addEventListener("dragover", (e) => e.preventDefault());
addEventListener("drop", (e) => {
  e.preventDefault();
  const f = e.dataTransfer?.files[0];
  if (f) load(f);
});

save.onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([out.textContent ?? ""], { type: "text/plain" }));
  a.download = `${name}.txt`;
  a.click();
  URL.revokeObjectURL(a.href);
};

// gallery/ 폴더의 .txt를 빌드 때 모두 포함한다. 파일을 넣기만 하면 목록에 나온다.
const works = import.meta.glob<string>("../gallery/*.txt", { query: "?raw", import: "default", eager: true });
for (const [path, text] of Object.entries(works)) {
  const figure = document.createElement("figure");
  const caption = document.createElement("figcaption");
  caption.textContent = path.split("/").pop()!.replace(/\.txt$/, "");
  const pre = document.createElement("pre");
  pre.textContent = text;
  figure.append(caption, pre);
  gallery.append(figure);
}
