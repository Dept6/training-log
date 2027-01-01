// Draws the app icons and copies the font and pages into public/.
import {deflateSync,crc32} from 'node:zlib';
import {mkdirSync,writeFileSync,copyFileSync} from 'node:fs';
mkdirSync('public',{recursive:true});
const chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(crc32(b));return Buffer.concat([l,b,c])};
// x, y, w, h as fractions of the icon, then colour
const R=[[.2,.46,.6,.08,[23,23,23]],[.24,.33,.1,.34,[23,23,23]],[.66,.33,.1,.34,[214,79,56]],[.17,.4,.07,.2,[23,23,23]],[.76,.4,.07,.2,[214,79,56]]];
for(const n of [180,192,512]){
  const raw=Buffer.alloc(n*(n*3+1));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){let c=[236,236,235];for(const r of R)if(x>=r[0]*n&&x<(r[0]+r[2])*n&&y>=r[1]*n&&y<(r[1]+r[3])*n)c=r[4];raw.set(c,y*(n*3+1)+1+x*3)}
  const h=Buffer.alloc(13);h.writeUInt32BE(n,0);h.writeUInt32BE(n,4);h[8]=8;h[9]=2;
  writeFileSync(`public/icon-${n}.png`,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
}
copyFileSync('node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2','public/dmsans.woff2');
for(const f of ['index.html','local.js','manifest.webmanifest','sw.js','newsreader.woff2','sky-night.webp','sky-dawn.webp','sky-day.webp','sky-dusk.webp'])copyFileSync(f,'public/'+f);
