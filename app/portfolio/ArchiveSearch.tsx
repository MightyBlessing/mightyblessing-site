"use client";

import Link from "next/link";
import Form from "next/form";
import { useState } from "react";
import { projectShortcut, type ProjectFilters } from "@/lib/portfolio-filters";

type Props = { applied: ProjectFilters; categories: string[]; years: string[] };

export function ArchiveSearch({ applied, categories, years }: Props) {
  const [current, setCurrent] = useState(applied);
  const { query, category, year } = current;

  return <>
    <Form action="/portfolio#portfolio-archive" className="archive-search" role="search">
      <label className="archive-query">
        <span>프로젝트 검색</span>
        <input name="q" type="search" value={query} placeholder="프로젝트명, 장소, 업무 검색"
          onChange={event => setCurrent({ ...current, query: event.target.value })} />
      </label>
      <label>
        <span>행사 유형</span>
        <select name="category" value={category} onChange={event => setCurrent({ ...current, category: event.target.value })}>
          <option value="">전체 유형</option>
          {category && !categories.includes(category) && <option value={category}>{category}</option>}
          {categories.map(item => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label>
        <span>행사 연도</span>
        <select name="year" value={year} onChange={event => setCurrent({ ...current, year: event.target.value })}>
          <option value="">전체 연도</option>
          {year && !years.includes(year) && <option value={year}>{year}</option>}
          {years.map(item => <option key={item} value={item}>{item}년</option>)}
        </select>
      </label>
      <button type="submit">검색</button>
    </Form>
    <nav className="archive-shortcuts" aria-label="업무별 빠른 검색">
      {["공연 기획", "브랜드 행사", "QR 체크인", "관객 참여"].map(label => {
        const { active, href } = projectShortcut(label, current, applied);
        return <Link key={label} href={href} prefetch={false}
          aria-label={active ? `${label} 해제` : label} aria-current={active ? "true" : undefined}>
          {label}{active && <span aria-hidden="true"> ×</span>}
        </Link>;
      })}
    </nav>
  </>;
}
