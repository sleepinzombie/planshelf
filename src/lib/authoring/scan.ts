/**
 * @file Looks through text that is about to be saved for what should not be in a notes
 * repository. A pattern that is almost certainly a credential blocks the save. Email addresses,
 * phrases that only make sense inside the chat a draft came from, and pull request or issue
 * references that would not link only warn.
 *
 * Matched values are masked in every finding, so the report never repeats a credential.
 */

import { markdownLines } from "@/lib/text/lines";

/** One thing found in the text. */
export type Finding = {
  /** The line it was found on, counting from 1. */
  line: number;
  /** What was found, in words a person can act on. */
  message: string;
};

/** What a scan found. */
export type ScanResult = {
  /** Findings that stop the save. */
  blocking: Finding[];
  /** Findings worth a look that do not stop it. */
  warnings: Finding[];
};

// Each pattern is specific enough that a match is far more likely a real credential than prose.
// The generic assignment pattern needs a long value so that "token: see the vault" does not match.
const SECRET_PATTERNS: readonly (readonly [string, RegExp])[] = [
  ["private key block", /-----BEGIN [A-Z ]*PRIVATE KEY-----/g],
  ["AWS access key id", /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g],
  ["AWS Bedrock API key", /\bABSK[A-Za-z0-9+/=]{20,}/g],
  ["GitHub token", /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/g],
  ["Google API key", /\bAIza[0-9A-Za-z_-]{35}\b/g],
  ["Slack token", /\bxox[abprs]-[A-Za-z0-9-]{10,}/g],
  ["Stripe live key", /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}/g],
  ["Resend API key", /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}/g],
  ["Anthropic or OpenAI key", /\bsk-(?:ant-)?[A-Za-z0-9_-]{32,}/g],
  ["JSON web token", /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g],
  [
    "secret assignment",
    /\b(?:api[_-]?key|secret|token|password|passwd|private[_-]?key)\b\s*[:=]\s*['"]?[A-Za-z0-9/+_=-]{16,}/gi,
  ],
];

// A command-line flag such as `--secret=some-secret-name` names a resource in a document that
// explains a command, and its value is a name rather than a credential. Only a flag followed by a
// value made of lower-case words, or of upper-case words, joined by hyphens or underscores (with a
// short number at the end at most) is let through. A real key has digits and mixed characters, and
// a value after anything other than `--` is never let through, so `password: some-words-here` is
// still blocked.
const RESOURCE_NAME = /^(?:[a-z]+(?:[-_][a-z]+)+|[A-Z]+(?:_[A-Z]+)+)(?:[-_]\d{1,3})?$/;

/**
 * Tells whether a match for the secret assignment pattern is a flag that names a resource.
 * @param line - The line the match is on.
 * @param match - The match.
 * @returns Whether it is `--flag=resource-name`, which is not a credential.
 */
