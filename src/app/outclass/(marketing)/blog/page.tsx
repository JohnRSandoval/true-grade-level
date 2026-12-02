import { BlogIndex } from "@/components/outclass/marketing/BlogIndex";
import { blogDate, blogPosts, readingMinutes } from "@/lib/outclass/blog";
import { marketingPath, outclassMetadata } from "@/lib/outclass/marketing";
import "./blog.css";

const description = "Practical guides to finding grade levels, teaching gifted and asynchronous learners, and closing gaps in self-taught skills.";

export const metadata = outclassMetadata({ title: "Blog", description, path: "/blog" });

export default function OutclassBlogPage() {
  const posts = blogPosts.map(({ sections, ...post }) => ({
    ...post,
    href: marketingPath(`/blog/${post.slug}`),
    dateLabel: blogDate(post.publishedAt),
    minutes: readingMinutes({ ...post, sections }),
  }));

  return (
    <main className="oc-blog-index">
      <header className="oc-blog-index-intro">
        <h1>Outclass blog</h1>
        <p>{description}</p>
      </header>
      <BlogIndex posts={posts} />
    </main>
  );
}
