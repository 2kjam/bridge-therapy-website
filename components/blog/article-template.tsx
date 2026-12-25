import { ArticleDisclaimer } from "@/components/blog/article-disclaimer";
import { ArticleAuthorCard } from "@/components/blog/article-author-card";
import { StructuredData } from "@/components/structured-data";
import { articleSchema } from "@/lib/seo/schema";
import { blogHero } from "@/lib/presentation-images";
import { presentArticleBody } from "@/lib/blog-presentation";
import { presentApprovedPartnerLinks } from "@/lib/approved-partner-links";
import { SiteShell } from "@/components/site-shell";
import { blogDate, getVisibleBlogPosts, type BlogPost } from "@/lib/blog";

const copiedArticleCards: Record<string, string[][]> = {
  "foster-care-counseling": [
    [
      "<p>The Bridge Therapeutic Services</p>",
      "<p>thebridgetherapy.com</p>",
      "<p>Support for Children in Foster Care</p>",
      "<p>Explore child and teen counseling at The Bridge, with a compassionate, faith-informed approach and telehealth options across Texas.</p>",
      "<p><a href=\"/child-teen-counseling-tyler/\">Child &amp; teen counseling</a></p>"
    ]
  ],
  "christian-depression-counseling": [
    [
      "<p>The Bridge Therapeutic Services</p>",
      "<p>thebridgetherapy.com</p>",
      "<p>Bring Faith Into Depression Care</p>",
      "<p>The Bridge combines evidence-based methods with a Christian perspective, with counseling available in person or by telehealth across Texas.</p>",
      "<p><a href=\"/christian-counseling-tyler/\">Christian counseling</a></p>"
    ],
    [
      "<p>The Bridge Therapeutic Services</p>",
      "<p>Talk About Faith And Depression</p>",
      "<p>Call to discuss counseling that brings evidence-based methods together with a Christian perspective for your situation.</p>",
      "<p>TThe Bridge Therapeutic Services</p>",
      "<p><a href=\"tel:+19032838729\">Call us+1 903 283 8729</a></p>"
    ]
  ],
  "online-christian-counseling": [
    [
      "<p>The Bridge Therapeutic Services</p>",
      "<p>thebridgetherapy.com</p>",
      "<p>Faith-informed support from home</p>",
      "<p>Explore Christian counseling grounded in evidence-based methods, with telehealth options for individuals, couples, families, children and teens across Texas.</p>",
      "<p><a href=\"/christian-counseling-tyler/\">Christian counseling</a></p>"
    ],
    [
      "<p>The Bridge Therapeutic Services</p>",
      "<p>Talk about online Christian counseling</p>",
      "<p>Call to discuss how faith-informed counseling and telehealth options may support your mental health needs.</p>",
      "<p><a href=\"tel:+19032838729\">+1 903 283 8729</a><a href=\"tel:+19032838729\">Call us</a></p>"
    ]
  ],
  "what-happens-in-couples-therapy": [
    [
      "<p>The Bridge Therapeutic Services</p>",
      "<p>thebridgetherapy.com</p>",
      "<p>Find a Path Forward Together</p>",
      "<p>The Bridge offers faith-informed couples counseling in Tyler and by telehealth across Texas, with evidence-based care tailored to your needs.</p>",
      "<p><a href=\"/\">Visit</a></p>"
    ],
    [
      "<p>The Bridge Therapeutic Services</p>",
      "<p>Talk About Couples Counseling</p>",
      "<p>Call to ask about faith-informed couples counseling and support for the relationship challenges you and your partner are facing.</p>",
      "<p><a href=\"tel:+19032838729\">+1 903 283 8729Call us</a></p>"
    ],
    [
      "<p>The Bridge Therapeutic Services</p>",
      "<p>Talk About Couples Counseling</p>",
      "<p>Call to ask about faith-informed couples counseling and support for the relationship challenges you and your partner are facing.</p>",
      "<p><a href=\"tel:+19032838729\">+1 903 283 8729</a><a href=\"tel:+19032838729\">Call us</a></p>"
    ]
  ]
};
function removeDuplicateArticleCards(slug: string, body: string) {
  if (!Object.hasOwn(copiedArticleCards, slug)) return body;
  const escapeRE = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const copy of copiedArticleCards[slug]) {
    const heading = copy.find((part,index) => index > 0 && !part.includes("thebridgetherapy.com"));
    if (!heading || !body.includes(heading.replace("<p>","<h2>").replace("</p>","</h2>"))) continue;
    body = body.replace(new RegExp(copy.map(escapeRE).join("\\s*") + "\\s*", "g"), "");
  }
  return body;
}

