# Core Web Vitals Toolkit

Free, open-source Core Web Vitals checklist and website performance optimization toolkit for SEO professionals and web developers.

Need this done for you? [Message me on LinkedIn](https://www.linkedin.com/in/dilipkumar06/).

Site: https://dilipkumar06.github.io/core-web-vitals-checklist/

![Home page](assets/images/screenshot-home.png)

[Documentation](https://dilipkumar06.github.io/core-web-vitals-checklist/pages/docs.html) · [Contributing](CONTRIBUTING.md)

## Features

- 145 checks across LCP, INP, CLS, server response, images, CSS and JavaScript, fonts, caching, WordPress, WooCommerce and testing
- Separate mobile and desktop progress for several websites, with notes, filters, import and export
- PageSpeed Insights analyzer and bulk testing of up to 25 URLs
- Saved results, before and after comparison, trends and performance budgets
- Reports as PDF, CSV, JSON, Markdown, HTML or print
- Guides for 13 platforms
- Browser extension, Lighthouse CI example and real user monitoring example

No account, no analytics. Data stays in your browser.

| Checklist | Analyzer |
|---|---|
| ![Checklist](assets/images/screenshot-checklist.png) | ![Analyzer](assets/images/screenshot-analyzer.png) |

## Core Web Vitals

| Metric | Good | Needs improvement | Poor |
|---|---|---|---|
| LCP | 2.5 s or less | over 2.5 s up to 4 s | over 4 s |
| INP | 200 ms or less | over 200 ms up to 500 ms | over 500 ms |
| CLS | 0.1 or less | over 0.1 up to 0.25 | over 0.25 |

Judged at the 75th percentile of real visits over 28 days. Completing the checklist is not a performance score, and a Lighthouse score is not the assessment. The short version of the checklist is in [docs/quick-checklist.md](docs/quick-checklist.md).

## Getting started

Needs [Node.js](https://nodejs.org) 22 or newer. There are no packages to install.

```bash
git clone https://github.com/dilipkumar06/core-web-vitals-checklist.git
cd core-web-vitals-checklist
npm run serve
```

Open the address it prints.

## Configuration

A PageSpeed Insights API key is optional but recommended, because requests without one often hit Google's shared quota.

1. In Google Cloud Console, enable the PageSpeed Insights API and create an API key.
2. Restrict the key to that API and to your site's address.
3. Paste it into the analyzer. It is kept only in your browser and only if you ask.

Do not commit a key. For a custom domain, build with `SITE_URL=https://example.com/ npm run build` and add the domain in the Pages settings.

## Development

```bash
npm run build   # regenerate pages, data and sitemap
npm test        # logic tests
npm run check   # links, anchors and page metadata
```

HTML, `data/` and `sitemap.xml` are generated. Edit `scripts/` and `assets/`, build, and commit the output. CI fails if they differ.

## Structure

| Path | Contents |
|---|---|
| `scripts/checks/` | Checklist source |
| `scripts/content/` | Platform guides, FAQ, changelog page |
| `scripts/build.mjs` | Page generator |
| `assets/js/lib/` | Logic without the DOM, covered by tests |
| `assets/js/pages/` | One script per interactive page |
| `data/` | Checklist, thresholds, platforms and audit mapping as JSON |
| `extension/` | Manifest V3 extension |
| `integrations/` | Lighthouse CI and real user monitoring |

## Deployment

Every push to `main` deploys the site with the "Deploy to GitHub Pages" workflow. In a fork, first open Settings, Pages and set Source to "GitHub Actions".

## Limitations

- PageSpeed Insights can only test public pages and applies quotas.
- There is no server: no scheduled testing, shared projects or monitoring endpoint.
- Saved data is per browser. Use export to move or back it up.
- PDF reports use a basic built-in font; characters outside Latin-1 appear as `?`.
- Tested in Chromium. Firefox, Safari and real phones have not been tested.
- The extension has not been published to a store.

## Roadmap

- Test in Firefox and Safari
- Optional CrUX History API trends
- Translations

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) and [PRIVACY.md](PRIVACY.md).

## References

- [web.dev: Web Vitals](https://web.dev/articles/vitals)
- [Chrome UX Report](https://developer.chrome.com/docs/crux)
- [PageSpeed Insights API](https://developers.google.com/speed/docs/insights/v5/get-started)
- [Lighthouse](https://developer.chrome.com/docs/lighthouse/overview)

## License

[MIT](LICENSE)

## Author and services

**Dilip Kumar**, SEO & Website Optimization Specialist, 6+ years in SEO. [LinkedIn](https://www.linkedin.com/in/dilipkumar06/) · [GitHub](https://github.com/dilipkumar06/)

Need help improving your Core Web Vitals? I take on website performance optimization work. Services include technical and on-page SEO, WordPress, WooCommerce and e-commerce SEO, Core Web Vitals and speed optimization, structured data, SEO audits, crawling and indexing, website migration, local SEO, consulting and ongoing maintenance.

[Discuss your project on LinkedIn](https://www.linkedin.com/in/dilipkumar06/) or read about the [services](https://dilipkumar06.github.io/core-web-vitals-checklist/pages/services.html). Stuck using this toolkit? [Open an issue](https://github.com/dilipkumar06/core-web-vitals-checklist/issues); that is free.

## Related open-source projects

- [Schema Markup Toolkit](https://github.com/dilipkumar06/schema-markup-templates) ([live app](https://dilipkumar06.github.io/schema-markup-templates/))
- [WordPress SEO Toolkit](https://github.com/dilipkumar06/wordpress-seo-checklist) ([live app](https://dilipkumar06.github.io/wordpress-seo-checklist/))
