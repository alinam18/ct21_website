# CT21 Financing Site — Static Rebuild

Static rebuild of `financing.ct21investment.com` using [Eleventy](https://www.11ty.dev/).

## Run locally
```bash
npm install
npm run dev      # → http://localhost:8080
npm run build    # → _site/
```

## Publish via GitHub
Push to a repo's `main` branch → Settings → Pages → Source: "GitHub Actions".
The included workflow builds & deploys on every push. For a custom domain,
change the workflow build step to `npm run build` and set the domain in Pages.

## Structure
```
src/_data/site.js           contact details, nav labels (EDIT HERE)
src/_data/testimonials.js   testimonial texts (bilingual)
src/assets/js/calc.js       18 interactive calculators (bilingual)
src/english/…               English site (/english/…)
src/*.njk, src/news/…       中文 site (root URLs)
…/news/posts/*.md           one markdown file per article
```

## Interactive calculators
All 18 calculators from the original sidebar are implemented natively in
vanilla JS (no third-party embed needed): borrowing power, NSW stamp duty,
buying/selling costs, repayments, payoff time, lump sum, income tax, credit
card, split loan, comparison rate, reverse mortgage, term deposit, offset,
honeymoon, leasing, loan comparison, budget planner.
**Important:** NSW duty brackets and income tax rates are 2024–25 figures
hard-coded in `calc.js` — review annually. Every panel carries a
"estimates only, not financial advice" disclaimer. Borrowing power uses a
+3% assessment buffer and a 3.8%/month credit-card-limit factor, which are
standard industry approximations.

## Content provenance — READ BEFORE PUBLISHING
- **Transcribed verbatim from screenshots:** all headings/UI text, About Us
  (EN), Kevin's testimonial, contact details, calculator menu.
- **AI-DRAFTED (marked with an HTML comment in each file):** all 13 news
  article bodies. Written from the titles; review, edit, and set real dates.
  Two truncated titles were completed by inference (small-business article
  "…碰壁", outlook article "…for 2023?") — confirm both.
- **Translated by AI:** the entire 中文 site mirrors the English template.
  If the original 中文 site had its own official wording (About Us,
  testimonials, articles), send screenshots and it will replace the
  translations.
- **NOT fabricated (still pending):** full texts of Benny Zhou / Jesse Leng /
  Richard Yan testimonials, Jesse Leng's photo, the two intro videos, the
  original header logo, and the original Services/News images (owned photos
  are standing in — swap in `src/…` when recovered).
- **Contact page**: designed fresh (no screenshot existed). Form posts to
  Formspree — replace `YOUR_FORM_ID` in both contact pages after creating a
  free form at formspree.io.
