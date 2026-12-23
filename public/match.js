// Decides which jobs suit a person. Shared by the collector (Node), the website (browser) and the server (email alerts).
import { findSkills, SKILLS } from './skills.js';

// key | group | name | words in a job title that mean this profession
const ROLES = `frontend|software|Frontend development|front.?end|react(?! native)|vue|angular|javascript|typescript|ui (engineer|developer)|web (developer|engineer)
backend|software|Backend development|back.?end|php|laravel|django|python (developer|engineer)|java\\b|node\\.?js|ruby|rails|golang|\\bgo (developer|engineer)|\\.net|c#|rust|api (engineer|developer)|scala
fullstack|software|Software development|full.?stack|web (developer|engineer)|software (engineer|developer|architect)|programmer|application (developer|engineer)|solutions? architect|forward.deployed
mobile|software|Mobile apps|android|\\bios\\b|flutter|react native|mobile (app |application )?(developer|engineer)|swift
cms|software|WordPress and Shopify|wordpress|shopify|webflow|magento|woocommerce|drupal
game|software|Games|\\bgame\\b|\\bgames\\b|unity|unreal|gameplay
blockchain|software|Blockchain|blockchain|solidity|web3|smart contract|crypto
devops|infra|Cloud and DevOps|devops|\\bsre\\b|site reliability|cloud|infrastructure|platform engineer|kubernetes|systems? (admin\\w*|engineer)|linux|network (engineer|admin\\w*)|database admin\\w*
security|infra|Cybersecurity|(cyber|information|application|network|cloud|product|it) ?security|security (engineer|analyst|architect|consultant|operations|researcher|specialist)|penetration|\\bsoc\\b|infosec
qa|infra|Testing|\\bqa\\b|quality (assurance|engineer|analyst)|\\bsdet\\b|(software|manual|automation|game) test\\w*|test (engineer|automation|analyst)
itsupport|infra|IT support|it support|help ?desk|service desk|(technical|product|application|desktop|software) support|support engineer|it (specialist|technician|manager|administrator)
data|data|Data analysis|data (analyst|analytics|specialist)|analytics|business intelligence|\\bbi\\b|reporting analyst|insights analyst|statistic\\w*|research analyst
dataeng|data|Data engineering|data (engineer|architect|platform|warehouse)|\\betl\\b|analytics engineer|databricks|snowflake
ai|data|AI and data science|machine learning|\\bml\\b|\\bai\\b|\\bllms?\\b|data scien\\w*|deep learning|computer vision|prompt engineer|applied scientist|\\bnlp\\b
engineering|engineering|Civil, mechanical and electrical|civil|structural|mechanical|electrical|electronics|hardware|embedded|firmware|construction|geotechnical|\\bhvac\\b|\\bbim\\b|autocad|manufacturing|process engineer|chemical|aerospace|robotics|field engineer|estimator|surveyor|architectural|environmental
graphic|design|Graphic design|graphic|illustrat\\w*|brand design\\w*|visual design\\w*|creative (designer|director)|art director|packaging|presentation design\\w*|\\bartist\\b
uiux|design|UI and UX design|\\bux\\b|\\bui\\b|ui/ux|product design\\w*|web design\\w*|interaction design\\w*|user experience|user research\\w*
video|design|Video and animation|video|motion|animat\\w*|\\bvfx\\b|film|youtube|\\b3d\\b|podcast|audio
marketing|marketing|Marketing|marketing|marketer|growth|brand manager|demand gen\\w*|campaign|communications|public relations|\\bpr\\b|partnerships? marketing|event\\w*
seo|marketing|SEO|\\bseo\\b|search engine|link build\\w*
social|marketing|Social media|social media|community (manager|specialist|lead)|influencer|tiktok|instagram|content creator
ads|marketing|Paid advertising|\\bppc\\b|paid (media|search|social|ads)|google ads|media buy\\w*|performance market\\w*|facebook ads|advertising
writing|writing|Writing and editing|writer|copywrit\\w*|\\beditor\\b|editorial|content (writer|strateg\\w*|manager|specialist|marketer|marketing)|proofread\\w*|journalist|technical writ\\w*|ghostwrit\\w*|blog\\w*|author
translation|writing|Translation|translat\\w*|interpreter|locali[sz]ation|linguist|transcri\\w*|bilingual|subtitl\\w*
sales|sales|Sales|\\bsales\\b|account executive|\\bsdr\\b|\\bbdr\\b|business development|closer|appointment setter|lead gen\\w*|telemarket\\w*|cold call\\w*|territory|pre.?sales|solutions? (engineer|consultant)
success|sales|Account management|account manag\\w*|customer success|client (success|partner|services|relations\\w*)|key account|relationship manager|implementation|onboarding
support|support|Customer support|customer (support|service|care|experience|operations)|support (agent|representative|specialist|associate|analyst)|(chat|call cent\\w*|contact cent\\w*) ?(agent|specialist|representative|support)?|client support|member (services|support)|technical support|guest
admin|admin|Admin and assistance|virtual assistant|(executive|personal|administrative|office|remote|general|operations) assistant|admin(istrator|istrative)? (assistant|support|specialist|coordinator|officer)|administrator|data entry|receptionist|secretary|office manager|scheduler|\\bclerk\\b
operations|admin|Operations|operations|logistics|supply chain|procurement|purchasing|order (management|processing)|e.?commerce (manager|specialist|assistant)|amazon|coordinator|chief of staff
accounting|finance|Accounting|accountant|accounting|accounts (payable|receivable)|bookkeep\\w*|payroll|\\btax\\b|auditor|\\baudit\\b|controller|billing|invoic\\w*|\\bcpa\\b
finance|finance|Finance|financ\\w*|fp&a|treasury|investment|underwrit\\w*|actuar\\w*|\\bcredit\\b|\\brisk\\b|insurance|claims|loan|mortgage|pricing|quantitative|trader|trading
hr|people|HR and recruiting|recruit\\w*|talent|human resources|\\bhr\\b|people (operations|partner|ops)|sourcer|compensation|benefits
legal|people|Legal and compliance|legal|lawyer|attorney|counsel(?!or|ing)|paralegal|compliance|contracts? (manager|specialist|administrator)|regulatory|privacy
product|management|Product management|product (manager|owner|lead|management|director|analyst)|head of product|(director|vp),? (of )?product
project|management|Project management|project (manager|coordinator|management|lead|director)|program(me)? (manager|director|lead|coordinator)|scrum|agile coach|delivery (manager|lead)|\\bpmo\\b
bizanalyst|management|Business analysis|business (systems )?analyst|systems analyst|process (analyst|improvement)|management consultant|strategy|requirements|\\berp\\b|\\bsap\\b
teaching|teaching|Teaching and training|teacher|tutor|instructor|trainer|training|curriculum|professor|lecturer|instructional|e.?learning|academic|coach|faculty|education
health|health|Health|nurs\\w*|\\brn\\b|medical|clinical|therap\\w*|physician|health ?care|pharmac\\w*|doctor|counsell?or|psycholog\\w*|psychiatr\\w*|dentist|dental|patient|care manager|dietit\\w*|nutrition\\w*|veterinar\\w*|social worker`
  .split('\n').map(l => { const [key, group, name, ...words] = l.split('|'); return { key, group, name, re: new RegExp(`(?:^|[^a-z0-9])(?:${words.join('|')})(?![a-z0-9])`, 'i') }; });
