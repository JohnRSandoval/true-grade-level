"use client";

import { track } from "@/lib/outclass/analytics";

import { ArrowUpRight, Search } from "lucide-react";
import { useState } from "react";
import { esaPrograms } from "@/lib/outclass/esa-programs";

type Filter = "all" | "featured" | "specific";

export function EsaStateDirectory() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const term = query.toLowerCase().trim().replace(/\s+/g, " ");
  const exactStateCode = esaPrograms.some(program => program.code.toLowerCase() === term);
  const results = esaPrograms.filter(program => {
    const stateMatches = exactStateCode
      ? program.code.toLowerCase() === term
      : program.state.toLowerCase().includes(term);
    const filterMatches = filter === "all" || (
      filter === "featured" ? program.featured : program.eligibility === filter
    );
    return stateMatches && filterMatches;
  });

  return (
    <section className="oc-esa-directory" aria-label="State education savings account programs">
      <div className="oc-esa-controls">
        <label>
          Search by state
          <span className="oc-esa-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={query}
              placeholder="State or abbreviation"
              onChange={event => {
                if (!query && event.currentTarget.value) track("tool_interaction", { method: "try" });
                setQuery(event.currentTarget.value);
              }}
            />
          </span>
        </label>
        <label>
          Show programs
          <select value={filter} onChange={event => {
            track("tool_interaction", { method: "filter" });
            const value = event.currentTarget.value;
            if (value === "all" || value === "featured" || value === "specific") setFilter(value);
          }}>
            <option value="all">All programs</option>
            <option value="featured">Featured programs</option>
            <option value="specific">Specific eligibility</option>
          </select>
        </label>
      </div>
      <p className="oc-esa-count" aria-live="polite">
        {results.length} {results.length === 1 ? "program" : "programs"} found
      </p>
      {results.length ? (
        <ul className="oc-esa-results">
          {results.map(program => (
            <li key={program.code}>
              <div className="oc-esa-state">
                <span>{program.code}</span>
                <h2>{program.state}</h2>
              </div>
              <div className="oc-esa-program">
                <h3>{program.name}</h3>
                <p>{program.note}</p>
              </div>
              <a href={program.source} aria-label={`Official guidance for ${program.state}`}>
                Official guidance <ArrowUpRight aria-hidden="true" size={15} />
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="oc-esa-empty">No programs match these filters. Try another state or choose all programs.</p>
      )}
    </section>
  );
}
