import type {
  EmailDraftContent,
  GroundedFact,
  MatchView,
  PersonView,
  ProfileData,
} from "./types";
import { firstName, lowerFirst, titleCase } from "./utils";

function firstSentence(value: string) {
  const sentence = value.split(/(?<=[.!?])\s+/)[0]?.trim() ?? value.trim();
  return sentence.replace(/\.$/, "");
}

function proofPoint(profile: ProfileData) {
  const experience = profile.experiences[0];
  if (experience) {
    const bullet = experience.bullets?.[0];
    if (bullet) {
      return `At ${experience.company}, I ${lowerFirst(bullet).replace(/\.$/, "")}.`;
    }
    return `I worked as ${experience.role} at ${experience.company}.`;
  }
  const project = profile.projects[0];
  if (project) {
    return `I recently built ${project.name}${project.description ? `, ${lowerFirst(project.description).replace(/\.$/, "")}` : ""}.`;
  }
  return firstSentence(profile.summary) + ".";
}

function headlineLine(profile: ProfileData) {
  const head = profile.headline.split("·")[0].trim();
  if (head) return head.replace(/\.$/, "");
  return "builder";
}

function questionTopic(person: PersonView) {
  const usesAi =
    person.interests.some((interest) => /\bai\b|artificial intelligence|llm/i.test(interest)) ||
    person.startup.tags.some((tag) => /\bai\b|llm|machine learning/i.test(tag)) ||
    /\bai\b/i.test(person.startup.description);
  if (usesAi) {
    return `how AI is changing ${(person.startup.subSector ?? person.startup.sector).toLowerCase()}`;
  }
  return `what you're learning building ${person.startup.name}`;
}

function campusShortName(profile: ProfileData) {
  const raw = profile.schools[0] ?? profile.education[0] ?? "";
  const cleaned = raw.replace(/\(.*?\)/g, " ").replace(/\s+/g, " ").trim();
  if (/delhi technological/i.test(cleaned)) return "DTU";
  if (/indian institute of technology/i.test(cleaned)) {
    return cleaned.replace(/indian institute of technology/i, "IIT");
  }
  if (/bits pilani/i.test(cleaned)) return "BITS";
  const short = cleaned.split(/[·,–—-]/)[0].trim();
  return short.length > 28 ? short.split(" ").slice(0, 2).join(" ") : short;
}

function graduationYear(profile: ProfileData) {
  const years = profile.education
    .join(" ")
    .match(/\b20\d{2}\b/g)
    ?.map(Number)
    .sort((a, b) => b - a);
  return years?.[0] ? String(years[0]).slice(-2) : null;
}

function subjectLine(profile: ProfileData, person: PersonView, match: MatchView) {
  const topic = (person.startup.subSector ?? person.startup.sector).toLowerCase();
  const campus = match.reasons.some((reason) => reason.kind === "campus");
  if (campus) {
    const school = campusShortName(profile);
    const year = graduationYear(profile);
    return `${school}${year ? ` '${year}` : ""} → ${person.startup.name}: a question about ${topic}`;
  }
  return `${person.startup.name} × ${topic}: a quick question`;
}

export function buildDraftContent(
  profile: ProfileData,
  person: PersonView,
  match: MatchView,
): EmailDraftContent {
  const name = firstName(profile.name || "there");
  const target = firstName(person.name);
  const topic = person.startup.subSector ?? person.startup.sector;
  const tagLine = person.startup.tags
    .filter((tag) => !topic.toLowerCase().includes(tag.toLowerCase()))
    .slice(0, 2)
    .join(" and ");
  const connection = match.connection;
  const ask = questionTopic(person);
  const headline = headlineLine(profile);
  const intro = `I'm ${name} — a ${lowerFirst(headline)}.`;
  const proof = proofPoint(profile);
  const follow = `I've been following ${person.startup.name}'s work in ${topic.toLowerCase()}${tagLine ? `, especially ${tagLine}` : ""}.`;
  const question = `I'd love to ask you a few specific questions about ${ask}. Would you have 15 minutes in the next two weeks? I can work around your calendar.`;
  const optOut = `If this isn't relevant, just reply "no" and I won't follow up.`;

  const signatureLines = [profile.links.portfolio, profile.links.linkedin].filter(
    Boolean,
  );
  const body = [
    `Hi ${target},`,
    `${intro} ${proof}`,
    follow,
    connection,
    question,
    optOut,
    `Thanks,\n${profile.name}${signatureLines.length ? `\n${signatureLines.join("\n")}` : ""}`,
  ].join("\n\n");

  const groundedFacts: GroundedFact[] = [
    {
      label: "Person",
      value: `${person.name}, ${person.role} at ${person.startup.name}`,
    },
    {
      label: "Connection",
      value: connection,
    },
    {
      label: "Your proof",
      value: proof,
    },
    {
      label: "Company signal",
      value: `${person.startup.name} · ${topic}${tagLine ? ` · ${tagLine}` : ""}`,
    },
    {
      label: "Source",
      value: person.sourceUrl,
    },
  ];

  return {
    subject: subjectLine(profile, person, match),
    body,
    connectionSentence: connection,
    groundedFacts,
    usedSignalIds: match.reasons.map((reason) => reason.kind),
    model: null,
  };
}

export function replaceConnection(body: string, oldSentence: string, newSentence: string) {
  if (!oldSentence) return body;
  if (body.includes(oldSentence)) return body.replace(oldSentence, newSentence);
  return body;
}

export function emailToHtml(body: string) {
  const escape = (value: string) =>
    value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const linked = escape(body).replace(
    /(https?:\/\/[^\s<]+)/g,
    '<a href="$1" style="color:#1f5c45;text-decoration:underline">$1</a>',
  );

  const paragraphs = linked
    .split(/\n{2,}/)
    .map((paragraph) => `<p style="margin:0 0 16px 0">${paragraph.replace(/\n/g, "<br/>")}</p>`)
    .join("");

  return `<!doctype html>
<html>
  <body style="margin:0;background:#f6f1e6;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#18211c">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fffdf7;border:1px solid #e4ddcd;border-radius:16px;padding:32px">
          <tr><td style="font-size:15px;line-height:1.65">${paragraphs}</td></tr>
        </table>
        <p style="font-size:11px;color:#8a9188;margin-top:16px">Sent through Coldstart in test mode. No founder was contacted.</p>
      </td></tr>
    </table>
  </body>
</html>`;
}

export function draftPreviewText(profile: ProfileData, person: PersonView, match: MatchView) {
  const draft = buildDraftContent(profile, person, match);
  return {
    subject: draft.subject,
    body: draft.body,
    topic: titleCase(person.startup.subSector ?? person.startup.sector),
  };
}
