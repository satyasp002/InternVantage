import type { RedactedDiffItem } from "@/types";

const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const PHONE_REGEX = /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}\b/g;
const ROLL_REGEX = /\b(?:UM|XM|BM|RM|HR|MB|PGP|MBA)[0-9]{4,7}\b/gi;
const HANDLE_REGEX = /(?:^|\s)(@[A-Za-z0-9_]{2,30})\b/g;

// Contextual cues for manager/mentor/colleague/self names (e.g., "my manager Rahul Sharma", "told by Priya Nair")
const NAMED_CUE_REGEX =
  /\b(my manager|reporting manager|manager|mentor|skip-level|director|vp|lead|team lead|buddy|hrbp|colleague|i am|my name is|signed by|from|with)\s+([A-Z][a-z]{1,20}(?:\s+[A-Z][a-z]{1,20}){0,2})\b/g;

const PROTECTED_ROLE_WORDS = new Set([
  "Product",
  "Management",
  "Consulting",
  "Finance",
  "Operations",
  "Marketing",
  "Sales",
  "Strategy",
  "Systems",
  "Supply",
  "Chain",
  "Week",
  "Mid",
  "Final",
  "Review",
  "Day",
  "Intern",
  "Senior",
  "Manager",
  "Director",
  "Team",
  "Lead",
  "IBM",
  "Deloitte",
  "HashedIn",
  "USI",
  "Salesforce",
  "Goldman",
  "Sachs",
  "JP",
  "Morgan",
  "Chase",
  "Accenture",
  "PwC",
  "TCS",
  "Tata",
  "Steel",
  "HDFC",
  "Bank",
  "PepsiCo",
  "KPMG",
  "Infosys",
  "EY",
  "India",
  "Axis",
  "AMC",
  "Anand",
  "Rathi",
  "Shaw",
  "Piramal",
  "Suzlon",
  "Energy",
  "ICICI",
  "Standard",
  "Chartered",
  "Optum",
  "Titan",
  "Coca",
  "Cola",
  "Amazon",
  "Airtel",
  "HUL",
  "TAS",
  "Asian",
  "Paints",
  "Compliance",
  "Quant",
  "Research",
  "Wealth",
  "Relationship",
  "Customer",
  "Success",
  "Tech",
  "Business",
  "Consultant",
  "Project",
  "Software",
  "Infrastructure",
  "XIM",
  "University",
  "SQL",
  "PRD",
  "PRFAQ",
  "MECE",
  "RICE",
  "EBITDA",
  "DCF",
  "PPO",
  "KPI",
  "OKR",
  "Excel",
  "Figma",
  "Power",
  "OBPPC",
  "DMAIC",
  "MRGR",
  "Reg",
  "MEDDPICC",
  "NRM",
  "Tuesday",
  "Monday",
  "Wednesday",
  "Thursday",
  "Friday",
  "June",
  "May",
  "July",
  "April",
]);

function isLikelyPersonName(phrase: string): boolean {
  const tokens = phrase.trim().split(/\s+/);
  if (tokens.length === 0 || tokens.length > 3) return false;
  return tokens.every((t) => !PROTECTED_ROLE_WORDS.has(t));
}

export function scrubTextPII(
  input: string,
  extraPiiPhrases: string[] = []
): { scrubbed: string; diffs: RedactedDiffItem[] } {
  if (!input || !input.trim()) {
    return { scrubbed: input, diffs: [] };
  }

  let output = input;
  const diffs: RedactedDiffItem[] = [];
  const seenOriginals = new Set<string>();

  const recordRedaction = (original: string, reason: string) => {
    const clean = original.trim();
    if (!clean || clean === "[REDACTED]") return;
    if (!seenOriginals.has(clean)) {
      seenOriginals.add(clean);
      diffs.push({
        original: clean,
        replacement: "[REDACTED]",
        reason,
      });
    }
  };

  // 1. Extra phrases detected by LLM
  for (const phrase of extraPiiPhrases) {
    const clean = phrase.trim();
    if (!clean || clean.length < 2 || clean === "[REDACTED]") continue;
    const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const rx = new RegExp(escaped, "gi");
    if (rx.test(output)) {
      output = output.replace(rx, "[REDACTED]");
      recordRedaction(clean, "AI-detected identifier / name");
    }
  }

  // 2. Emails
  output = output.replace(EMAIL_REGEX, (match) => {
    recordRedaction(match, "Email address");
    return "[REDACTED]";
  });

  // 3. Roll numbers
  output = output.replace(ROLL_REGEX, (match) => {
    recordRedaction(match, "Campus roll number");
    return "[REDACTED]";
  });

  // 4. Contextual person/manager names
  output = output.replace(NAMED_CUE_REGEX, (fullMatch, cue: string, candidateName: string) => {
    if (!isLikelyPersonName(candidateName)) {
      return fullMatch;
    }
    recordRedaction(fullMatch, "Person / manager name");
    return `${cue} [REDACTED]`;
  });

  // 5. Phone numbers (only >= 8 digits total)
  output = output.replace(PHONE_REGEX, (match) => {
    const digits = match.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 14) return match;
    recordRedaction(match, "Phone number");
    return "[REDACTED]";
  });

  // 6. Social/Slack handles
  output = output.replace(HANDLE_REGEX, (fullMatch, handle: string) => {
    recordRedaction(handle, "Social / Slack handle");
    return fullMatch.replace(handle, "[REDACTED]");
  });

  return { scrubbed: output, diffs };
}

export function scrubStringArray(
  items: string[],
  extraPiiPhrases: string[] = []
): { scrubbed: string[]; diffs: RedactedDiffItem[] } {
  const allDiffs: RedactedDiffItem[] = [];
  const seen = new Set<string>();
  const scrubbed = items.map((item) => {
    const res = scrubTextPII(item, extraPiiPhrases);
    for (const d of res.diffs) {
      if (!seen.has(d.original)) {
        seen.add(d.original);
        allDiffs.push(d);
      }
    }
    return res.scrubbed;
  });
  return { scrubbed, diffs: allDiffs };
}
