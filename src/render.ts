const RAMP = " .:-=+*#%@";

// 픽셀 하나를 문자 하나로 바꾼다. 리사이즈와 글자 종횡비 보정은 호출하는 쪽에서 끝낸다.
export function render(rgba: ArrayLike<number>, width: number, height: number): string {
  if (rgba.length !== width * height * 4) {
    throw new Error(`RGBA 길이 ${rgba.length}가 ${width}x${height}와 맞지 않습니다`);
  }
  const rows: string[] = [];
  for (let y = 0; y < height; y++) {
    let row = "";
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      // 투명한 픽셀은 어두운 배경으로 본다
      const lum = (0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]) * (rgba[i + 3] / 255);
      row += RAMP[Math.min(RAMP.length - 1, Math.floor((lum / 256) * RAMP.length))];
    }
    rows.push(row);
  }
  return rows.join("\n");
}