// Only used when nothing above fits.
const LAST = [[['security'], /\b(cyber|pentest\w*|crowdstrike|threat|incident)\b/i], [['fullstack'], /\b(developer|software|engineering (manager|lead|director)|technical lead|programming|principal engineer|staff engineer|engineer, )\b/i], [['itsupport'], /\b(service engineer|technical (representative|specialist)|technician)\b/i], [['bizanalyst'], /\b(consultant|servicenow|netsuite|analyst|transformation)\b/i], [['success'], /\b(partner (manager|lead|success)|partnerships?|affiliate|client)\b/i], [['operations'], /\b(workforce|continuity|planning|assistant|concierge|travel)\b/i], [['marketing'], /\b(creative|media|content|brand)\b/i]];
const BROAD = new Set(['engineering', 'teaching', 'health', 'legal', 'translation']); // one name, many different jobs
export const GROUPS = { software: 'Software', infra: 'Cloud, security and IT', data: 'Data and AI', engineering: 'Engineering', design: 'Design and video', marketing: 'Marketing', writing: 'Writing', sales: 'Sales', support: 'Customer support', admin: 'Admin and operations', finance: 'Finance', people: 'HR and legal', management: 'Product and projects', teaching: 'Teaching', health: 'Health', other: 'Other' };
export const ROLE_NAMES = ROLES.map(r => r.name);
const NEAR = `frontend fullstack .8,backend fullstack .85,frontend cms .6,backend cms .45,frontend uiux .4,mobile frontend .4,mobile fullstack .5,game fullstack .4,blockchain backend .5,blockchain fullstack .5,devops backend .35,devops security .5,devops itsupport .5,qa itsupport .3,itsupport support .55,data dataeng .55,data ai .55,dataeng ai .55,dataeng backend .45,data bizanalyst .6,data finance .35,ai backend .35,graphic uiux .55,graphic video .5,graphic social .3,marketing seo .75,marketing social .75,marketing ads .75,marketing writing .45,seo writing .5,seo ads .5,social writing .45,social ads .45,sales success .6,success support .6,sales support .3,support admin .5,admin operations .65,admin accounting .25,operations project .45,accounting finance .65,hr admin .35,product project .55,project bizanalyst .5,product bizanalyst .5,uiux product .3,teaching writing .25,translation writing .4,legal finance .25`
  .split(',').reduce((m, l) => { const [a, b, v] = l.split(' '); (m[a] ??= {})[b] = (m[b] ??= {})[a] = Number(v); return m; }, {});

