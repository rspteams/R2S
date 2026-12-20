// Content for the public website. Programme details come from the R²S CRT presentation and PRD.
export const SITE = {
  name: "R²S Careers",
  tagline: "Learn • Grow • Achieve",
  phones: ["+91 73863 72008", "+91 83743 23489", "+91 94939 67991"],
  whatsapp: "917386372008",
  emails: ["info@r2scareers.com", "tharakprince90@gmail.com", "princerajs1729@gmail.com"],
  address: "1-129/A, Lalitha Avinash Towers, Sajjapuram, Tanuku – 534211, Andhra Pradesh",
};

export type Program = { name: string; summary: string; stack: string; role?: string };

export type Category = {
  slug: string;
  name: string;
  short: string;
  icon: "languages" | "code" | "chart" | "cpu" | "briefcase" | "palette";
  intro: string;
  programs: Program[];
  levels?: { name: string; duration: string; fee: string }[];
};

export const CATEGORIES: Category[] = [
  {
    slug: "german-language",
    name: "German Language",
    short: "German Language",
    icon: "languages",
    intro:
      "German language training from A1 to B2 for nurses and healthcare professionals preparing to work in Germany, with Goethe / TELC examination preparation.",
    programs: [
      { name: "A1 – B1", summary: "Build everyday speaking, listening, reading and writing step by step.", stack: "A1, A2, B1" },
      { name: "B2.1 – B2.2", summary: "Professional-level German for the workplace.", stack: "B2.1, B2.2" },
      { name: "Goethe / TELC exam preparation", summary: "Focused practice for the certification examination.", stack: "Goethe, TELC" },
    ],
    levels: [
      { name: "A1", duration: "1.5–2 months", fee: "₹18,880" },
      { name: "A2", duration: "1.5–2 months", fee: "₹18,880" },
      { name: "B1", duration: "1.5–2 months", fee: "₹18,880" },
      { name: "B2.1", duration: "1.5–2 months", fee: "₹21,240" },
      { name: "B2.2", duration: "1.5–2 months", fee: "₹21,240" },
      { name: "Goethe / TELC", duration: "Flexible", fee: "₹21,000–₹25,000" },
    ],
  },
  {
    slug: "full-stack-development",
    name: "Full Stack Development",
    short: "Full Stack",
    icon: "code",
    intro: "Learn to build complete web applications, front end to back end, with a production capstone project.",
    programs: [
      { name: "Python Full Stack", summary: "Web applications with Python frameworks.", stack: "Python, Django, Flask, HTML/CSS/JS, MySQL", role: "Python Developer" },
      { name: "Java Full Stack", summary: "Enterprise Java development.", stack: "Java, Spring Boot, HTML/CSS/JS, React/Angular", role: "Java Software Engineer" },
      { name: "MERN & MEAN Stack", summary: "Modern JavaScript web development.", stack: "MongoDB, Express.js, React/Angular, Node.js", role: "Full Stack Engineer" },
    ],
  },
  {
    slug: "data-science-analytics",
    name: "Data Science & Analytics",
    short: "Data Science",
    icon: "chart",
    intro: "Work with real data: clean it, analyse it and present it in dashboards that drive decisions.",
    programs: [
      { name: "Data Analyst & Data Science", summary: "From statistics to insight.", stack: "Python, SQL, Advanced Excel, Statistics, Power BI", role: "Data Analyst / Scientist" },
      { name: "Business Analytics", summary: "Automated business reporting.", stack: "Excel, SQL, Power BI, Python" },
      { name: "Power BI & Tableau", summary: "Data modeling and interactive dashboards.", stack: "Data cleaning pipelines, data modeling, dashboards" },
    ],
  },
  {
    slug: "ai-machine-learning",
    name: "AI & Machine Learning",
    short: "AI & ML",
    icon: "cpu",
    intro: "Understand and build intelligent systems, from classic machine learning to generative AI.",
    programs: [
      { name: "AI & Machine Learning", summary: "Intelligent systems, end to end.", stack: "ML Algorithms, Deep Learning, NLP, Generative AI", role: "AI / ML Specialist" },
    ],
  },
  {
    slug: "business-finance-tech",
    name: "Business & Finance Technology",
    short: "Business Tech",
    icon: "briefcase",
    intro: "Office and business technology courses delivering financial, operational and marketing expertise.",
    programs: [
      { name: "SAP FICO", summary: "SAP Finance and Controlling.", stack: "SAP Finance, Controlling, business processes, financial reporting" },
      { name: "Tally with GST", summary: "Corporate accounting and invoicing.", stack: "Tally Prime, GST filing, accounting, invoicing" },
      { name: "Digital Marketing", summary: "Marketing for the web.", stack: "SEO, Google Ads, social media strategy, web analytics" },
      { name: "Office Automation", summary: "Computer applications for the office.", stack: "MS Word, Advanced Excel, PowerPoint, email" },
    ],
  },
  {
    slug: "graphic-design",
    name: "Graphic Design & Creative Technology",
    short: "Graphic Design",
    icon: "palette",
    intro: "Design for print, branding and social media with industry-standard creative tools.",
    programs: [
      { name: "Graphic Design & Editing", summary: "Creative design and media editing.", stack: "Photoshop, CorelDRAW, PageMaker, social media design", role: "Graphic / Media Designer" },
    ],
  },
];

export const HIGHLIGHTS = [
  { title: "Live Interactive Classes", text: "Daily virtual sessions with tool demos and doubt clearance." },
  { title: "Hands-On Practice", text: "Practical learning on the software used in industry." },
  { title: "Real-Time Industry Projects", text: "Capstone projects built under active mentorship." },
  { title: "Recognised Certification", text: "APSCHE & AICTE approved internship certificates." },
  { title: "Placement Assistance", text: "Resume reviews, interview preparation and referral drives." },
];

export const ROADMAP = [
  { phase: "Month 1", title: "Foundation", text: "Tool installation, core syntax, environment setup and baseline assignments." },
  { phase: "Month 2", title: "Advanced Tech", text: "Framework architectures, database management and hands-on case studies." },
  { phase: "Month 3", title: "Live Projects", text: "End-to-end real-time capstone project development under mentor supervision." },
  { phase: "Month 4", title: "Placement", text: "Project evaluation, APSCHE/AICTE certification and interview preparation." },
];
