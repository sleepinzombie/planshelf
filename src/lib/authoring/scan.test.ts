/**
 * @file Tests for the scan for credentials, email addresses, chat-only phrases and references that
 * would not link. Credentials are built at run time so that no scanner finds one in the source.
 */

import { describe, expect, it } from "vitest";

import { fakeSecret } from "@/test/authoring";

import { referenceWarnings, scanText } from "./scan";

describe("scanText", () => {
  it.each([
    ["a private key block", "-----BEGIN RSA PRIVATE KEY-----", "private key block"],
    ["an AWS key id", `key ${fakeSecret("AKIA", 16).toUpperCase()}`, "AWS access key id"],
    ["a GitHub token", `use ${fakeSecret("ghp_", 36)}`, "GitHub token"],
    ["a fine-grained GitHub token", fakeSecret("github_pat_", 40), "GitHub token"],
    ["a Slack token", fakeSecret("xoxb-", 20), "Slack token"],
    ["a Stripe live key", fakeSecret("sk_live_", 24), "Stripe live key"],
    ["an OpenAI style key", fakeSecret("sk-", 40), "Anthropic or OpenAI key"],
    [
      "a JSON web token",
      `${fakeSecret("eyJ", 20)}.${fakeSecret("eyJ", 20)}.${fakeSecret("", 20)}`,
      "JSON web token",
    ],
    ["a secret assignment", `password = ${fakeSecret("", 24)}`, "secret assignment"],
  ])("blocks %s", (_name, line, label) => {
    const { blocking } = scanText(`first line\n${line}\n`);
    expect(blocking).toHaveLength(1);
    expect(blocking[0]?.line).toBe(2);
    expect(blocking[0]?.message.startsWith(label)).toBe(true);
  });

  it.each([
    "gcloud secrets versions destroy 3 --secret=example-api-staging",
    "gcloud run deploy --secret=EXAMPLE_API_KEY_NAME",
    "use --token=my-deploy-token-name here",
    "--secret=example-api-staging-2",
  ])("lets a flag that names a resource through: %s", (line) => {
    expect(scanText(line).blocking).toEqual([]);
  });

  it.each([
    ["a value with digits and mixed case after a flag", "--secret=Xk29aLq81MzPw03vQa77bN"],
    [
      "a flag value that is a long run of lower-case hex",
      "--token=9f86d081884c7d659a2feaa0c55ad015",
    ],
    ["a words-only value that is not after a flag", "password: correct-horse-battery-staple"],
    ["the same shape after a flag-like word that is not a flag", "secret=example-api-staging"],
    ["a long number at the end of a name", "--secret=example-api-staging-123456789012"],
  ])("still blocks %s", (_name, line) => {
    expect(scanText(line).blocking).toHaveLength(1);
  });

  it("masks the value, so the report never repeats it", () => {
    const secret = fakeSecret("ghp_", 36);
    const { blocking } = scanText(secret);
    expect(blocking[0]?.message).toBe("GitHub token: ghp_...(40 chars)");
    expect(JSON.stringify(blocking)).not.toContain(secret);
  });

  it("does not block prose that mentions a token", () => {
    expect(scanText("token: see the vault\nThe password is rotated.").blocking).toEqual([]);
  });

  it("warns about a real email address and not a placeholder one", () => {
    const { warnings } = scanText(
      "Ask jane.doe@corp.test or a@example.com or 1+b@users.noreply.github.com.",
    );
    expect(warnings).toEqual([{ line: 1, message: "email address j***@corp.test" }]);
  });

  it("warns about phrases that only make sense in a chat", () => {
    const { warnings } = scanText("As discussed above, this is fine.\nOur conversation helped.");
    expect(warnings.map((w) => w.line)).toEqual([1, 2]);
  });
});

describe("referenceWarnings", () => {
  const one = ["example-owner/example-repo"];

  it("warns about spelled-out references", () => {
    const warnings = referenceWarnings("See PR 12 and issue 7.", one);
    expect(warnings.map((w) => w.message)).toEqual([
      '"PR 12" will not link, write #12 or owner/name#12',
      '"issue 7" will not link, write #7 or owner/name#7',
    ]);
  });

  it("warns about a bare number when the repositories are not exactly one", () => {
    expect(referenceWarnings("See #12.", one)).toEqual([]);
    expect(referenceWarnings("See #12.", [])[0]?.message).toContain("no repositories");
    expect(referenceWarnings("See #12.", ["a/b", "c/d"])[0]?.message).toContain("2 repositories");
  });

  it("skips the front matter, code fences, code spans and links", () => {
    const text = [
      "---",
      "title: PR 5",
      "---",
      "```",
      "PR 6",
      "```",
      "`PR 7` and [PR 8](https://example.com/pr/8) and https://example.com/issues/9",
      "Real: PR 10",
    ].join("\n");
    expect(referenceWarnings(text, one).map((w) => w.line)).toEqual([8]);
  });
});
