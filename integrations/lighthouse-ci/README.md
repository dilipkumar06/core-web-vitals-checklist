# Lighthouse CI

1. Copy `lighthouserc.json` to your project root and replace the URL with a site you own or are allowed to test.
2. Copy `lighthouse-workflow.yml` to `.github/workflows/`.
3. Adjust the limits. A failed `error` assertion fails the pull request, which is how regressions are caught.

Results are lab data. They are not the Core Web Vitals assessment.
