import lcp from './lcp.mjs'; import inp from './inp.mjs'; import cls from './cls.mjs';
import server from './server.mjs'; import images from './images.mjs'; import cssjs from './cssjs.mjs';
import fonts from './fonts.mjs'; import cache from './cache.mjs'; import wordpress from './wordpress.mjs';
import woocommerce from './woocommerce.mjs'; import testing from './testing.mjs';
import { REFS } from './refs.mjs';

export const CATEGORIES = [
  ['lcp', 'Largest Contentful Paint', 'LCP', lcp], ['inp', 'Interaction to Next Paint', 'INP', inp],
  ['cls', 'Cumulative Layout Shift', 'CLS', cls], ['ttfb', 'Server response and TTFB', 'TTFB', server],
  ['img', 'Image optimisation', 'LCP', images], ['code', 'CSS and JavaScript', 'LCP, INP', cssjs],
  ['font', 'Font optimisation', 'LCP, CLS', fonts], ['cache', 'Caching and CDN', 'TTFB, LCP', cache],
  ['wp', 'WordPress', 'LCP, INP, TTFB', wordpress], ['woo', 'WooCommerce', 'LCP, INP', woocommerce],
  ['test', 'Testing and monitoring', 'LCP, INP, CLS', testing],
];
const PRIORITY = { C: 'Critical', H: 'High', M: 'Medium', L: 'Low' };
const DIFFICULTY = { E: 'Easy', M: 'Moderate', H: 'Hard' };

// Hosted builders do not give access to these settings, so their filtered lists leave them out.
const HOSTED_EXCLUDED = new Set(['TTFB-02', 'TTFB-04', 'TTFB-08', 'TTFB-09', 'TTFB-10', 'CODE-01', 'CODE-02', 'CODE-03', 'CODE-13', 'CODE-14',
  'CACHE-01', 'CACHE-02', 'CACHE-03', 'CACHE-04', 'CACHE-05', 'CACHE-06', 'CACHE-07', 'CACHE-08', 'CACHE-10']);
const SELF_MANAGED = ['wp', 'woo', 'magento', 'nextjs', 'react', 'vue', 'angular', 'html', 'php'];

export function allChecks() {
  return CATEGORIES.flatMap(([cat, name, metric, list]) => list.map(([title, p, d, platforms, description, why, identify, fix, verify, extra], i) => ({
    id: `${cat.toUpperCase()}-${String(i + 1).padStart(2, '0')}`,
    title, category: cat, categoryName: name, description, why, metric,
    priority: PRIORITY[p], difficulty: DIFFICULTY[d],
    platforms: platforms === 'all' && HOSTED_EXCLUDED.has(`${cat.toUpperCase()}-${String(i + 1).padStart(2, '0')}`) ? SELF_MANAGED : platforms.split(','),
    identify, fix, verify, code: extra.code ?? '', reference: REFS[extra.r], audits: extra.a ?? [],
    verification: extra.a?.length ? 'Automated hint available' : 'Manual',
  })));
}
