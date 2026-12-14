// Exact BabyLoveGrowth placements restored at the site owner's request.
const approvedPartners = Object.freeze({
  "foster-care-counseling": [
    [
      "https://dallasfertilitycenter.com/fertility-blog/romance-during-fertility-treatment-5-ways-to-keep-the-spark-alive",
      "Dallas Fertility Center: Keeping Your Relationship Strong"
    ],
    [
      "https://coreforseniors.com/blog/mental-health-coverage-medicare",
      "Core for Seniors: Medicare Mental Health Coverage"
    ]
  ],
  "online-christian-counseling": [
    [
      "https://medfiles.ai/ca/articles/securely-share-mental-health-records",
      "MedFiles: Mental Health Records and Consent"
    ],
    [
      "https://blog.klyrmedia.com/blog/hipaa-compliant-telehealth-platforms",
      "Klyr Media: HIPAA-Compliant Telehealth Platforms"
    ]
  ],
  "christian-depression-counseling": [
    [
      "https://myserenitydoula.com/processing-birth-trauma-a-healing-guide-for-parents",
      "My Serenity Doula: Processing Birth Trauma"
    ]
  ],
  "what-happens-in-couples-therapy": [
    [
      "https://theshroomzstore.com/mdma-vs-psilocybin-therapy-which-is-better-for-veteran-ptsd",
      "The Shroomz Store: An article on MDMA, psilocybin, and veteran PTSD"
    ]
  ]
});
export function restoreArticlePartnerLinks(slug,body){
  if(!Object.hasOwn(approvedPartners,slug))return body;
  const missing=approvedPartners[slug].filter(([url])=>!body.includes('href="'+url+'"'));
  if(!missing.length)return body;
  if(!body.startsWith('<div class="reviewed-2026-11-guides">')||!/<\/div>\s*$/.test(body))throw Error('Partner links require a reviewed article');
  const items=missing.map(([url,label])=>'<li><a href="'+url+'" rel="sponsored nofollow noopener noreferrer">'+label+'</a></li>').join('');
  return body.replace(/<\/div>(\s*)$/, '<h2>Partner links</h2><p>These external links are part of a link exchange. They are not treatment recommendations or endorsements by The Bridge.</p><ul>'+items+'</ul></div>$1');
}
