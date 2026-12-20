export function seo(title: string, description: string) {
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}

/** Head for signed-in portal pages: titled, but kept out of search results. */
export function portalHead(title: string) {
  const full = `${title} — R²S Careers LMS`;
  const description = `${title} in the R²S Careers learning portal.`;
  return { meta: [...seo(full, description).meta, { name: "robots", content: "noindex" }] };
}
