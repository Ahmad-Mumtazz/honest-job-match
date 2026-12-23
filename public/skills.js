// Shared by the collector (Node) and the page (browser), so both read skills the same way.
// "a|b" = alternative spellings. A leading "=" means case-sensitive (Excel the app, not "excel at").
const LIST = `JavaScript|js:TypeScript|ts:Python:Java:C#|\\.net|dotnet:C++:=PHP:Ruby|rails:Golang|=Go developer:=Rust:=Swift|iOS:Kotlin:Android
React|react\\.js|reactjs:React Native:Vue|vue\\.js|vuejs:Angular:Svelte:Next.js|nextjs:Node.js|nodejs|node:Django:Flask:FastAPI:Laravel:Spring Boot:WordPress:Shopify:Webflow
HTML|html5:CSS|css3:Tailwind:GraphQL:REST API|rest apis|restful:SQL:PostgreSQL|postgres:MySQL:MongoDB:Redis:Snowflake:dbt:=Spark|pyspark:Airflow:Kafka
AWS|amazon web services:Azure:GCP|google cloud:Docker:Kubernetes|k8s:Terraform:Linux:CI/CD:Git|github|gitlab:DevOps:Cybersecurity|information security|infosec:Networking
Machine Learning:Deep Learning:LLM|llms|generative ai|genai:NLP:PyTorch:TensorFlow:Pandas:Data Analysis|data analytics|data analyst:Data Engineering|data engineer:Statistics:Tableau:Power BI|powerbi:=Excel:Google Sheets
Automation:n8n:Zapier:QA|quality assurance|software testing:Selenium|playwright|cypress
Figma:UI/UX|ux|ui design|user experience:Photoshop:Illustrator:Graphic Design|graphic designer:Video Editing|video editor:Motion Graphics|after effects:Branding
SEO:Google Ads|ppc|paid search:Social Media:Content Writing|content writer|copywriting|copywriter:Technical Writing|technical writer:Email Marketing:Google Analytics|ga4:HubSpot:Salesforce:CRM:Digital Marketing:Product Marketing
Sales:Lead Generation:Cold Calling|outbound:Account Management|account manager:Business Development:Customer Support|customer service:Customer Success:Zendesk
Project Management|project manager:Product Management|product manager:Agile|scrum:Jira:Notion:Operations:Data Entry:Virtual Assistant:Administrative|administration
Accounting|accountant:Bookkeeping|bookkeeper:QuickBooks:Payroll:Financial Analysis|financial analyst|financial modeling:Recruiting|recruiter|talent acquisition:=HR|human resources:Legal|paralegal|attorney:Compliance
Tax|taxation:Auditing|audit:Xero:SAP:Microsoft Office|ms office:Scheduling|calendar management:Invoicing|accounts payable|accounts receivable
AutoCAD:Revit:SolidWorks:Construction:Structural Design|structural engineering:Procurement:Supply Chain|logistics:Quality Control
Canva:Community Management|community manager:Copy Editing|proofreading|proofreader:Klaviyo|mailchimp:Amazon|amazon fba:E-commerce|ecommerce:Etsy:Chatbots|live chat:Slack
Teaching|teacher|tutor|tutoring:Translation|translator:Healthcare|clinical:Nursing|nurse:English:Spanish:German:French:Arabic:Portuguese`;

const esc = s => (s.includes('\\') ? s : s.replace(/[.+*?^$()[\]{}]/g, '\\$&'));
const wrap = (alts, flags) => new RegExp(`(?<![\\w.+#])(?:${alts.map(esc).join('|')})(?![\\w+#])`, flags);

export const SKILLS = LIST.split(/[:\n]/).map(entry => {
  const alts = entry.split('|');
  const strict = alts.filter(a => a[0] === '=').map(a => a.slice(1));
  const loose = alts.filter(a => a[0] !== '=');
  const tests = [];
  if (strict.length) tests.push(wrap(strict, ''));
  if (loose.length) tests.push(wrap(loose, 'i'));
  return { name: alts[0].replace(/^=/, ''), tests };
});

export const findSkills = text => SKILLS.filter(s => s.tests.some(t => t.test(text))).map(s => s.name);
