import type { BlogArticle } from "babylovegrowth-next-js-blog";

// Exact covers verified in BabyLoveGrowth and downloaded at 1280 × 720.
// Do not add this CDN to the general media allowlist.
const originals = [
  [1320874, "emotional-regulation-therapy", "1795482456454_Client-pausing-during-an-emotion-regulation-session.jpeg", "Client pausing during an emotion regulation session"],
  [1374043, "couples-counseling-cost-texas", "1795671968663_Couple-discussing-counseling-fees-with-a-counselor.jpeg", "Couple discussing counseling fees with a counselor"],
  [1378515, "spiritually-integrated-therapy", "1795749596581_Client-discusses-faith-with-therapist-in-session.jpeg", "Client discussing faith with a therapist"],
  [1377470, "overcoming-loneliness", "1795733109184_Woman-calling-a-friend-from-home.jpeg", "Woman calling a friend from home"],
  [1382627, "setting-family-boundaries", "1795820640430_Daughter-and-father-having-a-calm-conversation.jpeg", "Daughter and father having a calm conversation"],
] as const;

export function stagingArticleCover(article?: Pick<BlogArticle, "id" | "slug">) {
  const original = originals.find(([id, slug]) => id === article?.id && slug === article.slug);
  if (!original) return undefined;
  const [, slug, file, alt] = original;
  return {
    file,
    src: `/api/cms-media/?slug=${slug}&file=${file}`,
    metadataUrl: `https://media.ai-fast-cdn.com/blog-images/organization-65684/${file}`,
    alt,
    width: 1280,
    height: 720,
    state: "verified-original-cover",
  };
}
