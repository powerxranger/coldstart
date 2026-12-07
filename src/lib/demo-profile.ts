import type { ProfileData } from "./types";

export const DEMO_SESSION_KEY = "demo";

export const demoProfile: ProfileData = {
  name: "Krish Aggarwal",
  email: "aggarwalkrish28@gmail.com",
  headline: "Full-stack + AI engineer · DTU IT '26",
  location: "Delhi, India",
  hometown: "Delhi",
  summary:
    "I build AI products end to end: RAG, agents, and fast web apps. Most recently at Researchspace, where I shipped citation-backed answers and a paper-to-podcast pipeline for a platform searching 200M+ papers.",
  links: {
    portfolio: "https://krish-portfolio-sepia-tau.vercel.app/",
    linkedin: "https://www.linkedin.com/in/krish-aggarwal-dtu",
    github: "https://github.com/powerxranger",
    leetcode: "https://leetcode.com/u/powerxranger08/",
  },
  education: [
    "Delhi Technological University (DTU) · B.Tech Information Technology · 2022–2026",
  ],
  experiences: [
    {
      company: "Researchspace",
      role: "Software Engineering Intern",
      period: "May 2026 – Aug 2026",
      location: "Bengaluru (Remote)",
      bullets: [
        "Built citation and podcast features for an AI research platform searching 200M+ papers.",
        "Implemented inline and end-of-answer citations with ~92% citation accuracy.",
        "Built a paper-to-podcast pipeline with LLM scripts, TTS, and WebVTT subtitles.",
        "Implemented hybrid BM25 + semantic search with query expansion, improving Precision@10 by 25%.",
      ],
    },
  ],
  projects: [
    {
      name: "Roamly AI",
      description:
        "Multi-agent travel planner with LangGraph, FastAPI, MCP, and a React UI.",
      stack: ["LangGraph", "FastAPI", "MCP", "Pydantic", "React", "Vite"],
      link: "https://roamly-frontend-eight.vercel.app/",
    },
    {
      name: "SentinelTrack",
      description:
        "OSINT dashboard that turns scattered public signals into a live investigation graph.",
      stack: ["Next.js", "TypeScript", "Python", "Neo4j"],
      link: "https://github.com/powerxranger/Sentinel-Track",
    },
    {
      name: "Picasso AI",
      description:
        "Text-to-image generation app built on a diffusion API with prompt presets and a clean gallery.",
      stack: ["React", "Node.js", "Diffusion API"],
      link: "https://ai-image-generation-seven-gamma.vercel.app/",
    },
  ],
  skills: [
    "Python",
    "TypeScript",
    "React",
    "Node.js",
    "FastAPI",
    "LLM applications",
    "RAG",
    "LangGraph",
    "SQL",
    "C++",
  ],
  interests: [
    "AI products",
    "developer tools",
    "fintech",
    "consumer internet",
    "productivity",
  ],
  languages: ["English", "Hindi"],
  schools: ["Delhi Technological University (DTU)"],
  answers: {
    lookingFor:
      "A founding-engineer or AI product role where I can own the product surface and the model layer, not just tickets.",
    helpWith:
      "RAG pipelines, agent workflows, fast 0→1 web apps, and making AI features shippable.",
  },
  targetRoles: ["Founding engineer", "AI engineer", "Product engineer"],
  targetSectors: ["AI", "SaaS", "Fintech", "Consumer"],
  targetCities: ["Delhi NCR", "Bengaluru", "Remote"],
  targetStages: ["Seed", "Series A", "Growth"],
};
