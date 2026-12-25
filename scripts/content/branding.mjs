// Page sections about the author and paid services. Details come from assets/js/lib/author.js.
import { AUTHOR, SERVICES, TOOLS, ECOSYSTEM } from '../../assets/js/lib/author.js';
import { esc } from '../../assets/js/lib/report.js';

const ext = (href, text, track, cls = '') => `<a href="${esc(href)}" rel="noopener"${cls ? ` class="${cls}"` : ''}${track ? ` data-cta="${track}"` : ''}>${text}</a>`;

const extra = () => [AUTHOR.website && ext(AUTHOR.website, 'Website'), AUTHOR.email && `<a href="mailto:${esc(AUTHOR.email)}">${esc(AUTHOR.email)}</a>`, ...AUTHOR.social.map(([label, href]) => ext(href, esc(label)))].filter(Boolean);
const extraList = () => (extra().length ? `<p>${extra().join(' · ')}</p>` : '');

export const person = { '@type': 'Person', name: AUTHOR.name, jobTitle: AUTHOR.title, sameAs: [AUTHOR.linkedin, AUTHOR.github] };

export const headerItem = (up, path) => `<li class="hire"><a href="${up}pages/services.html" data-cta="header"${path === 'pages/services.html' ? ' aria-current="page"' : ''}>Hire an SEO Expert</a></li>`;

// Shown only once the element named in `after` holds a result (see assets/js/lib/cta.js).
export const contextual = (after, text, link) => `<p class="notice cta" data-after="${after}" hidden><strong>${text}</strong> ${link}. <a href="enquiry.html" data-cta="contextual">Discuss Your Project</a> · ${ext(AUTHOR.linkedin, 'Connect on LinkedIn', 'linkedin')}</p>`;

export const explore = (current) => `<section id="more-tools" aria-labelledby="more-h">
<h2 id="more-h">Explore More Free SEO Tools</h2>
<p>${esc(ECOSYSTEM.name)}: ${esc(ECOSYSTEM.tagline)}</p>
<dl class="tools">${TOOLS.map((t) => `<dt>${esc(t.name)}${t.id === current ? ' (you are here)' : ''}</dt><dd>${esc(t.text)}<br>${t.live && t.id !== current ? `${ext(t.live, 'Open the app', 'cross-tool')} · ` : ''}${ext(t.repo, 'GitHub repository', 'cross-tool')}</dd>`).join('')}</dl>
</section>`;

export const assistance = (repo, context) => `<section class="assist" aria-labelledby="assist-h">
<h2 id="assist-h">Need Help Improving Your Website?</h2>
<p>Get professional SEO assistance with technical issues, website performance, WordPress optimization and structured data implementation. ${context}</p>
<p class="row"><a class="button" href="pages/enquiry.html" data-cta="home">Discuss Your Project</a> ${ext(AUTHOR.linkedin, 'Connect on LinkedIn', 'linkedin')}</p>
<p class="muted">Stuck using this free toolkit? ${ext(`${repo}/issues`, 'Open an issue')} instead.</p>
</section>`;

export const footer = ({ up, app, about, repo, docs }) => `<p><strong>${esc(app)}</strong>, part of ${esc(ECOSYSTEM.name)}. ${esc(about)} Developed and maintained by <a href="${up}pages/about.html#author">${esc(AUTHOR.name)}</a>${AUTHOR.businessName ? `, ${esc(AUTHOR.businessName)}` : ''}.</p>
<nav aria-label="Toolkit"><ul>
<li><a href="${up || './'}#more-tools">Free SEO tools</a></li>
<li><a href="${up}${docs}">Documentation</a></li>
<li>${ext(repo, 'GitHub repository')}</li>
<li><a href="${up}pages/services.html" data-cta="footer">Professional services</a></li>
<li>${ext(AUTHOR.linkedin, 'LinkedIn', 'linkedin')}</li>
<li><a href="${up}pages/privacy.html">Privacy policy</a></li>
<li>${ext(`${repo}/blob/main/LICENSE`, 'MIT License')}</li>
</ul></nav>`;

export const authorSection = () => `<section id="author" aria-labelledby="author-h">
<h2 id="author-h">About the author</h2>
${AUTHOR.photo ? `<img class="photo" src="../${esc(AUTHOR.photo)}" alt="${esc(AUTHOR.name)}" width="96" height="96">` : ''}
<p><strong>${esc(AUTHOR.name)}</strong><br>${esc(AUTHOR.title)} · ${esc(AUTHOR.experience)}</p>
<p>Specializing in technical SEO, WordPress, WooCommerce, Core Web Vitals and structured data implementation.</p>
<p>${ext(AUTHOR.linkedin, 'LinkedIn profile', 'linkedin')} · ${ext(AUTHOR.github, 'GitHub profile')} · <a href="services.html" data-cta="author">Professional services</a></p>
${extraList()}
<p><a class="button" href="enquiry.html" data-cta="author">Discuss Your Project</a></p>
<h3>Open-source projects</h3>
<ul>${TOOLS.map((t) => `<li>${ext(t.repo, esc(t.name))}: ${esc(t.text)}</li>`).join('')}</ul>
</section>`;

