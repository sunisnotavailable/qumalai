// Coordinates are in the 660 × 450 painting. The muzzle and eyes move as one
// shape; the displacement fades into the shoulder and ends above the foreleg.
const head = {x:32, y:152, width:178, height:215};
function smooth(start, end, value) {
  const u = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

export function createLeopardHead(image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0);
  const {x, y, width, height} = head;
  const original = ctx.getImageData(x, y, width, height);
  const weights = new Float32Array(width * height);
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const px = x + col, py = y + row;
      weights[row * width + col] = smooth(155, 215, py) * (1 - smooth(133, 207, px))
        * (1 - smooth(434, 469, px + py)) * (1 - smooth(344, 362, py));
    }
  }

  const frames = new Map([[0, original]]);
  let previous = 0;
  return function pose(elapsed) {
    const step = Math.round(12 * Math.sin(elapsed * 2 * Math.PI / 4.8));
    if (step === previous) return canvas;
    if (!frames.has(step)) {
      const src = original.data;
      const frame = new ImageData(new Uint8ClampedArray(src), width, height);
      for (let i = 0; i < weights.length; i++) {
        if (!weights[i]) continue;
        const shift = -step * .15 * weights[i];
        const whole = Math.floor(shift), fraction = shift - whole;
        const above = (i + whole * width) * 4, below = above + width * 4;
        const a = src[above + 3] * (1 - fraction), b = src[below + 3] * fraction;
        const alpha = a + b;
        frame.data[i * 4 + 3] = alpha;
        if (!alpha) continue;
        for (let k = 0; k < 3; k++) {
          frame.data[i * 4 + k] = (src[above + k] * a + src[below + k] * b) / alpha;
        }
      }
      frames.set(step, frame);
    }
    ctx.putImageData(frames.get(step), x, y);
    previous = step;
    return canvas;
  };
}