const isFlagNamingResource = (line: string, match: RegExpMatchArray): boolean => {
  const value = match[0].replace(/^[^:=]*[:=]\s*['"]?/, "");
  return line.slice(0, match.index).endsWith("--") && RESOURCE_NAME.test(value);
};

const EMAIL = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
// Plans legitimately mention placeholder addresses, so these never warn.
const PLACEHOLDER_EMAIL_DOMAINS = [
  "example.com",
  "example.org",
  "example.net",
  "users.noreply.github.com",
];

// Phrases that point back into the conversation a draft was written in, which a later reader
// cannot see.
const CHAT_ONLY =
  /\b(?:as (?:discussed|mentioned|agreed|noted) (?:above|earlier|before)|in (?:my|your|the) (?:last|previous|earlier) (?:message|reply|answer|turn)|earlier in (?:this|our) (?:chat|conversation|thread|session)|(?:this|our) (?:chat|conversation)|you asked (?:me )?(?:earlier|above|before))\b/gi;

// A pull request or issue reference links only as `#162` or `owner/name#162`, and a number has 1
// to 7 digits without a leading zero. The spelled-out forms never link.
const SPELLED_REFERENCE = /\b(?:PRs?|pull requests?|issues?)\s+[1-9]\d{0,6}\b/gi;
const BARE_REFERENCE = /(?<![\w/&#])#[1-9]\d{0,6}\b/g;
// Text a renderer never links inside, blanked out before looking for references.
const UNLINKED_TEXT = /`[^`\n]*`|\[[^\]\n]*\]\([^)\n]*\)|https?:\/\/\S+/g;

/**
 * Hides most of a matched value, keeping its first four characters and its length.
 * @param value - The matched text.
 * @returns The masked form.
 */
const mask = (value: string): string => `${value.slice(0, 4)}...(${value.length} chars)`;

/**
 * Scans text for credentials, email addresses and phrases that only make sense in a chat.
 * @param text - The whole file as it will be saved.
 * @returns The findings, with line numbers that match the text.
 * @example
 * scanText("token: see the vault").blocking; // []
 */
export const scanText = (text: string): ScanResult => {
  const result: ScanResult = { blocking: [], warnings: [] };
  markdownLines(text).forEach((line, index) => {
    const number = index + 1;
    for (const [label, pattern] of SECRET_PATTERNS) {
      for (const match of line.matchAll(pattern)) {
        if (label === "secret assignment" && isFlagNamingResource(line, match)) {
          continue;
        }
        result.blocking.push({ line: number, message: `${label}: ${mask(match[0])}` });
      }
    }
    for (const match of line.matchAll(EMAIL)) {
      const address = match[0];
      if (!PLACEHOLDER_EMAIL_DOMAINS.some((domain) => address.toLowerCase().endsWith(domain))) {
        const [local = "", domain = ""] = address.split("@");
        result.warnings.push({
          line: number,
          message: `email address ${local.slice(0, 1)}***@${domain}`,
        });
      }
    }
    for (const match of line.matchAll(CHAT_ONLY)) {
      result.warnings.push({ line: number, message: `chat-only phrase "${match[0]}"` });
    }
  });
  return result;
};

/**
 * Finds pull request and issue references a renderer would not link, or would not link to the
 * right place. A bare `#162` means the one repository the entry lists, so it is only reliable
 * when exactly one is listed. The front matter and fenced code are skipped, and so is anything
 * inside code spans, Markdown links and bare addresses.
 * @param text - The whole file as it will be saved.
 * @param repos - The repositories the entry lists, as `owner/name`.
 * @returns The warnings, with line numbers that match the text.
 * @example
 * referenceWarnings("See PR 12.", ["example-owner/example-repo"]).length; // 1
 */
export const referenceWarnings = (text: string, repos: readonly string[]): Finding[] => {
  const warnings: Finding[] = [];
  const lines = markdownLines(text);
  const closing = lines[0] === "---" ? lines.indexOf("---", 1) : -1;
  let inCode = false;
  for (let i = closing + 1; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    if (/^\s*(?:```|~~~)/.test(line)) {
      inCode = !inCode;
    } else if (!inCode) {
      const visible = line.replace(UNLINKED_TEXT, (found) => " ".repeat(found.length));
      for (const match of visible.matchAll(SPELLED_REFERENCE)) {
        const digits = /\d+/.exec(match[0])?.[0] ?? "";
        warnings.push({
          line: i + 1,
          message: `"${match[0]}" will not link, write #${digits} or owner/name#${digits}`,
        });
      }
      if (repos.length !== 1) {
        for (const match of visible.matchAll(BARE_REFERENCE)) {
          const listed = repos.length === 0 ? "no repositories" : `${repos.length} repositories`;
          warnings.push({
            line: i + 1,
            message: `bare ${match[0]} is ambiguous because repos lists ${listed}, write owner/name${match[0]}`,
          });
        }
      }
    }
  }
  return warnings;
};
