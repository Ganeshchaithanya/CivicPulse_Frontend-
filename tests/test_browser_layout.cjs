/* Browser-level responsive layout and navigation test.
   Provide CHROMIUM_PATH and PLAYWRIGHT_PATH, or install Playwright normally.
   Run npm run build first to generate the standalone preview. */
const fs=require('fs'),path=require('path'),assert=require('assert');
const {pathToFileURL}=require('url');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const preview=process.env.CIVICPULSE_PREVIEW||path.resolve(__dirname,'../dist/preview.html');
const results=[];
async function record(page,width,view,modal=false){
 const r=await page.evaluate(({modal})=>{
  const root=document.querySelector(modal?'#modal-body':'#page')||document.querySelector('.login');
  const names='.card,.stat,.choice,.list-row,.queue-row,.office-banner,.hero,.review-card,.area-map-card,.area-list-card';
  const all=Array.from(root?.querySelectorAll(names)||[]).filter(e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1&&getComputedStyle(e).visibility!=='hidden'});
  const collisions=[],overflow=[];let minGap=Infinity;
  for(let i=0;i<all.length;i++){
   const a=all[i],ar=a.getBoundingClientRect();
   if(a.scrollWidth>a.clientWidth+3&&getComputedStyle(a).overflowX!=='hidden')overflow.push({el:a.className,over:a.scrollWidth-a.clientWidth});
   for(let j=i+1;j<all.length;j++){
    const b=all[j];if(a.contains(b)||b.contains(a))continue;
    const br=b.getBoundingClientRect(),x=Math.min(ar.right,br.right)-Math.max(ar.left,br.left),y=Math.min(ar.bottom,br.bottom)-Math.max(ar.top,br.top);
    if(x>2&&y>2)collisions.push({a:a.className,b:b.className,x:Math.round(x),y:Math.round(y)});
    if(a.parentElement===b.parentElement){if(x>2&&y<=0)minGap=Math.min(minGap,-y);if(y>2&&x<=0)minGap=Math.min(minGap,-x)}
   }
  }
  const docOverflow=Math.max(0,document.documentElement.scrollWidth-innerWidth);
  const m=document.querySelector('#modal');
  const dialogOverflow=modal?Math.max(0,m.scrollWidth-m.clientWidth):0;
  return {surfaces:all.length,collisions,overflow,docOverflow,dialogOverflow,minGap:Number.isFinite(minGap)?Math.round(minGap*10)/10:null,react:!!document.querySelector('[data-react-shell],[data-react-login]')};
 },{modal});
 const pass=r.react&&!r.collisions.length&&!r.overflow.length&&r.docOverflow<=2&&r.dialogOverflow<=2&&(r.minGap===null||r.minGap>=7);
 results.push({width,view,passed:pass,...r});console.log(pass?'PASS':'FAIL',width,view,JSON.stringify(r));
}
(async()=>{
 const args=['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote'];
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:950}});page.setDefaultTimeout(12000);
  const pageErrors=[];page.on('pageerror',e=>{pageErrors.push(e.message);console.error('PAGE_ERROR',e.message)});
  await page.goto(pathToFileURL(preview).href);await page.waitForSelector('[data-react-shell]');
  const go=async(tab,account='officer-sanitation')=>{await page.evaluate(({tab,account})=>window.CivicPulsePreview.switchView(tab,account),{tab,account});await page.waitForTimeout(120);if(['neighbourhood','map'].includes(tab))await page.waitForFunction(()=>!document.querySelector('#area-count')?.textContent.includes('Loading'))};
  const nav=async(tab)=>{if(await page.locator('#mobile-nav').isVisible())await page.selectOption('#mobile-nav',tab);else await page.locator('.nav-btn[data-value='+tab+']').click()};
  for(const width of [1440,1024,768,390,360]){
   await page.setViewportSize({width,height:950});
   await go('home');await record(page,width,'Citizen overview');
   await page.locator('[data-act=new][data-value=private]').click();await page.waitForSelector('#quantity');await record(page,width,'Personal service request');
   await go('new');await record(page,width,'Public request');
   await page.locator('#report-text').fill('A pothole on the public road.').catch(()=>{}); 
   await go('neighbourhood');await record(page,width,'Neighbourhood map');
   await nav('history');await page.waitForSelector('.page-head');await record(page,width,'Application history');
   await nav('profile');await page.waitForSelector('.profile-grid');await record(page,width,'Citizen profile');
   await go('tracking');await page.waitForSelector('[data-react-modal]');await record(page,width,'Citizen tracking dialog',true);
   await page.locator('dialog .close').click();await page.waitForTimeout(60);
   await go('queue');await record(page,width,'Authority queue');
   await page.locator('.queue-row').first().click();await page.waitForSelector('[data-react-modal]');await record(page,width,'Authority complaint dialog',true);
   await page.locator('dialog .close').click();await page.waitForTimeout(60);
   await go('map');await record(page,width,'Authority complaint map');
   for(const [tab,view] of [['services','Personal service queue'],['verification','Urgent verification'],['resolved','Resolved history'],['ratings','Authority ratings'],['profile','Office profile']]){await nav(tab);await page.waitForSelector('.page-head');await record(page,width,view)}
   await go('queue','officer-roads');await record(page,width,'Roads queue');
   await go('login');await page.waitForSelector('[data-react-login]');await record(page,width,'Login');
  }
  // Interaction on the real React login: role change, select, and auth preview.
  await page.getByRole('button',{name:'Authority',exact:true}).click();await page.selectOption('#account','officer-water');await page.selectOption('#ward','all');await page.locator('#login-form button[type=submit]').click();await page.waitForSelector('[data-react-shell]');assert((await page.locator('.office-banner h1').innerText()).includes('Water'));
  results.push({view:'React role-switch, select and login',passed:true});
  results.push({view:'No uncaught browser errors',passed:pageErrors.length===0,errors:pageErrors});
  // Screenshots optional. Geometry checks do not rely on screenshots.
  if(process.env.CIVICPULSE_SCREENSHOT){await page.setViewportSize({width:1440,height:900});await go('home');await page.screenshot({path:process.env.CIVICPULSE_SCREENSHOT,timeout:10000,animations:'disabled'}).catch(e=>console.log('Screenshot skipped',e.message));}
 }finally{await browser.close()}
 const out={passed:results.filter(x=>x.passed).length,failed:results.filter(x=>!x.passed).length,results};
 fs.writeFileSync(path.join(__dirname,'../outputs/react_browser_layout_results.json'),JSON.stringify(out,null,2));console.log('SUMMARY',out.passed,out.failed);if(out.failed)process.exitCode=1
})().catch(e=>{console.error(e);process.exit(1)});
