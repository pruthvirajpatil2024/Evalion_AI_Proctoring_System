// College codes are configured via the COLLEGE_CODES env var as a comma-separated
// list of CODE:College Name pairs, e.g.
//   COLLEGE_CODES=PICT:Pune Institute of Computer Technology,COEP:College of Engineering Pune
// Supports any number of colleges (0-100+) without code changes - just edit the env var.
//
// Parsed lazily (not at module load) because this module gets imported transitively
// before server.js calls dotenv.config() - reading process.env.COLLEGE_CODES at import
// time would always see it as unset.
const parseCollegeCodes = () => {
  const raw = process.env.COLLEGE_CODES || "";
  const map = new Map();

  raw.split(",").forEach((entry) => {
    const trimmed = entry.trim();
    if (!trimmed) return;

    const [codePart, ...nameParts] = trimmed.split(":");
    const code = (codePart || "").trim().toUpperCase();
    const name = nameParts.join(":").trim();

    if (code) {
      map.set(code, name || code);
    }
  });

  return map;
};

export const normalizeCollegeCode = (code) => (code || "").toString().trim().toUpperCase();

export const isValidCollegeCode = (code) => parseCollegeCodes().has(normalizeCollegeCode(code));

export const getCollegeName = (code) => parseCollegeCodes().get(normalizeCollegeCode(code));
