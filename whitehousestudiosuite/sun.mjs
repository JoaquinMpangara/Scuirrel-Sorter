// Original artwork for the editor examples. No source images, fonts or embedded metadata.
import { crc32, deflateSync } from 'node:zlib';

export const logo = `<svg xmlns="http://www.w3.org/2000/svg" width="590" height="170" viewBox="0 0 590 170">
<title>Sonnenwende</title>
<path d="M10 88a75 75 0 0 1 150 0Z" fill="#dc5932"/>
<path d="M14 106h142M28 126h114M50 145h70" stroke="#15474b" stroke-width="12" stroke-linecap="round"/>
<g fill="#15474b" font-family="Georgia,serif">
<text x="192" y="106" font-size="63" letter-spacing="-2.5" textLength="383" lengthAdjust="spacingAndGlyphs">Sonnenwende</text>
</g></svg>`;

// PNG with RGB pixels only. Coordinates are normalized by the height of the artwork.
function chunk(type, data) {
  const block = Buffer.alloc(data.length + 12);
  block.writeUInt32BE(data.length);
  block.write(type, 4);
  data.copy(block, 8);
  block.writeUInt32BE(crc32(block.subarray(4, -4)), block.length - 4);
  return block;
}
let cache;
export function poster() {
  if (cache) return Buffer.from(cache);
  const w = 1440, h = 800;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(w); header.writeUInt32BE(h, 4);
  header[8] = 8; header[9] = 2;
  const rgb = Buffer.alloc((w * 3 + 1) * h);
  const sky = [252,224,175], sun = [232,86,42], light = [255,205,109];
  const blue = [[73,160,161], [45,135,143], [30,110,122], [17,85,96], [14,63,76]];
  const ridges = [[154,176,154],[94,145,141],[35,103,112]];
  for (let x = 0; x < w; x++) {
    const u = x / h, d = u - 1.03;
    const horizons = [
      .51 - Math.max(0, .30 - u * .36, (u - 1.13) * .28) + .019 * Math.sin(u * 18),
      .54 - Math.max(0, .23 - u * .33, (u - 1.22) * .25) + .016 * Math.cos(u * 14),
      .56 - Math.max(0, .14 - u * .31, (u - 1.41) * .22) + .012 * Math.sin(u * 21),
    ];
    const waves = Array.from({length:5}, (_, i) =>
      .54 + .10*i + .026*Math.sin(6*u+2*i) + .009*Math.sin(15*u+3*i));
    for (let y = 0; y < h; y++) {
      const v = y / h;
      let c = d*d + (v-.45)**2 <= .295**2 ? sun : sky;
      for (let i=0; i<horizons.length; i++) {
        if (v >= Math.max(horizons[i], .62 - 1.2*(Math.abs(d) - .18 - .09*i))) c = ridges[i];
      }
      for (let i=0; i<waves.length; i++) {
        if (v < waves[i]) continue;
        c = blue[i];
        if (v - waves[i] < .005) c = sky;
        const row = Math.floor(y / 16);
        const sheen = Math.abs(d + .035*Math.sin(row*1.7) + .01*Math.cos(v*120));
        if (y%16 <= 4 && sheen < (.92-v) * (.36 + .23*Math.sin(row*2.7))) c = light;
      }
      const pos = (w*3+1)*y + 3*x+1;
      rgb[pos]=c[0]; rgb[pos+1]=c[1]; rgb[pos+2]=c[2];
    }
  }
  cache = Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'), chunk('IHDR',header),
    chunk('IDAT',deflateSync(rgb)), chunk('IEND',Buffer.alloc(0))]);
  return Buffer.from(cache);
}
