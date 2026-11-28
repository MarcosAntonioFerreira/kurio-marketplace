/* global Image, document */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const directory = 'public/assets/nfts';
const originals = (await readdir(directory)).filter((name) => /-4\d{2}\.png$/.test(name));
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  let originalBytes = 0;
  let optimizedBytes = 0;
  for (const name of originals) {
    const source = await readFile(directory + '/' + name);
    const output = await page.evaluate(async (encoded) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + encoded;
      await image.decode();
      const canvas = document.createElement('canvas');
      const ratio = Math.min(1, 960 / Math.max(image.width, image.height));
      canvas.width = Math.round(image.width * ratio);
      canvas.height = Math.round(image.height * ratio);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/webp', 0.9).split(',')[1];
    }, source.toString('base64'));
    const webp = Buffer.from(output, 'base64');
    await writeFile(directory + '/' + name.replace(/\.png$/, '.webp'), webp);
    originalBytes += source.length;
    optimizedBytes += webp.length;
  }
  console.log({ images: originals.length, originalBytes, optimizedBytes });
} finally {
  await browser.close();
}
