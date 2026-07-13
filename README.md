# CT21 Financing Site — Static Rebuild

Static rebuild of `financing.ct21investment.com` using [Eleventy](https://www.11ty.dev/).
Builds to plain HTML/CSS — no database, hostable on GitHub Pages.

## Run locally

```bash
npm install
npm run dev        # → http://localhost:8080  (live reload)
npm run build      # → production output in _site/
```

## Publish via GitHub

1. Push this folder to a GitHub repo (`main` branch).
2. Repo → **Settings → Pages → Source: "GitHub Actions"**.
3. Every push to `main` auto-builds and deploys
   (`.github/workflows/deploy.yml`). For a custom domain later, switch the
   workflow's build step to `npm run build` and set the domain in Pages
   settings.

## Where things live

```
src/
├── _data/
│   ├── site.js            ← contact details, nav labels, social links (EDIT HERE)
│   ├── testimonials.js    ← testimonial texts/photos/dates
│   └── calculators.js     ← calculator sidebar menu items
├── _includes/
│   ├── layouts/base.njk   ← page shell
│   └── partials/          ← nav, footer, testimony cards
├── css/site.css           ← styles approximated from screenshots
├── assets/img/            ← image files (original filenames kept)
├── english/               ← English pages ( /english/… )
│   └── news/posts/*.md    ← one markdown file per article
└── *.njk, news/           ← 中文 pages (site root) — structure ready, content pending
```

Adding a news post: copy any file in `src/english/news/posts/`, rename it
(filename = URL), set `title`, `date`, `thumb`, write the body. It appears on
the News grid automatically.

## Build status: what's done vs. pending

DONE (transcribed from the provided full-page screenshots):
- Header/nav (Home, News, Hot, Testimony, About Us, Contact Us, 中文 toggle)
- Homepage: hero, Hot Spot, "Loans for every stage of life", video tabs,
  calculator section shell, Our Services, Testimony, News, CTA
- Hot page, Testimony page (featured + grid), About Us (full text), News grid
- Footer: search box, contact block (Sussex St address), social icons
- Kevin's full testimonial

PENDING — each marked in the site with a red dashed box or striped image box:
1. **Logo file** — the blue 潮流/Century21/投资 header logo (text stand-in used;
   the supplied `unnamed.jpg` is the *Student Service Centre* logo, a
   different entity)
2. **Images not in the supplied set**: sunset-harbour "2023 Low Interest Rate"
   card; the three "Our Services" illustrations (house / car / line-art);
   briefcase icon; Jesse Leng's photo; most News thumbnails
3. **Two intro videos** (Mandarin + English ~0:42) — files or hosted URLs
4. **Calculator widget** — third-party embed code (or the provider name)
5. **Full testimonial texts** for Benny Zhou, Jesse Leng, Richard Yan
   (truncated in screenshots)
6. **News article bodies** (only titles/thumbnails were visible) + two
   truncated titles to confirm
7. **Contact Us page** — no screenshot provided
8. **Entire 中文 version** — no screenshots provided; structure is in place
9. **Footer search behaviour** — original mechanism unknown; static box for now
10. **Mobile screenshots** — responsive layout is a reasonable default,
    unverified against the original

## Known deviations

- Colours/fonts/spacing are close visual approximations (no CSS was
  available), not extracted values.
- Hero is a single static slide; original shows a carousel dot indicator.
- Card hover behaviour (grey title bar) inferred from mixed states in
  screenshots.
- Hot Spot / Our Services card link destinations are assumed (mapped to
  matching article stubs) — verify against the original.
