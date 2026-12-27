/* Render helper smoke checks using actual application JS, without browser/network. */
const vm=require('vm'),fs=require('fs'),assert=require('assert'),path=require('path');
const source=fs.readFileSync(path.join(__dirname,'../src/workflows.js'),'utf8').split('(async()=>{try{state.config=')[0].replace(/^import[^\n]*\n/,'');
const stub={querySelector:()=>({addEventListener(){}}),body:{addEventListener(){}}};
const sandbox={document:stub,window:{addEventListener(){},sessionStorage:{getItem:()=>''}},console,setTimeout,setInterval,clearInterval,clearTimeout,Date,Intl,Math,Number,JSON,encodeURIComponent};
vm.createContext(sandbox);vm.runInContext(source,sandbox);
const checks=[
 ["API default origin", "apiUrl('/health')==='http://127.0.0.1:8000/health'"],
 ["Configured API origin", "(window.CIVICPULSE_CONFIG={apiBase:'https://example.invalid'},apiUrl('/app/config')==='https://example.invalid/app/config')"],
 ["Civic status stages", "progressSteps('civic','assigned').includes('job-stage current')&&progressSteps('civic','assigned').includes('Assigned')"],
 ["Private service stages", "progressSteps('service','scheduled').includes('Scheduled')"],
 ["Evidence scores from stored observation", "evidenceSummary({unique_reporter_count:2,evidence_file_count:3,report_count:4,latest_duplicate_match:{geo_similarity:.97,visual_similarity:.94,context_similarity:.96,report_id:'RPT-A'}}).includes('97%')"],
 ["No false score when missing", "evidenceSummary({unique_reporter_count:1,report_count:1}).includes('actually merged')"],
 ["Location plot markup", "mapMarkup().includes('Coordinate plot')&&mapMarkup().includes('Load street map')"],
 ["Tracking source controls", "jobPanel({kind:'civic',incident_id:'I',status:'assigned',location:{id:'DEMO-STREET',lat:10,lon:70,ward:'DEMO-01'}},'civic',true).includes('Start GPS sharing')&&jobPanel({status:'assigned',location:{id:'DEMO-STREET'}},'civic',true).includes('Simulate vehicle')"],
 ["Citizen map privacy language", "areaView(false).includes('No private addresses or worker GPS')"],
 ["Authority location queue", "areaView(true).includes('Location queue')&&areaView(true).includes('Complaint map')"],
 ["Pinned actual coordinate validation", "validPoint({lat:12.97,lon:77.59})&&!validPoint({lat:100,lon:77.59})"],
 ["Department scopes presented", "officeNames.roads&&officeNames.water&&officeNames.sanitation&&officeNames.electrical&&officeNames.environment&&officeNames.civic_review"],
];
const results=checks.map(([name,code])=>{let passed=false;try{passed=!!vm.runInContext(code,sandbox)}catch(e){console.error(e.message)}console.log(passed?'PASS':'FAIL',name);return {name,passed}});
const result={passed:results.filter(x=>x.passed).length,failed:results.filter(x=>!x.passed).length,results};fs.writeFileSync(path.join(__dirname,'../outputs/frontend_tracking_results.json'),JSON.stringify(result,null,2));console.log('SUMMARY',result.passed,result.failed);assert.equal(result.failed,0)
