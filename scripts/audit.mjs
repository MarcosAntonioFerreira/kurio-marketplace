import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';

const url = process.argv[2] ?? 'http://127.0.0.1:4173/fundacao';
const port = Number(process.env.LIGHTHOUSE_PORT ?? 9222);
const browser = await chromium.launch({
  args: [`--remote-debugging-port=${port}`],
});

try {
  const result = await lighthouse(url, {
    port,
    output: ['html', 'json'],
    logLevel: 'info',
  });
  if (!result || result.lhr.runtimeError) {
    throw new Error(
      result?.lhr.runtimeError?.message ?? 'Lighthouse não retornou relatório.',
    );
  }
  const [html, json] = result.report;
  await mkdir('lighthouse-report', { recursive: true });
  await Promise.all([
    writeFile('lighthouse-report/foundation.html', html),
    writeFile('lighthouse-report/foundation.json', json),
  ]);
} finally {
  await browser.close();
}
