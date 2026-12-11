"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { blogCategories, type BlogCategory } from "@/lib/outclass/blog";

type BlogCard = {
  slug: string;
  category: BlogCategory;
  title: string;
  description: string;
  href: string;
  publishedAt: string;
  dateLabel: string;
  minutes: number;
};

const categories = Object.entries(blogCategories) as [BlogCategory, string][];

export function BlogIndex({ posts }: { posts: readonly BlogCard[] }) {
  const [category, setCategory] = useState<BlogCategory | "all">("all");
  const visiblePosts = category === "all" ? posts : posts.filter(post => post.category === category);
  return (
    <>
      <div className="oc-blog-filters" role="group" aria-label="Filter by audience">
        <button type="button" aria-pressed={category === "all"} onClick={() => setCategory("all")}>All</button>
        {categories.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={category === key} onClick={() => setCategory(key)}>
            {label}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">{visiblePosts.length} articles</p>
      <ul className="oc-blog-cards" aria-label="Articles">
        {visiblePosts.map(post => (
          <li key={post.slug}>
            <article>
              <a className="oc-blog-card" href={post.href}>
                <span className="oc-story-art" data-post={post.slug} aria-hidden="true" />
                <span className="oc-blog-category">{blogCategories[post.category]}</span>
                <h2>{post.title}</h2>
                <p>{post.description}</p>
                <div className="oc-blog-card-foot">
                  <div className="oc-blog-byline">
                    <time dateTime={post.publishedAt}>{post.dateLabel}</time>
                    <span>{post.minutes} min read</span>
                  </div>
                  <ArrowRight size={20} aria-hidden="true" />
                </div>
              </a>
            </article>
          </li>
        ))}
      </ul>
    </>
  );
}