// The professions a title or a wanted role belongs to, most specific first.
export function rolesOf(title) { const t = title.replace(/\([^)]*\)/g, ' ').replace(/ - .*$/, m => m.length > 40 ? ' ' : m); let r = ROLES.filter(x => x.re.test(t)); if (!r.length) r = ROLES.filter(x => x.re.test(title)); return r.length ? r.slice(0, 4).map(x => x.key) : (LAST.find(x => x[1].test(title)) ?? [[]])[0]; }
export const groupOf = key => ROLES.find(r => r.key === key)?.group ?? 'other';
export const nameOf = key => ROLES.find(r => r.key === key)?.name ?? 'Other';

// 0 trainee, 1 middle, 2 senior or lead, 3 director and above
export const levelOf = t => /\b(chief|c[etfom]o|head of|director|vp|vice president|president|partner)\b/i.test(t) ? 3 : /\b(senior|sr|lead|principal|staff|manager|expert|iii|iv)\b/i.test(t) ? 2 : /\b(junior|jr|intern(ship)?|entry.level|graduate|trainee|apprentice)\b/i.test(t) ? 0 : 1;
export function personLevel(role, cv) { if (levelOf(role) !== 1) return levelOf(role); const y = Math.max(-1, ...[...cv.matchAll(/(\d{1,2})\s*\+?\s*(?:-\s*\d+\s*)?(?:years?|yrs?)\b/gi)].map(m => Number(m[1])).filter(n => n < 45)); return y >= 6 ? 2 : (y >= 0 && y < 2) || /\b(fresh graduate|entry.level|intern(ship)?|final.year student)\b/i.test(cv) ? 0 : 1; }

// ---------- countries ----------
const AREAS = {
  'south asia': 'pakistan india bangladesh nepal sri_lanka maldives bhutan afghanistan',
  'southeast asia': 'philippines indonesia vietnam malaysia singapore thailand cambodia myanmar',
  'middle east': 'uae saudi_arabia qatar kuwait bahrain oman jordan egypt israel turkey lebanon iraq',
  africa: 'nigeria kenya south_africa ghana egypt morocco ethiopia tunisia uganda tanzania rwanda algeria',
  europe: 'uk ireland germany france spain portugal italy netherlands belgium poland romania sweden norway denmark finland austria switzerland greece czechia hungary bulgaria ukraine croatia serbia slovakia slovenia estonia latvia lithuania cyprus malta',
  'latin america': 'brazil argentina mexico colombia chile peru uruguay ecuador costa_rica bolivia paraguay venezuela guatemala',
  'north america': 'usa canada mexico', oceania: 'australia new_zealand',
};
AREAS.apac = `${AREAS['south asia']} ${AREAS['southeast asia']} japan china south_korea taiwan hong_kong australia new_zealand`; AREAS.asia = AREAS['asia pacific'] = AREAS['asia-pacific'] = AREAS.apac; AREAS['western asia'] = AREAS.mena = AREAS['middle east']; AREAS.emea = `${AREAS.europe} ${AREAS['middle east']} ${AREAS.africa}`; AREAS.eu = AREAS.europe; AREAS.latam = AREAS['south america'] = AREAS['latin america']; AREAS.americas = `${AREAS['north america']} ${AREAS['latin america']}`;
const ALIAS = { 'united states of america': 'usa', 'united states': 'usa', 'u.s.a.': 'usa', 'u.s.': 'usa', us: 'usa', america: 'usa', 'united kingdom': 'uk', 'great britain': 'uk', england: 'uk', scotland: 'uk', wales: 'uk', gb: 'uk', 'united arab emirates': 'uae', 'u.a.e.': 'uae', dubai: 'uae', ksa: 'saudi arabia', 'czech republic': 'czechia', holland: 'netherlands', 'the netherlands': 'netherlands', 'türkiye': 'turkey', korea: 'south korea', pk: 'pakistan', 'viet nam': 'vietnam' };
const country = p => { const h = p.trim().toLowerCase(); return (ALIAS[h] ?? h).replace(/ /g, '_'); };
// true: they say yes. false: they name other places. null: the listing doesn't say.
export function canApply(location, place) {
  if (!place?.trim()) return null; const home = country(place), where = location.toLowerCase();
  if (/not stated/.test(where)) return null; if (/worldwide|anywhere|global/.test(where)) return true;
  return where.split(/[,;/|]|\band\b/).map(s => s.replace(/\(.*?\)|\bonly\b|\bremote\b/g, ' ').trim()).filter(Boolean).some(s => country(s) === home || ` ${AREAS[s] ?? ''} `.includes(` ${home} `) || (home.length > 4 && s.includes(home.replace(/_/g, ' '))));
}

