import { Fragment } from "react";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { InlineCheckCTA } from "@/components/outclass/marketing/InlineCheckCTA";
import { JsonLd } from "@/components/outclass/seo/JsonLd";
import { blogCategories, blogDate, blogPosts, readingMinutes } from "@/lib/outclass/blog";
import { marketingPath, outclassCanonicalUrl, outclassImageUrl, outclassMetadata } from "@/lib/outclass/marketing";
import "../blog.css";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return blogPosts.map(({ slug }) => ({ slug }));
}

async function findPost({ params }: Props) {
  const { slug } = await params;
  const post = blogPosts.find(candidate => candidate.slug === slug);
  if (!post) notFound();
  return post;
}

export async function generateMetadata(props: Props) {
  const post = await findPost(props);
  const metadata = outclassMetadata({
    title: post.title,
    description: post.description,
    path: `/blog/${post.slug}`,
    type: "article",
  });
  return { ...metadata, openGraph: { ...metadata.openGraph, type: "article" as const, publishedTime: post.publishedAt } };
}

export default async function BlogArticlePage(props: Props) {
  const post = await findPost(props);
  const path = `/blog/${post.slug}`;
  const category = blogCategories[post.category];
  const middle = Math.ceil(post.sections.length / 2) - 1;
  const canonical = String(outclassCanonicalUrl(path));

  return (
    <main className="oc-blog-article">
      <JsonLd data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Article",
            headline: post.title,
            description: post.description,
            datePublished: post.publishedAt,
            author: { "@type": "Organization", name: "Outclass", url: String(outclassCanonicalUrl("/")) },
            publisher: { "@type": "Organization", name: "Outclass" },
            mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
            image: String(outclassImageUrl(path)),
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Outclass", item: String(outclassCanonicalUrl("/")) },
              { "@type": "ListItem", position: 2, name: "Blog", item: String(outclassCanonicalUrl("/blog")) },
              { "@type": "ListItem", position: 3, name: post.title, item: canonical },
            ],
          },
        ],
      }} />
      <nav aria-label="Blog"><a className="oc-blog-back" href={marketingPath("/blog")}>
        <ArrowLeft size={17} aria-hidden="true" /> All articles
      </a></nav>
      <article>
        <header className="oc-blog-article-header">
          <p className="oc-blog-category">{category}</p>
          <h1>{post.title}</h1>
          <p className="oc-blog-deck">{post.description}</p>
          <div className="oc-blog-byline">
            <time dateTime={post.publishedAt}>{blogDate(post.publishedAt)}</time>
            <span>{readingMinutes(post)} min read</span>
          </div>
          <div className="oc-story-art" data-post={post.slug} aria-hidden="true" />
        </header>
        <div className="oc-blog-prose">
          {post.sections.map((section, index) => (
            <Fragment key={section.heading}>
              <section>
                <h2>{section.heading}</h2>
                {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
                {section.list && <ul>{section.list.map(item => <li key={item}>{item}</li>)}</ul>}
                {section.code && <pre tabIndex={0} aria-label="JavaScript example"><code>{section.code}</code></pre>}
                {section.source && <p className="oc-blog-source"><a href={section.source.href}>{section.source.label}</a></p>}
                {section.related && <p className="oc-blog-source"><a href={marketingPath(section.related.href)}>{section.related.label}</a></p>}
              </section>
              {index === middle && <InlineCheckCTA slug={post.slug} />}
            </Fragment>
          ))}
        </div>
        <InlineCheckCTA slug={post.slug} closing />
      </article>
    </main>
  );
}
