import type { BlogArticle } from "babylovegrowth-next-js-blog";
import { parseFragment, serialize, type DefaultTreeAdapterMap } from "parse5";

type Node = DefaultTreeAdapterMap["node"];
const supersededClaim = /federal parity rules.+Medicare plans that cover mental health and substance use treatment must pay for it at a level comparable to medical and surgical care/i;
const corrected = '<p><a href="https://www.cms.gov/marketplace/private-health-insurance/mental-health-parity-addiction-equity">Federal mental health parity rules</a> generally limit how much more restrictive mental health benefits can be than medical and surgical benefits in many private health plans. Separate parity rules apply to certain Medicaid and CHIP coverage. These rules do not guarantee that a plan covers couples counseling, and they do not apply to Medicare. <a href="https://www.medicare.gov/coverage/mental-health-care-outpatient">Medicare Part B may cover family counseling</a> when its main purpose is to help treat the Medicare beneficiary. Ask your plan or provider whether your specific visit is covered.</p>';
const normalize = (text: string) => text.replace(/\s+/g, " ").replace(/’/g, "'").trim();
function textOf(node: Node): string {
  if ("value" in node) return node.value;
  return "childNodes" in node ? node.childNodes.map(textOf).join("") : "";
}

export function stagingArticleHtml(article: Pick<BlogArticle, "id" | "slug" | "content_html">) {
  if (article.id !== 1374043 || article.slug !== "couples-counseling-cost-texas") return article.content_html;
  const body = parseFragment(article.content_html);
  let changed = false;
  const replace = (parent: DefaultTreeAdapterMap["parentNode"]) => {
    for (let index = 0; index < parent.childNodes.length; index++) {
      const child = parent.childNodes[index];
      if ("tagName" in child && child.tagName === "p" && supersededClaim.test(normalize(textOf(child)))) {
        const [replacement] = parseFragment(corrected).childNodes;
        replacement.parentNode = parent;
        parent.childNodes[index] = replacement;
        changed = true;
      } else if ("childNodes" in child) replace(child);
    }
  };
  replace(body);
  return changed ? serialize(body) : article.content_html;
}
