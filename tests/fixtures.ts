export const RESUME = `section,key,value
profile,name,Bhavya
profile,title,"Full-Stack Developer"
experience,"Associate Developer, Acme","Built NestJS APIs, Prisma schemas"
skills,languages,"TypeScript, Python"
`;
export const TAILORED = `section,key,value
profile,name,Bhavya
profile,title,"Full-Stack Developer (Node.js / NestJS)"
experience,"Associate Developer, Acme","Built NestJS APIs and Prisma schemas for a TypeScript backend"
skills,languages,"TypeScript, Python"
`;
export const modelReply = (csv = TAILORED) =>
  `<csv>\n${csv}</csv>\n<changes>\n- Retitled profile for Node.js role\n- Emphasised NestJS\n</changes>`;
export const JOB_TEXT =
  "We are hiring a Backend Engineer to build Node.js and NestJS services with TypeScript and PostgreSQL. You will design APIs, own reliability, and work with Prisma. 2+ years experience.";
export const JOB_HTML = `<html><head><title>Backend Engineer</title></head><body><nav>menu</nav><h1>Backend Engineer</h1><p>${JOB_TEXT}</p><ul><li>REST &amp; GraphQL</li><li>CI/CD</li></ul><script>evil()</script></body></html>`;
export const publicResolver = async () => ["93.184.216.34"];
