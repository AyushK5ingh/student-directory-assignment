/**
 * Seeds 10 clearly-labelled SAMPLE profiles (fictional students) + an optional demo login.
 * Idempotent: re-running updates the same rows.  Run: npx prisma db seed
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

type Seed = {
  slug: string;
  name: string;
  headline: string;
  bio: string;
  school: string;
  grade: number;
  city: string;
  subjects: string[];
  skills: string[];
  research: { title: string; summary: string; mentor: string | null; year: number | null; url: string | null }[];
  projects: { title: string; summary: string; tech: string[]; url: string | null }[];
  links: { label: string; url: string }[];
  isResearcher: boolean;
};

const SEEDS: Seed[] = [
  {
    slug: "aarav-mehta",
    name: "Aarav Mehta",
    headline: "Grade 11 student modelling how urban heat islands change monsoon rainfall in Bengaluru",
    bio: "Aarav studies how city surfaces change local weather. In his Buildemics programme he combined 20 years of IMD rainfall records with satellite land-surface temperature to compare built-up and green wards.",
    school: "Lakeview Public School",
    grade: 11,
    city: "Bengaluru",
    subjects: ["Climate Science", "Geography", "Data Science"],
    skills: ["Python", "Pandas", "Google Earth Engine", "Data Visualisation", "Scientific Writing"],
    research: [
      {
        title: "Urban heat islands and monsoon rainfall intensity in Bengaluru",
        summary: "Found that wards with under 10% tree cover saw 18% more extreme-rainfall days between 2004 and 2023; wrote it up as a 12-page paper.",
        mentor: "PhD mentor, Atmospheric Sciences",
        year: 2026,
        url: null,
      },
    ],
    projects: [
      { title: "Ward heat map", summary: "Interactive map of land-surface temperature for 198 city wards.", tech: ["Python", "Folium"], url: null },
    ],
    links: [],
    isResearcher: true,
  },
  {
    slug: "diya-raghavan",
    name: "Diya Raghavan",
    headline: "Grade 12 researcher using machine learning to detect diabetic retinopathy on low-cost phone images",
    bio: "Diya builds medical AI for low-resource settings. Her Buildemics project tested whether models trained on clinic images still work on photos taken through a phone adapter.",
    school: "Northfield Senior Secondary School",
    grade: 12,
    city: "New Delhi",
    subjects: ["Computer Science", "Biology", "Medicine"],
    skills: ["Python", "PyTorch", "Computer Vision", "Machine Learning", "Statistics"],
    research: [
      {
        title: "Robustness of retinopathy classifiers to smartphone fundus images",
        summary: "Showed accuracy drops from 91% to 74% on phone images and recovered most of it with targeted augmentation.",
        mentor: "PhD mentor, Biomedical Engineering",
        year: 2026,
        url: null,
      },
    ],
    projects: [
      { title: "EyeCheck prototype", summary: "Android demo app that runs the compressed model on-device.", tech: ["Kotlin", "TensorFlow Lite"], url: null },
    ],
    links: [],
    isResearcher: true,
  },
  {
    slug: "kabir-singh",
    name: "Kabir Singh",
    headline: "Grade 10 student researching microplastics in urban lakes",
    bio: "Kabir samples and counts microplastics in city lakes. With his mentor he designed a low-cost filtration and staining method that school labs can repeat.",
    school: "Riverside Academy",
    grade: 10,
    city: "Gurugram",
    subjects: ["Environmental Science", "Chemistry"],
    skills: ["Field Sampling", "Microscopy", "Lab Safety", "Excel", "Science Communication"],
    research: [
      {
        title: "Microplastic concentration across three urban lakes",
        summary: "Collected 45 samples and found fibres made up 70% of particles, pointing to laundry wastewater as a likely source.",
        mentor: "PhD mentor, Environmental Engineering",
        year: 2025,
        url: null,
      },
    ],
    projects: [],
    links: [],
    isResearcher: true,
  },
  {
    slug: "ananya-iyer",
    name: "Ananya Iyer",
    headline: "Grade 12 student studying how sleep affects memory in teenagers",
    bio: "Ananya is interested in cognitive neuroscience. She ran a two-week study with 60 classmates comparing sleep logs with word-recall scores.",
    school: "Bayview Higher Secondary School",
    grade: 12,
    city: "Chennai",
    subjects: ["Neuroscience", "Psychology", "Statistics"],
    skills: ["Experimental Design", "R", "Survey Design", "Statistics", "Academic Writing"],
    research: [
      {
        title: "Sleep duration and next-day recall in adolescents",
        summary: "Students sleeping under 7 hours recalled 22% fewer words; presented at a regional science symposium.",
        mentor: "PhD mentor, Cognitive Neuroscience",
        year: 2026,
        url: null,
      },
    ],
    projects: [{ title: "SleepLog", summary: "A simple web form and dashboard used to collect study data.", tech: ["Google Forms", "R Shiny"], url: null }],
    links: [],
    isResearcher: true,
  },
  {
    slug: "rohan-das",
    name: "Rohan Das",
    headline: "Grade 11 robotics builder making a low-cost robotic arm for school labs",
    bio: "Rohan builds robots from affordable parts. His 3D-printed arm costs under ₹6,000 and can pick and sort test tubes.",
    school: "Eastgate Collegiate School",
    grade: 11,
    city: "Kolkata",
    subjects: ["Engineering", "Physics"],
    skills: ["Arduino", "C++", "CAD", "3D Printing", "Electronics"],
    research: [],
    projects: [
      { title: "LabArm", summary: "Four-axis robotic arm with computer-vision colour sorting.", tech: ["Arduino", "OpenCV", "Fusion 360"], url: null },
      { title: "Line-follower team", summary: "Captained the school team to a state robotics final.", tech: ["C++"], url: null },
    ],
    links: [],
    isResearcher: false,
  },
  {
    slug: "meera-nair",
    name: "Meera Nair",
    headline: "Grade 10 student exploring the economics of street-food vendors after UPI adoption",
    bio: "Meera interviews small vendors to understand how digital payments changed their income and record-keeping.",
    school: "Coastline Vidyalaya",
    grade: 10,
    city: "Kochi",
    subjects: ["Economics", "Sociology"],
    skills: ["Interviewing", "Survey Design", "Excel", "Report Writing"],
    research: [],
    projects: [
      { title: "UPI and the street economy", summary: "Interviewed 35 vendors; most reported more sales but new worries about transaction fees.", tech: ["Excel"], url: null },
    ],
    links: [],
    isResearcher: false,
  },
  {
    slug: "ishaan-kapoor",
    name: "Ishaan Kapoor",
    headline: "Grade 12 student building a carbon-footprint tracker for school canteens",
    bio: "Ishaan works on practical climate tools. His tracker estimates emissions from canteen menus and suggests lower-carbon swaps.",
    school: "Harbour International School",
    grade: 12,
    city: "Mumbai",
    subjects: ["Computer Science", "Environmental Science"],
    skills: ["TypeScript", "React", "Next.js", "Life-cycle Assessment", "UI Design"],
    research: [],
    projects: [
      { title: "CanteenCarbon", summary: "Web app estimating the carbon footprint of daily menus; adopted by two schools.", tech: ["Next.js", "Postgres"], url: null },
    ],
    links: [],
    isResearcher: false,
  },
  {
    slug: "sara-khan",
    name: "Sara Khan",
    headline: "Grade 11 student investigating antibacterial properties of neem and turmeric extracts",
    bio: "Sara is a chemistry and biology student who tests traditional remedies with standard microbiology methods.",
    school: "Deccan Heights School",
    grade: 11,
    city: "Hyderabad",
    subjects: ["Biology", "Chemistry"],
    skills: ["Microbiology", "Disk Diffusion Assays", "Lab Notebook", "Data Analysis"],
    research: [],
    projects: [
      { title: "Plant extracts vs E. coli", summary: "Compared zones of inhibition for four extracts; neem showed the strongest effect.", tech: ["Lab methods"], url: null },
    ],
    links: [],
    isResearcher: false,
  },
  {
    slug: "vihaan-reddy",
    name: "Vihaan Reddy",
    headline: "Grade 9 maths enthusiast exploring patterns in prime gaps",
    bio: "Vihaan loves number theory and writes small programs to test conjectures about primes.",
    school: "Granite Hill School",
    grade: 9,
    city: "Hyderabad",
    subjects: ["Mathematics", "Computer Science"],
    skills: ["Python", "Number Theory", "LaTeX", "Problem Solving"],
    research: [],
    projects: [
      { title: "Prime gap explorer", summary: "Computed gaps for primes up to 10 million and visualised how often each gap appears.", tech: ["Python", "Matplotlib"], url: null },
    ],
    links: [],
    isResearcher: false,
  },
  {
    slug: "tara-menon",
    name: "Tara Menon",
    headline: "Grade 12 student mapping air-quality exposure on school commutes",
    bio: "Tara combines low-cost sensors and GPS to show how much pollution students breathe on the way to school.",
    school: "Silver Oak School",
    grade: 12,
    city: "Bengaluru",
    subjects: ["Public Health", "Environmental Science", "Data Science"],
    skills: ["IoT Sensors", "Python", "GIS", "Data Visualisation"],
    research: [],
    projects: [
      { title: "CommuteAir", summary: "Wearable PM2.5 logger; found auto-rickshaw commutes had 2.4× the exposure of school-bus routes.", tech: ["ESP32", "Python", "QGIS"], url: null },
    ],
    links: [],
    isResearcher: false,
  },
];

const tagsOf = (s: Seed) => [...new Set([...s.subjects, ...s.skills].map((t) => t.toLowerCase()))];
const textOf = (s: Seed) =>
  [
    s.name,
    s.headline,
    s.bio,
    `Subjects: ${s.subjects.join(", ")}`,
    `Skills: ${s.skills.join(", ")}`,
    ...s.research.map((r) => `Research: ${r.title}. ${r.summary}`),
    ...s.projects.map((r) => `Project: ${r.title}. ${r.summary} ${r.tech.join(", ")}`),
  ].join("\n");

async function embedAll(texts: string[]) {
  if (!process.env.VOYAGE_API_KEY) return null;
  const res = await fetch("https://api.voyageai.com/v1/embeddings", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.VOYAGE_API_KEY}` },
    body: JSON.stringify({
      input: texts,
      model: process.env.VOYAGE_MODEL ?? "voyage-3.5-lite",
      input_type: "document",
      output_dimension: 1024,
    }),
  });
  if (!res.ok) {
    console.warn("Voyage embeddings failed, semantic search will fall back to keywords:", res.status, await res.text());
    return null;
  }
  const json = (await res.json()) as { data: { embedding: number[]; index: number }[] };
  return json.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
}

async function main() {
  const now = Date.now();
  for (const [i, s] of SEEDS.entries()) {
    const data = {
      name: s.name,
      headline: s.headline,
      bio: s.bio,
      school: s.school,
      grade: s.grade,
      city: s.city,
      subjects: s.subjects,
      skills: s.skills,
      tags: tagsOf(s),
      research: s.research,
      projects: s.projects,
      links: s.links,
      searchText: textOf(s),
      isResearcher: s.isResearcher,
      isSample: true,
      consentPublic: true,
      consentAt: new Date(),
      status: "PUBLISHED" as const,
      privacy: { showSchool: true, showGrade: true, showCity: true, showEmail: false },
      publishedAt: new Date(now - i * 3600_000),
    };
    await db.profile.upsert({ where: { slug: s.slug }, update: data, create: { slug: s.slug, ...data } });
  }
  console.log(`Seeded ${SEEDS.length} sample profiles.`);

  const vecs = await embedAll(SEEDS.map(textOf));
  if (vecs) {
    for (const [i, s] of SEEDS.entries()) {
      await db.$executeRaw`UPDATE "Profile" SET embedding = ${`[${vecs[i].join(",")}]`}::vector WHERE slug = ${s.slug}`;
    }
    console.log("Stored embeddings for semantic search.");
  } else {
    console.log("VOYAGE_API_KEY not set: skipped embeddings (keyword search still works).");
  }

  if (process.env.DEMO_EMAIL && process.env.DEMO_PASSWORD) {
    const email = process.env.DEMO_EMAIL.toLowerCase();
    await db.user.upsert({
      where: { email },
      update: { passwordHash: await bcrypt.hash(process.env.DEMO_PASSWORD, 10) },
      create: { email, name: "Demo Student", passwordHash: await bcrypt.hash(process.env.DEMO_PASSWORD, 10) },
    });
    console.log(`Demo login ready: ${email}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
