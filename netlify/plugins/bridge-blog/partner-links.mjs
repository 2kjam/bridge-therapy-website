// Restore the original destinations and inline wording without changing reviewed text.
const partners = {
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
};
const link=(slug,i,label)=>'<a href="'+partners[slug][i][0]+'" rel="nofollow noopener noreferrer">'+label+'</a>';
function insert(body,anchor,suffix,separator=''){
  const at=body.indexOf(anchor);
  if(at<0)return body;
  const end=body.indexOf('</p>',at);
  if(end<0)return body;
  if(separator)return body.slice(0,end+4)+separator+suffix+'</p>'+body.slice(end+4);
  return body.slice(0,end)+suffix+body.slice(end);
}
function atSources(body,html){
  const at=body.indexOf('>Sources</h2>');
  const end=at<0?-1:body.indexOf('</ul>',at);
  return end<0?body:body.slice(0,end)+html+body.slice(end);
}
export function restoreArticlePartnerLinks(slug,body){
  if(!Object.hasOwn(partners,slug))return body;
  if(partners[slug].every(([url])=>body.includes('href="'+url+'"')))return body;
  const L=(i,label)=>link(slug,i,label);
  const src=(i,label)=>'<li><p>'+L(i,label)+'</p></li>';
  switch(slug){
    case 'what-happens-in-couples-therapy':
      body=insert(body,'<p>Research has also looked at couple-based help',' If PTSD is part of your story, this overview of '+L(0,'therapy options for veteran PTSD')+' gives more background on the treatment landscape.');
      return atSources(body,src(0,'MDMA vs Psilocybin Therapy for Veteran PTSD'));
    case 'christian-depression-counseling':
      return insert(body,'<p>If a loss is part of what',' And depression after a hard delivery is its own situation for new parents; this guide to '+L(0,'processing birth trauma')+' is written for them.');
    case 'foster-care-counseling':
      body=insert(body,'<p>The American Academy of Pediatrics adds',' Partnering with the adults around a child is also why '+L(0,'relationship support through hard seasons')+' matters for couples raising children who’ve known loss: a household under strain has less to give a child.');
      body=insert(body,'confirm coverage with your caseworker and the practice before the first visit.','If you’re helping a grandparent or older relative understand their own plan, this overview of '+L(1,'Medicare mental health coverage')+' explains the 20% coinsurance.','<p>');
      return atSources(body,src(0,'Dallas Fertility Center: Keeping Your Relationship Strong')+src(1,'Core for Seniors: Medicare Mental Health Coverage'));
    case 'online-christian-counseling':
      body=insert(body,'<p>A counselor using telehealth should use','It also helps to understand how your records are handled. For background on what HIPAA says about '+L(0,'psychotherapy notes and consent')+', that page explains how mental health records are shared. For a plain-language overview of what makes a video platform suitable for clinical use, see this guide to '+L(1,'HIPAA-compliant telehealth platforms')+'.','<p>');
      return atSources(body,src(0,'Mental Health Records Under HIPAA: Psychotherapy Notes Need Consent')+src(1,'HIPAA-Compliant Telehealth Platforms'));
  }
}