const FAQ = [
  ['Do you guarantee rankings or traffic?', 'No. Nobody controls Google results. I can fix problems, improve pages and report what changed.'],
  ['How much does it cost?', 'It depends on the site and the work. Send the details and I will reply with a quote.'],
  ['Do I need to pay to use the free tools?', 'No. The tools and reports are free and open source, and nothing is held back to make you get in touch.'],
  ['What access will you need?', 'That is agreed for each project, for example Search Console or a CMS login. Do not send passwords in your first message.'],
];

export const servicesBody = () => `<h1>Professional SEO services</h1>
<p class="lead">I am ${esc(AUTHOR.name)}, an ${esc(AUTHOR.title)} with ${esc(AUTHOR.experience)}. I build these free tools and take on paid work for businesses and site owners who want the job done for them.</p>
<p class="row"><a class="button" href="enquiry.html" data-cta="services">Request a proposal</a> ${ext(AUTHOR.linkedin, 'Connect on LinkedIn', 'linkedin')}</p>
<h2>Expertise</h2>
<p>Technical SEO, on-page SEO, WordPress and e-commerce sites, performance and structured data.</p>
<h2>Services</h2>
<dl class="tools">${SERVICES.map(([name, text]) => `<dt><a href="enquiry.html?service=${encodeURIComponent(name)}">${esc(name)}</a></dt><dd>${esc(text)}</dd>`).join('')}</dl>
<h2>Problems I am usually asked about</h2>
<ul><li>Pages that are not indexed, or the wrong version showing in search.</li><li>Slow pages or failing Core Web Vitals.</li><li>WordPress or WooCommerce settings creating duplicate or thin pages.</li><li>Missing or broken structured data.</li><li>Traffic at risk during a redesign or move.</li></ul>
<h2>What you receive</h2>
<ul><li>A written list of findings with evidence, ordered by priority.</li><li>The changes made, or clear instructions if your developer makes them.</li><li>How to check each change yourself.</li></ul>
<h2>What to send</h2>
<ul><li>Your website address.</li><li>The problem or goal, in a few lines.</li><li>The platform, such as WordPress or Shopify, if you know it.</li><li>Any deadline or budget you have in mind.</li></ul>
<h2>How a project runs</h2>
<ol><li>You send the details.</li><li>I look at the site and ask any questions.</li><li>You get the proposed work and a quote in writing.</li><li>Once you agree, I do the work.</li><li>I report what changed and how to check it.</li></ol>
<h2>Questions</h2>
${FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}
<h2>Contact</h2>
<p>Use the <a href="enquiry.html">project enquiry form</a> or message me on ${ext(AUTHOR.linkedin, 'LinkedIn', 'linkedin')}.</p>
${extraList()}`;

const field = (label, control) => `<label>${label}${control}</label>`;
const select = (name, list) => `<select name="${name}">${list.map((v) => `<option>${esc(v)}</option>`).join('')}</select>`;

export const enquiryBody = () => `<h1>Project enquiry</h1>
<p class="notice"><strong>This form does not send anything.</strong> It writes your message so you can copy it and send it to me on LinkedIn. You can also ${ext(AUTHOR.linkedin, 'message me there directly', 'linkedin')}.</p>
<form id="enquiry" class="enquiry">
${field('Name', '<input name="name" autocomplete="name" maxlength="80" required>')}
${field('Email address (optional)', '<input name="email" type="email" autocomplete="email" maxlength="120">')}
${field('Website URL (optional)', '<input name="website" inputmode="url" autocomplete="url" maxlength="200">')}
${field('Required service', select('service', [...SERVICES.map(([n]) => n), 'Not sure yet']))}
${field('Project description', '<textarea name="description" rows="6" maxlength="1500" required></textarea>')}
${field('Estimated budget (optional)', '<input name="budget" maxlength="60">')}
${field('Preferred contact method', select('contact', ['LinkedIn', 'Email']))}
<p class="muted">Privacy: what you type stays on this page. It is not stored or transmitted by this site. If you send the message on LinkedIn, LinkedIn's privacy policy applies, and I use your details only to reply about your project.</p>
<p><button type="submit" disabled>Prepare my message</button></p>
</form>
<section id="prepared" hidden aria-labelledby="prepared-h">
<h2 id="prepared-h">Your message is ready, not sent</h2>
<p>Copy it, open my LinkedIn profile, choose Message (or Connect) and paste it.</p>
<textarea id="message" rows="10" readonly aria-label="Prepared message"></textarea>
<p class="row"><button type="button" id="copy">Copy message</button> ${ext(AUTHOR.linkedin, 'Open LinkedIn profile', 'enquiry', 'button')}</p>
</section>`;
