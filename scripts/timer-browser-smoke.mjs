import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { openDatabase } from '../backend/src/db/index.js';
import { createApp } from '../backend/src/app.js';
import { loadConfig } from '../backend/src/config.js';
const db=openDatabase();let time=Date.now();
const config=loadConfig({NODE_ENV:'test',SESSION_SECRET:randomBytes(48).toString('hex')});
const {app}=await createApp({config,db,now:()=>time});
const server=createServer(app);server.listen(0,'127.0.0.1');await once(server,'listening');
const base=`http://127.0.0.1:${server.address().port}`;config.origins.push(base);
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const page=await browser.newPage({viewport:{width:1440,height:1000}});page.setDefaultTimeout(15000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
mkdirSync('artifacts',{recursive:true});
async function settings(){await page.getByRole('button',{name:'사용자 정보 열기'}).click();await page.getByRole('heading',{name:'사용자 정보',exact:true}).waitFor();await page.getByRole('button',{name:'개인설정',exact:true}).click();}
async function saveSettings(){await page.getByRole('button',{name:'설정 저장',exact:true}).click();await page.getByRole('dialog').waitFor({state:'hidden'});}
async function complete(){time+=60000;await page.reload();await page.getByRole('button',{name:'집중 완료',exact:true}).click();await page.getByRole('dialog').waitFor();}
try {
  console.log('Timer UI: signup/profile/settings');
  await page.goto(base);await page.getByRole('button',{name:'회원가입',exact:true}).click();
  const password=randomBytes(18).toString('hex');await page.getByLabel('사용자 아이디').fill('timerbrowser');await page.getByLabel('비밀번호',{exact:false}).first().fill(password);await page.getByLabel('비밀번호 확인').fill(password);await page.getByRole('button',{name:'회원가입',exact:true}).click();
  await page.getByRole('heading',{name:'timerbrowser님, 다시 이어서 시작해요.'}).waitFor();
  await page.getByRole('button',{name:'사용 가이드',exact:true}).click();
  await page.getByRole('heading',{name:'사용 가이드',exact:true}).waitFor();
  assert.equal(new URL(page.url()).pathname,'/guide');
  assert.equal(await page.locator('.guide-steps > li').count(),7);
  await page.getByText('시간이 끝났는데 완료 횟수가 늘지 않아요.',{exact:true}).click();
  assert.equal(await page.locator('.guide-faq details').first().evaluate(el=>el.open),true);
  await page.reload();await page.getByRole('heading',{name:'사용 가이드',exact:true}).waitFor();
  for(const width of [1440,1024,820,768,390]) {
    await page.setViewportSize({width,height:900});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`guide overflow at ${width}px`);
  }
  await page.screenshot({path:'artifacts/guide-mobile.png',fullPage:true});
  await page.getByRole('link',{name:'대시보드로 가기'}).click();
  await page.getByRole('heading',{name:'timerbrowser님, 다시 이어서 시작해요.'}).waitFor();
  await page.goBack();await page.getByRole('heading',{name:'사용 가이드',exact:true}).waitFor();
  await page.goForward();await page.getByRole('heading',{name:'timerbrowser님, 다시 이어서 시작해요.'}).waitFor();
  await page.setViewportSize({width:1440,height:1000});
  await page.getByRole('button',{name:'추가',exact:true}).click();await page.getByLabel('목표명').fill('가변 집중 테스트');await page.getByRole('button',{name:'저장',exact:true}).click();await page.getByRole('dialog').waitFor({state:'hidden'});
  await settings();
  for(const value of [15,25,40,50]){const button=page.getByRole('button',{name:`${value}분`,exact:true});await button.click();assert.equal(await button.getAttribute('aria-pressed'),'true');assert.equal(await page.getByLabel('집중 시간 직접 입력').inputValue(),String(value));}
  await page.getByLabel('집중 시간 직접 입력').fill('1');await page.getByLabel('휴식 시간',{exact:false}).first().fill('1');
  await page.getByRole('checkbox',{name:/알람 켜기/}).uncheck();await saveSettings();await page.reload();
  await page.getByRole('button',{name:'집중 시작',exact:true}).waitFor();assert.equal(await page.getByRole('timer').textContent(),'01:00');
  await page.getByRole('button',{name:'집중 시작',exact:true}).click();await page.getByRole('button',{name:'집중 취소',exact:true}).waitFor();
  await settings();await page.getByRole('button',{name:'15분',exact:true}).click();await saveSettings();
  assert.equal(db.prepare("SELECT focus_duration_seconds FROM focus_sessions WHERE status='IN_PROGRESS'").get().focus_duration_seconds,60);
  console.log('Timer UI: note -> break -> reload -> continuation');
  await complete();await page.getByLabel('다음에 할 일').fill('다음 페이지 학습');await page.getByRole('button',{name:'메모 저장',exact:true}).click();
  await page.getByRole('heading',{name:'휴식 타이머',exact:true}).waitFor();await page.reload();await page.getByRole('heading',{name:'휴식 타이머',exact:true}).waitFor();
  await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:'artifacts/break-mobile.png',fullPage:true});
  await page.getByRole('button',{name:'학습 기록',exact:true}).click();await page.locator('.break-status').waitFor();await page.goBack();await page.getByRole('heading',{name:'휴식 타이머',exact:true}).waitFor();
  time+=60000;await page.reload();await page.getByRole('heading',{name:'휴식이 끝났어요',exact:true}).waitFor();
  await page.getByRole('dialog').getByRole('button',{name:'다음 집중 시작',exact:true}).click();await page.getByRole('dialog').waitFor({state:'hidden'});await page.getByRole('button',{name:'집중 취소',exact:true}).waitFor();
  assert.equal(db.prepare("SELECT focus_duration_seconds FROM focus_sessions WHERE status='IN_PROGRESS'").get().focus_duration_seconds,900);
  await page.getByRole('button',{name:'집중 취소',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'집중 취소',exact:true}).click();await page.getByRole('dialog').waitFor({state:'hidden'});
  assert.equal(db.prepare("SELECT count(*) n FROM focus_sessions WHERE status='COMPLETED'").get().n,1);
  console.log('Timer UI: skip note -> break -> finish');
  await settings();await page.getByLabel('집중 시간 직접 입력').fill('1');await saveSettings();
  await page.getByRole('button',{name:'집중 시작',exact:true}).click();await page.getByRole('button',{name:'집중 취소',exact:true}).waitFor();await complete();
  await page.getByRole('button',{name:'메모 없이 넘어가기',exact:true}).click();await page.getByRole('heading',{name:'휴식 타이머',exact:true}).waitFor();
  time+=60000;await page.reload();await page.getByRole('heading',{name:'휴식이 끝났어요',exact:true}).waitFor();await page.getByRole('dialog').getByRole('button',{name:'아니요, 마치기',exact:true}).click();
  await page.getByRole('dialog').waitFor({state:'hidden'});await page.getByRole('button',{name:'집중 시작',exact:true}).waitFor();
  assert.equal(db.prepare("SELECT count(*) n FROM break_sessions WHERE status='RUNNING'").get().n,0);
  assert.equal(db.prepare("SELECT sum(focus_duration_seconds)/60 minutes FROM focus_sessions WHERE status='COMPLETED'").get().minutes,2);
  assert.deepEqual(errors,[]);
  console.log('Timer browser PASS: profile/presets/custom settings/reload/snapshot, note and skip -> break, mobile/reload, continue15m, stop, completed minutes.');
} catch(e){console.error('Timer UI location:',page.url());console.error(errors);await page.screenshot({path:'artifacts/timer-ui-failure.png',fullPage:true});throw e;}
finally{await browser.close();await new Promise(resolve=>server.close(resolve));db.close();}
