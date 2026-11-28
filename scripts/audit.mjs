import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';

const origin = process.argv[2] ?? 'http://127.0.0.1:4173';
const port = Number(process.env.LIGHTHOUSE_PORT ?? 9222);
const output = 'lighthouse-report';
await mkdir(output, { recursive: true });

const runs = {};
for (const [page, path] of [['home', '/'], ['detail', '/nfts/042']]) {
  for (const profile of ['desktop', 'mobile']) {
    const key = page + '-' + profile;
    runs[key] = [];
    for (let run = 1; run <= 3; run++) {
      const browser = await chromium.launch({ args: [`--remote-debugging-port=${port}`] });
      try {
        const result = await lighthouse(new URL(path, origin).href,
          { port, output: ['html', 'json'], logLevel: 'error' },
          profile === 'desktop' ? desktopConfig : undefined);
        if (!result || result.lhr.runtimeError)
          throw new Error(result?.lhr.runtimeError?.message ?? 'Lighthouse report unavailable.');
        const [html, json] = result.report;
        await Promise.all([
          writeFile(`${output}/${key}-${run}.html`, html),
          writeFile(`${output}/${key}-${run}.json`, json),
        ]);
        const { categories, audits } = result.lhr;
        runs[key].push({
          ...Object.fromEntries(Object.entries(categories).map(([name, category]) => [name, category.score * 100])),
          LCP: audits['largest-contentful-paint'].numericValue,
          CLS: audits['cumulative-layout-shift'].numericValue,
          TBT: audits['total-blocking-time'].numericValue,
        });
      } finally {
        await browser.close();
      }
    }
  }
}
const medians = Object.fromEntries(Object.entries(runs).map(([key, values]) =>
  [key, Object.fromEntries(Object.keys(values[0]).map((metric) =>
    [metric, values.map((value) => value[metric]).sort((a, b) => a - b)[1]]))]));
await writeFile(`${output}/medians.json`, JSON.stringify(medians, null, 2));
console.log(medians);
