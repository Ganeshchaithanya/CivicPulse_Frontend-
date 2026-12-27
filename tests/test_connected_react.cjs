/* Connected UI workflow: requires a running LOCAL demo server and fresh test DB.
   Use only synthetic data. The browser drives the real React UI and actual MCP/API. */
const fs=require('fs'),path=require('path'),assert=require('assert');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const base=process.env.CIVICPULSE_TEST_URL||'http://127.0.0.1:5173';
const results=[];
const pass=(name)=>{results.push({name,passed:true});console.log('PASS',name)};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote']});
 let c,o;const errors=[];const apiOrigins=new Set();const observe=p=>p.on('request',r=>{if(/\/(app\/(config|login|me)|citizen\/|officer\/|tracking\/)/.test(new URL(r.url()).pathname))apiOrigins.add(new URL(r.url()).origin)});
 async function login(p,role,account,ward='all'){await p.goto(base+'/');await p.waitForSelector('[data-react-login]');await p.locator('[data-act=login-role][data-value='+role+']').click();await p.selectOption('#account',account);if(role==='officer')await p.selectOption('#ward',ward);await p.locator('#login-form button[type=submit]').click();await p.waitForSelector('[data-react-shell]',{timeout:30000});await p.waitForSelector('.page-stack .hero,.page-stack .office-banner',{timeout:30000})}
 try{
  c=await browser.newPage({viewport:{width:1024,height:850}});observe(c);c.on('pageerror',e=>errors.push('Citizen: '+e.message));c.setDefaultTimeout(45000);
  await login(c,'citizen','citizen-a');pass('Citizen login in React connected to local backend');
  await c.locator('[data-act=new][data-value=public]').click();await c.waitForSelector('#report-form');
  await c.fill('#report-text','There is a pothole on the public road near a test marker.');
  await c.fill('#marker','react-test-marker');await c.locator('#manual-toggle').click();await c.selectOption('#location','DEMO-HIGHWAY');await c.locator('#manual-apply').click();
  await c.waitForFunction(()=>document.querySelector('#location-status')?.innerText.includes('Demo area selected'));pass('Location selection and form handler preserved');
  await c.locator('#agree').check();await c.locator('#report-form button[type=submit]').click();await c.waitForSelector('#report-result .result-panel',{timeout:60000});const res=await c.locator('#report-result .result-panel').innerText();
  assert(/Registered|Merged/.test(res),res);const incident=(await c.locator('#report-result .result-panel h3').innerText()).trim();assert(incident.startsWith('CP-'));pass('React report form commits real agent complaint '+incident);
  await c.locator('.nav-btn[data-value=history]').click();await c.waitForSelector('.list-row');const row=c.locator('.list-row').filter({hasText:incident});assert(await row.count()>0);pass('Citizen history receives committed complaint');
  o=await browser.newPage({viewport:{width:1024,height:850}});observe(o);o.on('pageerror',e=>errors.push('Officer: '+e.message));o.setDefaultTimeout(45000);
  await login(o,'officer','officer-roads');pass('Roads authority role login');
  await o.locator('.queue-row').filter({hasText:incident}).click();await o.waitForSelector('#detail-map');await o.waitForSelector('.geo-pin');pass('Authority complaint location displayed as actual coordinate pin');
  await o.locator('#action-form button[type=submit]').click();await o.waitForFunction(()=>document.querySelector('#action-form')?.dataset.action==='assign',{timeout:45000});
  await o.locator('#officer-note').fill('Synthetic React interface assignment test');await o.locator('#action-form button[type=submit]').click();await o.waitForFunction(()=>document.querySelector('#job-state')?.textContent.includes('Assigned')&&document.querySelector('#action-form')?.dataset.action==='start'&&!document.querySelector('#modal-body')?.hasAttribute('aria-busy'),{timeout:45000});pass('Authority acknowledgement and work assignment via React dialog');
  await o.locator('#job-consent').check();await o.locator('#job-demo').click();await o.waitForFunction(()=>document.querySelector('#job-feed')?.textContent==='Simulation',{timeout:45000});pass('Explicit vehicle simulation started through real backend');
  await row.click();await c.waitForSelector('#detail-map');await c.waitForFunction(()=>document.querySelector('#job-feed')?.textContent==='Simulation',{timeout:45000});assert(await c.locator('.geo-pin.crew').count()>0);pass('Reporter sees actual persisted simulated tracking marker');
  await o.locator('#job-stop').click();await c.waitForFunction(()=>document.querySelector('#job-feed')?.textContent==='Status updated',{timeout:45000});pass('Officer stops sharing and citizen tracking updates');
  assert([...apiOrigins].some(origin=>origin!==new URL(base).origin));pass('API calls use a separate backend origin (no same-origin proxy)');
  assert.deepEqual(errors,[]);pass('No uncaught connected-browser errors');
 }finally{await browser.close()}
 const out={passed:results.length,failed:0,results};fs.writeFileSync(path.join(__dirname,'../outputs/react_connected_results.json'),JSON.stringify(out,null,2));console.log('SUMMARY',out.passed,out.failed)
})().catch(e=>{console.error(e);process.exit(1)})
