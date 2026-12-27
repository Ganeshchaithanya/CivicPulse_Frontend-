import React, { Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';

/**
 * Native React layout and dashboard components. The form/map bridge also
 * creates real React elements from the already-tested workflow view fragments.
 * Legacy handlers target their own controls after a synchronous commit.
 */
const roots = new WeakMap();
let revision = 0;
function commit(container, element) {
  let root = roots.get(container);
  if (!root) {
    root = createRoot(container);
    roots.set(container, root);
  }
  // Remount workflow views so imperative map/form lifecycle is isolated.
  flushSync(() => root.render(<Fragment key={++revision}>{element}</Fragment>));
}
const classes = (...values) => values.filter(Boolean).join(' ');
export function Card({ as: Tag = 'div', className = '', children, ...rest }) {
  return <Tag {...rest} className={classes('card', className)}>{children}</Tag>;
}
export function Grid({ kind, as: Tag = 'div', className = '', children, ...rest }) {
  return <Tag {...rest} className={classes(kind, className)}>{children}</Tag>;
}
export function Button({ action, value, kind, id, className = '', children, type = 'button', ...rest }) {
  return <button {...rest} type={type} className={className} data-act={action} data-value={value} data-kind={kind} data-id={id}>{children}</button>;
}
export function Brand() {
  return <div className="brand"><span className="mark" /><span>Civic<em>Pulse</em></span></div>;
}
export function StatusBadge({ status, format }) {
  const color = ['resolved','completed','scheduled','saved'].includes(status) ? 'good' : ['urgent_verification','awaiting_verification','reopened','payment_failed','blocked'].includes(status) ? 'hot' : ['quoted','contacted','awaiting_payment','clarify','review','completed_awaiting_payment','awaiting_capacity'].includes(status) ? 'wait' : '';
  return <span className={classes('badge', color)}>{format(status)}</span>;
}
export function PriorityBadge({ value }) {
  const label={P0:'Immediate',P1:'Critical',P2:'High',P3:'Moderate',P4:'Routine','P0?':'Review'}[value]||'Unrated';
  return <span className={classes('priority', String(value || '').toLowerCase())} title={label+' priority'}><strong>{value || '—'}</strong><small>{label}</small></span>;
}
export function Metric({ label, value, description, urgent = false }) {
  return <article className="stat"><div className="label">{label}</div><div className={classes('num', urgent && 'hot')}>{value ?? '—'}</div><div className="sub">{description}</div></article>;
}
export function MetricGrid({ values }) {
  return <Grid kind="stats" aria-label="Dashboard metrics">{values.map(([label,value,description,urgent])=><Metric key={label} {...{label,value,description,urgent}} />)}</Grid>;
}
export function PageHeader({ title, description, children }) {
  return <header className="page-head"><div><h1>{title}</h1><p>{description}</p></div>{children}</header>;
}
export function SectionHeader({ title, description, children }) {
  return <div className="section-title"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{children}</div>;
}
export function Empty({ title, description }) {
  return <div className="empty"><div className="empty-icon" aria-hidden="true">◎</div><h3>{title}</h3><p>{description}</p></div>;
}
function Filters({ options, active }) {
  return <div className="filters">{options.map(([value,name])=><Button key={value} action="filter" value={value} className={classes('filter', active === value && 'active')} aria-pressed={active===value}>{name}</Button>)}</div>;
}
function Sidebar({ state, nav, name, initials }) {
  const citizen=state.me.role==='citizen';
  return <aside className="sidebar">
    <div className="sidebar-head"><Brand/><div className="mobile-top"><Button action="logout" className="btn small outline">Sign out</Button></div></div>
    <div className="workspace">{citizen?'CITIZEN WORKSPACE':'AUTHORITY WORKSPACE'}</div>
    <div className="mobile-nav-select"><label htmlFor="mobile-nav">Go to</label><select id="mobile-nav" aria-label="Navigate dashboard" value={state.tab} onChange={e=>{const id=e.target.value;const button=Array.from(e.currentTarget.closest('aside').querySelectorAll('nav [data-act="nav"]')).find(x=>x.dataset.value===id);button?.click()}}>{nav.map(([id,icon,label])=><option key={id} value={id}>{label}</option>)}</select></div>
    <nav aria-label="Dashboard">{nav.map(([id,icon,label])=><Button key={id} action="nav" value={id} className={classes('nav-btn', state.tab===id&&'active')} aria-current={state.tab===id?'page':undefined}><span className="nav-ico" aria-hidden="true">{icon}</span>{label}</Button>)}</nav>
    <div className="side-foot"><div className="side-user"><div className="avatar">{initials(name)}</div><div><strong>{name}</strong><small>{state.me.ward||(citizen?'Demo account':'All department wards')}</small></div></div><Button action="logout" className="btn outline small block">Sign out ↗</Button></div>
  </aside>
}
function TopBar({ state, nav }) {
  const mode=state.config?.llm_mode;
  return <header className="topbar"><div className="crumb">{state.me.role==='citizen'?'Citizen portal':'Authority portal'} / {nav.find(x=>x[0]===state.tab)?.[2]}</div><div className="right"><span className="badge demo-indicator" title={mode==='groq'?'Groq configured':'Offline mode'}>Demo workspace</span><Button action="refresh" className="btn small outline" title="Refresh dashboard">↻ Refresh</Button></div></header>
}
export function DashboardShell({ state, nav, name, initials, children }) {
  return <div className="shell" data-react-shell="true"><Sidebar {...{state,nav,name,initials}}/><main className="main"><TopBar {...{state,nav}}/><div id="page" className="page-stack">{children}</div></main></div>
}
export function Login({ state, accounts, officer, locName }) {
  return <main className="login" data-react-login="true">
    <section className="login-visual"><Brand/><div className="login-intro"><h1>Local services,<br/><span>made simpler.</span></h1><p>Report a neighbourhood issue, arrange a pickup, and see how your request is progressing.</p><ul className="login-benefits"><li><span>✓</span> Report without complicated forms</li><li><span>✓</span> Follow progress and share feedback</li><li><span>✓</span> Connect with the responsible office</li></ul></div><div className="login-footer"><i/> CivicPulse · Local hackathon prototype</div></section>
    <section className="login-main"><form className="login-form" id="login-form"><h2>Sign in</h2><p className="muted">Choose how you want to use CivicPulse.</p>
      <div className="seg"><Button action="login-role" value="citizen" className={!officer?'active':''}>Citizen</Button><Button action="login-role" value="officer" className={officer?'active':''}>Authority</Button></div>
      <div className="field"><label htmlFor="account">{officer?'Choose authority':'Choose your demo account'}</label><select id="account" required>{accounts.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></div>
      {officer&&<div className="field"><label htmlFor="ward">Office / ward</label><select id="ward" defaultValue="all"><option value="all">All wards in this department</option><option value="UNMAPPED">Unmapped / routed requests</option>{(state.config?.locations||[]).map(l=><option key={l.ward} value={l.ward}>{l.ward} · {locName(l.id)}</option>)}</select><small>Choose a ward or view all wards in your department.</small></div>}
      <div className="field"><label htmlFor="pin">Demo PIN</label><input id="pin" type="password" inputMode="numeric" required defaultValue="1234"/><small>Use 1234 for this local demo.</small></div>
      <button className="btn primary block" type="submit">Sign in <span className="arrow">→</span></button><div id="login-error"/><div className="notice">Demo only. Accounts and service areas are fictional; no real dispatch or payments.</div>
    </form></section>
  </main>
}
function ApplicationRow({ r, h }) {
  return <Button className="list-row" action="citizen-detail" id={r.id}><div><div className="id">{h.idOf(r)} · {r.kind==='civic'?'Public issue':r.kind==='service'?'Personal service':r.kind==='verification'?'Verification':'Submission attempt'}</div><h3>{h.labelOf(r)}</h3><p>{r.location?h.locText(r):h.dtime(r.created_at)}</p></div><div className="end"><StatusBadge status={r.status} format={h.statusName}/></div><span className="arrow">›</span></Button>
}
function OfficeRow({ r, h, kind }) {
  return <Button className="queue-row" action="officer-detail" id={h.idOf(r)} kind={kind}>
    {kind==='civic'?<PriorityBadge value={r.priority}/>:kind==='service'?<span className="priority">₹</span>:<PriorityBadge value="P0?"/>}
    <div><div className="sub">{h.idOf(r)} {kind!=='verification'&&' · '+h.title(kind==='civic'?r.domain:r.service_type)}</div><h3>{h.labelOf(r)}</h3><div className="sub">{kind==='verification'?'Potential severity: critical · confidence unverified':h.locText(r)+' · '+(kind==='service'?h.money(r.amount_inr):h.title(r.severity))}</div></div>
    <div className="count">{kind==='civic'?<><strong>{r.unique_reporter_count}</strong><small> Reporters</small></>:kind==='service'?<><strong>{r.quantity_kg}</strong><small> kg</small></>:null}</div>
    <StatusBadge status={r.status} format={h.statusName}/>
  </Button>
}
function RecordList({ records, h, kind, noTitle, noDescription }) {
  return <div className="list">{records.length?records.map((r,i)=>kind==='citizen'?<ApplicationRow key={r.id||i} {...{r,h}}/>:<OfficeRow key={h.idOf(r)||i} {...{r,h,kind}}/>):<Empty title={noTitle} description={noDescription}/>}</div>
}
function CitizenOverview({ state, h }) {
  const completed=state.items.filter(h.done).length, name=h.accountName();
  return <>
    <section className="hero welcome"><div><div className="welcome-kicker">Your citizen dashboard</div><h1>Welcome, {name}.</h1><p>Report a neighbourhood problem or arrange a personal pickup. Follow every request until the work is complete.</p></div><Button action="nav" value="history" className="btn outline">Track my requests <span aria-hidden="true">→</span></Button></section>
    <SectionHeader title="What would you like to do?"/>
    <Grid kind="choice-grid">
      <Button className="choice public-choice" action="new" value="public"><div className="choice-top"><span className="choice-icon" aria-hidden="true">⌖</span><span className="service-label">Free</span></div><h2>Report a public issue</h2><p>Garbage, potholes, water leaks, broken streetlights and more.</p><span className="link">Start a report <span aria-hidden="true">→</span></span></Button>
      <Button className="choice dark private-choice" action="new" value="private"><div className="choice-top"><span className="choice-icon" aria-hidden="true">▣</span><span className="service-label">One-time fee</span></div><h2>Request a pickup</h2><p>Arrange a collection for extra household, event or wedding hall waste.</p><span className="link">Book a service <span aria-hidden="true">→</span></span></Button>
    </Grid>
    <SectionHeader title="Your requests"><Button action="nav" value="history" className="btn small outline">View all <span aria-hidden="true">→</span></Button></SectionHeader>
    <MetricGrid values={[['Total requests',state.items.length,'All submissions'],['Open requests',state.items.filter(r=>!h.done(r)).length,'Awaiting completion'],['Completed',completed,'Resolved or reviewed'],['Reviews given',state.items.filter(r=>r.feedback).length,'Your feedback']]}/>
    <SectionHeader title="Recent activity"/>
    <RecordList records={state.items.slice(0,4)} h={h} kind="citizen" noTitle="You haven’t submitted a request yet" noDescription="Choose a service above to get started."/>
  </>
}
function OfficeBanner({ state,h }) {
  const name=h.officeNames[state.me.principal]||h.title(state.me.principal);
  return <section className="office-banner"><div className="office-info"><div className="office-seal">{h.initials(name)}</div><div><div className="welcome-kicker">Authority dashboard</div><h1>{name}</h1><small>{state.me.ward||(state.me.principal==='civic_review'?'Central review jurisdiction':'All demo wards in department')} · Duty Officer · EMP-{state.me.ward||'HQ'}-{h.initials(name)}</small></div></div><div><div className="rating"><span>★</span> {state.reviews.average??'—'}</div><small>{state.reviews.count} citizen reviews</small></div></section>
}
function AuthorityOverview({state,h}) {
  const inc=state.queue.incidents||[],active=inc.filter(r=>!h.done(r)),urgent=active.filter(r=>['P0','P1'].includes(r.priority)),shown=active.filter(r=>state.filter==='all'||state.filter==='urgent'&&['P0','P1'].includes(r.priority)||state.filter==='new'&&r.status==='registered'||state.filter==='in_progress'&&r.status==='in_progress');
  return <><OfficeBanner {...{state,h}}/><MetricGrid values={[['Open complaints',active.length,'In your service area'],['Needs attention',urgent.length,'Immediate or critical',true],['Citizen reports',active.reduce((n,r)=>n+(r.unique_reporter_count||0),0),'Across open complaints'],['Resolved',inc.filter(h.done).length,'Completed work']]}/>
    <SectionHeader title="Complaint queue" description="Most urgent cases appear first. Open a complaint to review the evidence and location."><span className="badge dark">{active.length} active</span></SectionHeader>
    <Filters active={state.filter} options={ [['all','All open'],['urgent','Urgent'],['new','New'],['in_progress','In progress']] }/>
    <RecordList records={shown} h={h} kind="civic" noTitle="No open complaints" noDescription="New reports routed to this demo office will appear here."/>
  </>
}
function KeyValue({ label, value }) {return <div className="keyval"><span>{label}</span><strong>{value??'—'}</strong></div>}
function Profile({state,h}) {
  const officer=state.me.role==='officer',name=h.accountName();
  return <><PageHeader title={officer?'Office profile':'Your profile'} description="Local demonstration account and access details."/><Grid kind="profile-grid"><Card><div className="office-info"><div className="office-seal">{h.initials(name)}</div><div><h2>{name}</h2><small>Fictional demo identity</small></div></div><div className="divider"/><KeyValue label="Role" value={h.title(state.me.role)}/><KeyValue label="Account" value={state.me.principal}/><KeyValue label="Jurisdiction" value={state.me.ward||(officer?'All department wards':'Demo account')}/>{officer&&<><KeyValue label="Employee number" value={'EMP-'+(state.me.ward||'HQ')+'-'+h.initials(name)}/><KeyValue label="Designation" value="Duty Officer"/></>}</Card><Card><h2>System configuration</h2><KeyValue label="Inference mode" value={h.title(state.config.llm_mode)}/><KeyValue label="AI keys" value="Server-side only"/><KeyValue label="Payments" value="Simulation"/><KeyValue label="Government routing" value="Fictional demo registry"/><div className="notice">This prototype uses demo role tokens, not production identity verification. No real government dispatch or money transfer.</div></Card></Grid></>
}
export function DashboardPage({state,h}) {
  if(state.me.role==='citizen'){
    if(state.tab==='home')return <CitizenOverview {...{state,h}}/>;
    if(state.tab==='history'){
      const items=state.items.filter(r=>state.filter==='all'||state.filter==='active'&&!h.done(r)||state.filter==='complete'&&h.done(r)||state.filter===r.kind);
      return <><PageHeader title="My requests" description="Check the progress of your reports and pickup bookings."/><Filters active={state.filter} options={ [['all','All'],['active','Active'],['complete','Completed'],['civic','Public'],['service','Personal']] }/><RecordList records={items} h={h} kind="citizen" noTitle="Nothing here yet" noDescription="Your applications will appear as soon as they are submitted."/></>
    }
  }else{
    if(state.tab==='queue')return <AuthorityOverview {...{state,h}}/>;
    const services=state.queue.services||[];
    if(state.tab==='services')return <><PageHeader title="Personal services" description="Arrange collection appointments, review quotes and track payment status."/><MetricGrid values={[['Requests',services.length,'All service requests'],['Awaiting contact',services.filter(r=>r.status==='quoted').length,'New requests'],['Scheduled',services.filter(r=>r.status==='scheduled').length,'Booked collection'],['Completed',services.filter(h.done).length,'Work completed']]}/><RecordList records={services} h={h} kind="service" noTitle="No personal requests" noDescription="New paid collection requests for this office appear here."/></>
    if(state.tab==='verification')return <><PageHeader title="Needs review" description="Check uncertain reports before a complaint is registered. No emergency services are dispatched in this demo."/><RecordList records={state.verification} h={h} kind="verification" noTitle="No verification cases" noDescription="Uncertain hazards are held here instead of being registered as confirmed emergencies."/></>
    if(state.tab==='resolved'){
      const inc=(state.queue.incidents||[]).filter(h.done),doneServices=services.filter(h.done);
      return <><PageHeader title="Completed work" description="Completed civic incidents and collection services in your jurisdiction."/><SectionHeader title="Civic complaints"><span className="badge good">{inc.length} resolved</span></SectionHeader><RecordList records={inc} h={h} kind="civic" noTitle="No resolved incidents" noDescription="Completed complaints will be listed here."/><SectionHeader title="Personal services"><span className="badge good">{doneServices.length} completed</span></SectionHeader><RecordList records={doneServices} h={h} kind="service" noTitle="No completed services" noDescription="Completed private collections will be listed here."/></>
    }
    if(state.tab==='ratings'){
      const r=state.reviews;
      return <><PageHeader title="Citizen reviews" description="See how citizens rated completed work. Each citizen has one review per request."/><MetricGrid values={[['Average rating',r.average??'—','Out of 5'],['Accumulated stars',r.total_stars,'Sum of citizen ratings'],['Reviews',r.count,'Unique completed reviews'],['Acknowledgements',r.acknowledgements,'Citizens acknowledged work']]}/><div className="review-stack">{r.reviews.length?r.reviews.map((x,i)=><article className="review-card" key={x.entity_id+'-'+i}><div className="stars">{h.starText(x.stars)}</div><strong>{x.entity_id}</strong><p>{x.review||'No written review'}</p><small>{h.dtime(x.timestamp)} · {x.acknowledged?'Work acknowledged':'Not acknowledged'}</small></article>):<Empty title="No reviews yet" description="After completion, citizens can rate and acknowledge your work."/ >}</div></>
    }
  }
  return <Profile {...{state,h}}/>
}
const boolAttrs=new Set(['hidden','disabled','required','multiple','checked','readonly','autofocus','open','selected','download','novalidate','formnovalidate']);
const attrNames={class:'className',for:'htmlFor',tabindex:'tabIndex',maxlength:'maxLength',minlength:'minLength',readonly:'readOnly',autofocus:'autoFocus',inputmode:'inputMode',autocomplete:'autoComplete',colspan:'colSpan',rowspan:'rowSpan',novalidate:'noValidate',formnovalidate:'formNoValidate',crossorigin:'crossOrigin',srcset:'srcSet',spellcheck:'spellCheck',contenteditable:'contentEditable',acceptcharset:'acceptCharset'};
const voidTags=new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
const gridClasses=['form-grid','form-row','modal-details','job-grid','area-layout','choice-grid','profile-grid','stats','evidence-stats','job-progress'];
function cssObject(node) {
  const result={};
  for(const name of Array.from(node.style)){
    const key=name.startsWith('--')?name:name.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase());
    result[key]=node.style.getPropertyValue(name).trim();
  }
  return result;
}
function elementFor(node,key){
  if(node.nodeType===3)return node.nodeValue;
  if(node.nodeType!==1)return null;
  const tag=node.tagName.toLowerCase();
  if(['script','iframe','object','embed'].includes(tag))return null;
  const props={key};
  for(const {name,value} of Array.from(node.attributes)){
    if(name.startsWith('on')||name==='selected')continue;
    if(name==='style'){props.style=cssObject(node);continue}
    if(name==='checked'){props.defaultChecked=true;continue}
    if(name==='value'&&['input','textarea','select'].includes(tag)){if(tag!=='input'||node.type!=='file')props.defaultValue=value;continue}
    // download is a string attribute unless it has no value.
    props[attrNames[name]||name]=boolAttrs.has(name)?(name==='download'&&value?value:true):value;
  }
  if(tag==='textarea'){props.defaultValue=node.value;return React.createElement(tag,props)}
  if(tag==='select'){props.defaultValue=node.multiple?Array.from(node.selectedOptions).map(x=>x.value):node.value}
  if(voidTags.has(tag))return React.createElement(tag,props);
  const children=Array.from(node.childNodes).map((n,i)=>elementFor(n,i));
  const cl=node.classList;
  if(cl.contains('card'))return <Card {...props} as={tag} className={props.className.replace(/\bcard\b/,'').trim()}>{children}</Card>;
  const grid=gridClasses.find(x=>cl.contains(x));
  if(grid)return <Grid {...props} as={tag} kind={grid} className={props.className.split(/\s+/).filter(x=>x!==grid).join(' ')}>{children}</Grid>;
  return React.createElement(tag,props,children);
}
export function WorkflowView({markup}) {
  // Internal fragments already sanitize user strings with E(). Parsing into
  // typed React elements also avoids dangerouslySetInnerHTML and inline handlers.
  const template=document.createElement('template');
  template.innerHTML=markup;
  return <>{Array.from(template.content.childNodes).map((node,i)=>elementFor(node,i))}</>
}
export function mountLogin(container,props) {commit(container,<Login {...props}/>)}
export function mountShell(container,props,body) {commit(container,<DashboardShell {...props}>{typeof body==='string'?<WorkflowView markup={body}/>:body}</DashboardShell>)}
export function nativePage(state,h) {return <DashboardPage {...{state,h}}/>}
export function mountModal(container,markup) {commit(container,<div className="modal-stack" data-react-modal="true"><WorkflowView markup={markup}/></div>)}
export function mountError(container,markup) {commit(container,<WorkflowView markup={markup}/>)}
