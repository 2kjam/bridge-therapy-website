import test from "node:test";
import assert from "node:assert/strict";
import { stagingArticleHtml } from "../lib/babylovegrowth/editorial.ts";
import { cleanArticleHtml } from "../lib/babylovegrowth/policy.mjs";

const body = '<p>Keep intro.</p><section><p>This draft misstates federal parity rules. <a href="https://www.samhsa.gov/">Source</a>: CHIP and Medicare plans that cover mental health and substance use treatment must pay for it at a level comparable to medical and surgical care.</p></section><p>Keep ending.</p>';
const draft = { id: 1374043, slug: "couples-counseling-cost-texas", content_html: body };

test("matches exact vendor draft paragraph and preserves other paragraphs", () => {
  const got = cleanArticleHtml(stagingArticleHtml(draft), draft.slug, "Title");
  assert.match(got, /Keep intro\./);
  assert.match(got, /Keep ending\./);
  assert.match(got, /do not apply to Medicare/);
  assert.match(got, /https:\/\/www\.medicare\.gov\/coverage\/mental-health-care-outpatient/);
  assert.match(got, /https:\/\/www\.cms\.gov\/marketplace\/private-health-insurance\/mental-health-parity-addiction-equity/);
  assert.doesNotMatch(got, /CHIP and Medicare plans/);
});

test("passes through another identity, revised source, or unrelated content", () => {
  assert.equal(stagingArticleHtml({ ...draft, id: 1 }), body);
  assert.equal(stagingArticleHtml({ ...draft, slug: "another-draft" }), body);
  const revised = "<p>Updated at the source.</p>";
  assert.equal(stagingArticleHtml({ ...draft, content_html: revised }), revised);
});
