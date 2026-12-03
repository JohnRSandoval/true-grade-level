import { blogPosts } from "./blog";
import { outclassPersonas } from "./personas";

type MarketingPage = { path: string; title: string; section: string; lastModified?: string };

export const marketingPages: readonly MarketingPage[] = [
  { path: "/", title: "Learn from what you already know.", section: "Map your skills" },
  { path: "/download", title: "Outclass for iPhone", section: "Get the app" },
  ...Object.values(outclassPersonas).map(persona => ({
    path: persona.path, title: persona.metaTitle, section: persona.audience,
  })),
  { path: "/tools/math-for-coding", title: "What Math Do You Need for Coding & AI?", section: "Free math checker" },
  { path: "/tools/esa-guide", title: "Homeschool ESA Funding Guide by State", section: "Free state guide" },
  { path: "/privacy", title: "Privacy Policy", section: "Outclass policies" },
  { path: "/terms", title: "Terms of Service", section: "Outclass policies" },
  { path: "/blog", title: "Notes on learning at your own pace.", section: "Outclass blog" },
  ...blogPosts.map(post => ({
    path: "/blog/" + post.slug, title: post.title, section: "Outclass blog", lastModified: post.publishedAt,
  })),
];