export const blogStyles = [
  "/style.css",
  "/homepage-ending.css",
  "/typography.css",
  "/team-menu.css",
  "/reference-palette.css",
  "/polish.css",
  "/ivory-design.css",
  "/blog.css",
] as const;

export function ArticleTemplate({ post }: { post: BlogPost }) {
  const posts = getVisibleBlogPosts();
  const hero = post.featuredImage
    ? blogHero(post.featuredImage.src)
    : undefined;
  const index = posts.findIndex((entry) => entry.id === post.id);
  const newer = posts[index - 1];
  const older = posts[index + 1];
  // This article already opens with the same Erin image in its preserved body.
  const isTraumaticMemories =
    post.legacyPath === "/news/2019/2/3/traumatic-memories-and-treatment";
  return (
    <SiteShell styles={post.featuredImage?.src.startsWith("/assets/blog/approved-2026-11-17/") ? [...blogStyles, "/approved-article.css"] : blogStyles}>
      <StructuredData data={articleSchema(post)} />
      <main id="main" className="blog-page">
        <nav className="blog-breadcrumb" aria-label="Breadcrumb">
          <ol>
            <li>
              <a href="/">Home</a>
            </li>
            <li>
              <a href="/blog/">Blog</a>
            </li>
            <li aria-current="page">{post.title}</li>
          </ol>
        </nav>
        <article
          className={
            isTraumaticMemories
              ? "blog-article blog-article--traumatic-memories"
              : "blog-article"
          }
          aria-labelledby="article-title"
        >
          <header className="blog-article-header">
            <h1 id="article-title">{post.title}</h1>
            <div className="blog-meta">
              {post.publicationDate ? (
                <time dateTime={post.publicationDate}>{blogDate(post)}</time>
              ) : (
                <span>Draft: awaiting publication approval</span>
              )}
              <span>
                {post.bylinePrefix ?? "Written By"}{" "}
                {post.authorProfilePath ? (
                  <a href={post.authorProfilePath}>{post.displayedByline}</a>
                ) : (
                  post.displayedByline
                )}
              </span>
            </div>
          </header>
          {post.featuredImage && !isTraumaticMemories && (
            <img
              className="blog-featured-image"
              srcSet={hero?.srcSet}
              sizes={
                hero?.srcSet
                  ? "(max-width: 600px) calc(100vw - 46px), (max-width: 884px) calc(100vw - 64px), 820px"
                  : undefined
              }
              src={hero?.src ?? post.featuredImage.src}
              width={post.featuredImage.width}
              height={post.featuredImage.height}
              style={{
                aspectRatio: `${post.featuredImage.width} / ${post.featuredImage.height}`,
              }}
              alt={post.featuredImage.alt}
              fetchPriority="high"
            />
          )}
          {/* Trusted, reviewed local HTML only. Source evidence stays intact; presentation normalizes headings and links. */}
          <div
            className="legacy-article-body"
            data-original-article-body
            dangerouslySetInnerHTML={{
              __html: presentApprovedPartnerLinks(post.id, removeDuplicateArticleCards(post.id, presentArticleBody(post.bodyHtml))),
            }}
          />
          <ArticleAuthorCard post={post} />
          <ArticleDisclaimer />
        </article>
        <nav className="blog-neighbors" aria-label="Article navigation">
          {older && (
            <a href={older.legacyPath}>
              <span>Older article</span>
              {older.title}
            </a>
          )}
          {newer && (
            <a href={newer.legacyPath}>
              <span>Newer article</span>
              {newer.title}
            </a>
          )}
        </nav>
        <div className="blog-return">
          <a href="/blog/">← All articles</a>
        </div>
      </main>
    </SiteShell>
  );
}
