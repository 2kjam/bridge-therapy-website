// Per-article and exact-URL exceptions approved by Adam on December 24, 2026.
// Keep the archived article HTML and all unlisted links unchanged.
import { parseFragment, type DefaultTreeAdapterTypes } from "parse5";

const approved: Readonly<Record<string, readonly string[]>> = {
  "blended-family-challenges": ["https://nannyhire.com/blog/how-to-talk-with-a-nanny-about-your-family-s-routines-and-values"],
  "foster-care-counseling": ["https://coreforseniors.com/blog/mental-health-coverage-medicare", "https://dallasfertilitycenter.com/fertility-blog/romance-during-fertility-treatment-5-ways-to-keep-the-spark-alive"],
  "what-happens-in-couples-therapy": ["https://theshroomzstore.com/mdma-vs-psilocybin-therapy-which-is-better-for-veteran-ptsd"],
  "christian-depression-counseling": ["https://myserenitydoula.com/processing-birth-trauma-a-healing-guide-for-parents"],
  "online-christian-counseling": ["https://blog.klyrmedia.com/blog/hipaa-compliant-telehealth-platforms", "https://medfiles.ai/ca/articles/securely-share-mental-health-records"],
  "overcoming-loneliness": ["https://gracehomesupportservices.com/resources/signs-a-loved-one-may-need-support"],
  "couples-counseling-cost-texas": ["https://usdiagnosticscenter.com/blogs/news/why-couples-use-home-dna-kits-for-clarity"],
  "emotional-regulation-therapy": ["https://coilywaves.com/blogs/news/stress-related-insomnia"],
  "counseling-after-divorce": ["https://blog.isibrotherhood.com/blog/marriage-and-entrepreneurship-christian"],
  "christian-counseling-for-teens": ["https://discassess.com/store/p29/topics-in-christian-counseling-brochures.html"],
  "family-stress-management": ["https://poshfitness.com/blog/2026/10/12/morning-routine-for-energy", "https://snapbrainformula.com/blogs/parenting-emotional-development-blog/strategies-to-alleviate-parenting-stress-and-support-child-emotion"],
  "adhd-relationship-problems": ["https://brainrestoremeridian.com/adult-adhd-treatment-meridian/"],
  "therapy-for-emotional-abuse": ["https://blog.kin-wellness.com/blog/emdr-vs-prolonged-exposure"],
  "anxiety-therapist-texas": ["https://divineprints.co/blogs/saints-scripture-christian-art/patron-saint-of-anxiety"],
  "christian-counseling-insurance": ["https://claroclaim.com/blog/telehealth-place-of-service"],
  "christian-trauma-counseling": ["https://nysum.org/trauma-informed-ministry"],
  "self-esteem-counseling": ["https://blog.discassess.com/blog/overcoming-fear"],
  "how-much-does-therapy-cost-in-texas": ["https://sobalhealth.com/how-to-find-affordable-health-insurance-in-texas.html", "https://safeguardbenefitservices.com/medicare-and-mental-health-services-options-for-therapy-and-counseling"],
  "marriage-communication-problems": ["https://yuneyoga.com/blogs/yoga-blog/deepen-your-connection-essential-couples-yoga-poses-for-mindful-bonding"],
  "christian-grief-counseling": ["https://spiritualmethod.com/holistic-grief-healing-practices-a-2026-guide", "https://supportpet.org/blog/esa-for-grief"],
};

export function presentApprovedPartnerLinks(articleId: string, html: string): string {
  if (!Object.hasOwn(approved, articleId)) return html;
  const targets = new Set(approved[articleId]);
  const changes: { start: number; end: number; value: string }[] = [];
  const tree = parseFragment(html, { sourceCodeLocationInfo: true });

  function visit(node: DefaultTreeAdapterTypes.Node) {
    if ("tagName" in node && node.tagName === "a") {
      const href = node.attrs.find((attr) => attr.name === "href")?.value;
      const rel = node.attrs.find((attr) => attr.name === "rel")?.value;
      const loc = node.sourceCodeLocation?.attrs?.rel;
      if (href && targets.has(href) && rel && loc) {
        const tokens = rel.split(/\s+/).filter(Boolean);
        const kept = tokens.filter((token) => !["nofollow", "sponsored"].includes(token.toLowerCase()));
        if (kept.length !== tokens.length) {
          const value = kept.length ? 'rel="' + kept.join(" ").replaceAll("&", "&amp;").replaceAll('"', "&quot;") + '"' : "";
          changes.push({ start: loc.startOffset, end: loc.endOffset, value });
        }
      }
    }
    if ("childNodes" in node) node.childNodes.forEach(visit);
  }
  visit(tree);
  // Apply from the end to preserve all source offsets and unaffected HTML bytes.
  for (const { start, end, value } of changes.sort((a,b) => b.start-a.start)) {
    html = html.slice(0, start) + value + html.slice(end);
  }
  return html;
}
