import { HtmlBasePlugin } from "@11ty/eleventy";

export default function (eleventyConfig) {
  // Copy static assets straight through to the build
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/css": "css" });

  // Rewrites internal links when a pathPrefix is set (needed for
  // GitHub Pages project sites served from /<repo-name>/)
  eleventyConfig.addPlugin(HtmlBasePlugin);

  // News collections, newest first (by date in front matter)
  eleventyConfig.addCollection("newsEn", (api) =>
    api.getFilteredByGlob("src/english/news/posts/*.md").sort((a, b) => b.date - a.date)
  );
  eleventyConfig.addCollection("newsZh", (api) =>
    api.getFilteredByGlob("src/news/posts/*.md").sort((a, b) => b.date - a.date)
  );

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data",
    },
    // Set via CLI (--pathprefix=/repo-name/) or the deploy workflow;
    // harmless when unset for local dev / custom-domain hosting.
    pathPrefix: process.env.PATH_PREFIX || "/",
    templateFormats: ["njk", "md", "html"],
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
  };
}
