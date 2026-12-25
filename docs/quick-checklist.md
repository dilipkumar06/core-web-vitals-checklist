# Quick checklist

The short version of the checklist. The full 145 checks are in the [toolkit](https://dilipkumar06.github.io/core-web-vitals-checklist/pages/checklist.html).

Good means, at the 75th percentile of real visits: LCP 2.5 s or less, INP 200 ms or less, CLS 0.1 or less.

Look at field data first (Search Console or PageSpeed Insights). Lab scores help you debug, but they are not what real visitors got.

## LCP (loading)
- [ ] Find the LCP element before changing anything
- [ ] Server responds quickly, with caching in place
- [ ] LCP image is not lazy loaded and has `fetchpriority="high"`
- [ ] Image is correctly sized and compressed (WebP or AVIF)
- [ ] Render-blocking CSS and JavaScript are reduced

## INP (responsiveness)
- [ ] Unused plugins and third-party tags are removed
- [ ] Long JavaScript tasks are split up
- [ ] Heavy work is not run directly in click or input handlers
- [ ] Very large DOMs are trimmed

## CLS (stability)
- [ ] Images and videos have width and height
- [ ] Space is reserved for ads, embeds and banners
- [ ] Web fonts do not cause a large jump when they load
- [ ] Nothing is inserted above content the visitor is reading

Field data covers roughly the last 28 days, so fixes take time to show.
