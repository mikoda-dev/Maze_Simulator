import {test,expect} from '@playwright/test';
test('一手進む、一手戻る、シークのすべてでフェーズが盤面と同期する', async ({page}) => {
  await page.goto('/');
  const phase = page.getByTestId('phase');
  const note = page.getByRole('region', {name:'一手の解説'});
  const next = page.getByRole('button', {name:'1ステップ進む'});
  await expect(phase).toHaveText('開始前');
  await next.click();
  await expect(phase).toHaveText('開始候補の登録');
  const first = await note.innerText();
  await next.click();
  await expect(phase).toHaveText('探索セルの展開');
  await next.click();
  await expect(phase).toHaveText('隣接セルの判定');
  await page.getByRole('button', {name:'1ステップ戻る'}).click();
  await expect(phase).toHaveText('探索セルの展開');
  await page.getByRole('button', {name:'1ステップ戻る'}).click();
  expect(await note.innerText()).toBe(first);
  await page.getByRole('button', {name:'最後まで即時実行'}).click();
  await expect(phase).toHaveText('完了');
  await page.getByRole('slider', {name:'タイムライン'}).press('Home');
  await expect(phase).toHaveText('開始前');
});
test('再生、一時停止、巻き戻し、画面とテーマを切り替える',async({page})=>{
 await page.goto('/');await expect(page.locator('canvas')).toHaveCount(1);
 await page.getByRole('button',{name:'停止して先頭へ'}).click();
 await page.getByRole('button',{name:'1ステップ進む',exact:true}).click();await expect(page.getByTestId('position')).toHaveText(/^1 /);
 await page.getByRole('button',{name:'疑似コード',exact:true}).click();await expect(page.locator('[aria-current=step]')).toHaveCount(1);
 await page.getByRole('button',{name:'1ステップ戻る',exact:true}).click();await expect(page.locator('[aria-current=step]')).toHaveCount(0);
 await page.getByRole('button',{name:'再生',exact:true}).click();await expect(page.getByTestId('position')).not.toHaveText(/^0 /);await page.getByRole('button',{name:'一時停止',exact:true}).click();
 const pos=await page.getByTestId('position').innerText();await page.waitForTimeout(160);await expect(page.getByTestId('position')).toHaveText(pos);
 await page.getByRole('button',{name:'再生',exact:true}).click();await expect(page.getByTestId('position')).not.toHaveText(pos);
 await page.getByRole('button',{name:'テーマ切り替え'}).click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await page.getByRole('button',{name:'音声と表示の設定'}).click();await page.getByLabel('効果音',{exact:true}).check();await page.getByLabel('効果音',{exact:true}).uncheck();
 await page.getByRole('button',{name:'閉じる',exact:true}).click();await page.reload();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await page.getByRole('button',{name:'同時比較',exact:true}).click();await expect(page.locator('canvas')).toHaveCount(4);
 await page.getByRole('button',{name:'実験ガイド',exact:true}).click();await page.getByRole('button',{name:'実験を開く'}).nth(1).click();await expect(page.locator('canvas')).toHaveCount(2);
 await page.getByRole('button',{name:'最後まで即時実行'}).click();await expect(page.locator('.cardmetrics').nth(0)).toContainText('コスト 134');await expect(page.locator('.cardmetrics').nth(1)).toContainText('コスト 98');
});
test('計測、書き出し、中断、スマートフォン表示',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');await page.getByRole('button',{name:'ベンチマーク',exact:true}).click();
 await page.getByLabel('試行回数').fill('2');await page.getByRole('button',{name:'計測を開始'}).click();await expect(page.locator('tbody tr')).toHaveCount(4);
 for(const ext of ['CSV','JSON']){const download=page.waitForEvent('download');await page.getByRole('button',{name:ext,exact:true}).click();expect((await download).suggestedFilename()).toMatch(new RegExp(ext+'$','i'));}
 await page.getByLabel('試行回数').fill('10000');await page.getByRole('button',{name:'計測を開始'}).click();await page.getByRole('button',{name:'計測を中断'}).click();await expect(page.getByRole('status')).toContainText('中断');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