// ---------- ranking ----------
const STOP = new Set('a an and the of for in to with at or on by from remote senior junior lead staff principal head manager specialist engineer developer analyst assistant consultant associate coordinator officer executive expert director i ii iii full part time job work role freelance contract worldwide global based level mid jr sr'.split(' '));
const words = s => [...new Set((s.toLowerCase().match(/[a-z0-9+#.]+/g) ?? []).map(w => w.replace(/^\.+|\.+$/g, '')).filter(w => w.length > 1 && !STOP.has(w)))];
const LANG = /\b(Japanese|Korean|German|French|Spanish|Portuguese|Italian|Dutch|Mandarin|Chinese|Cantonese|Arabic|Turkish|Polish|Russian|Hebrew|Thai|Vietnamese|Indonesian|Hindi|Swedish|Danish|Norwegian|Finnish|Czech)\b/i;

export function person({ role = '', place = '', cv = '' }) { return { role, place, roles: rolesOf(role), words: words(role), skills: findSkills(`${role}. ${cv}`), level: personLevel(role, cv), speaks: [...new Set((cv.match(new RegExp(LANG.source, 'gi')) ?? []).map(l => l.toLowerCase()))] }; }

// A quick first look, so the server only compares jobs from the same or a nearby profession.
export const near = (me, j) => !me.roles.length || (j.roles ?? []).some(b => me.roles.some(a => a === b || NEAR[a]?.[b] >= .4));
// Every job, best first. `show` marks the ones that are really worth a look; the rest stay in the background.
export function rank(me, jobs) {
  const N = jobs.length, df = {}; jobs.forEach(j => j.skills.forEach(s => { df[s] = (df[s] ?? 0) + 1; })); const mine = new Set(me.skills), weight = s => Math.log(1 + N / (df[s] ?? 1));
  return jobs.map(j => {
    let role = 0; me.roles.forEach((a, i) => (j.roles ?? []).forEach((b, k) => { role = Math.max(role, (a === b ? 1 : NEAR[a]?.[b] ?? (groupOf(a) === groupOf(b) ? .2 : 0)) * (i ? .9 : 1) * (!k ? 1 : groupOf(b) === groupOf(j.roles[0]) ? .92 : .62)); }));
    const title = words(j.title), hit = me.words.length ? me.words.filter(w => title.some(t => t === w || (w.length > 4 && t.startsWith(w.slice(0, -1))))).length / me.words.length : 0; if (!hit && me.words.length && BROAD.has(me.roles[0])) role *= .5; role = me.roles.length ? Math.min(1, role * .9 + hit * .15) : hit;
    const sum = a => a.reduce((t, s) => t + weight(s), 0), by = (a, b) => weight(b) - weight(a), have = j.skills.filter(s => mine.has(s)).sort(by), miss = j.skills.filter(s => !mine.has(s)).sort(by), skill = sum(have) / (sum(j.skills) + 3);
    const open = canApply(j.location, me.place), up = (j.level ?? 1) - me.level, lang = j.title.match(LANG)?.[0], speaks = !lang || me.speaks.includes(lang.toLowerCase());
    const fit = (.62 * role + .38 * Math.min(1, skill * 1.7)) * (open === false ? .45 : open === null && me.place ? .93 : 1) * (up >= 2 ? .72 : up === 1 ? .9 : up < 0 ? .8 : 1) * (speaks ? 1 : .35);
    const warn = [open === false && `Hires in ${j.location.length > 50 ? 'other countries' : j.location}, not ${me.place.trim()}`, !speaks && `Asks for ${lang}, which your CV doesn't mention`, up >= 1 && me.level < 2 && ['', 'A level above your experience', 'Well above your experience', 'Well above your experience'][up], j.level === 0 && me.level > 0 && 'An internship or trainee job, below your experience', open === null && me.place && 'The listing doesn\'t say where it hires'].filter(Boolean);
    return { ...j, have, miss, warn, open, fit, show: open !== false && fit >= .4 && (role >= .4 || (role >= .18 && have.length >= 4)) };
  }).sort((a, b) => b.fit - a.fit);
}
export const verdict = fit => fit >= .72 ? 'Strong match' : fit >= .56 ? 'Good match' : 'Worth a look';
export { findSkills, SKILLS };
// Which of the small text files holds a job's description.
export const partOf = (id, parts) => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % parts; };
