import { RestoreResult, ResultLink } from "@/components/redesign/ArchiveNavigation";
import { ArchiveSearch } from "./ArchiveSearch";
import type { Metadata } from "next";
import Link from "next/link";
import { getAllPortfolios } from "@/lib/content";
import { groupProjectsByYear, homeProjectTitle, imageSrcSet, projectArchiveDate, projectDisplayDate, projectRoleLine, selectArchiveHighlights, selectIndexProjects, toProjectLink } from "@/lib/project-presentation";
import { getReviewPhoto } from "@/lib/review-photos";
import { normalizeProjectTerm, projectFilterHref, type ProjectFilters } from "@/lib/portfolio-filters";
import { buildPageMetadata } from "@/lib/seo";
import { projectSearchMatch, searchOverviews, searchProjects, suggestProjectSearch } from "@/lib/project-search";
import { productNames } from "@/lib/product-content-types";

type Props = { searchParams: Promise<{ q?: string | string[]; category?: string | string[]; year?: string | string[]; page?: string | string[] }> };
const param = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value || "").trim();

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  return buildPageMetadata({
    title: "공연·행사 제작과 운영 사례",
    description: "콘서트와 투어, 예배와 집회, 브랜드 행사에서 마이티블레싱이 맡은 일을 현장 사진과 함께 소개합니다.",
    path: "/portfolio",
    keywords: ["공연 프로젝트", "행사 운영 사례", "프로젝트 포트폴리오"],
    // Internal search/filter variants should not become duplicate search results.
    noIndex: Boolean(param(params.q) || param(params.category) || param(params.year) || param(params.page)),
  });
}

export default async function Portfolio({ searchParams }: Props) {
  const params = await searchParams;
  const query = param(params.q);
  const category = param(params.category);
  const year = param(params.year);
  const all = getAllPortfolios();
  const index = selectIndexProjects(all);
  const categories = [...new Set(index.flatMap(({ frontmatter }) => frontmatter.categories))].sort();
  const years = [...new Set(index.map(entry => toProjectLink(entry).year))].sort().reverse();
  const filters = { query, category, year };
  const matches = searchProjects(index, filters);
  const overviews = searchOverviews(all, filters);
  const empty = !matches.length && !overviews.length;
  const suggestion = empty ? suggestProjectSearch(query) : null;
  const relatedFilters = suggestion && { ...filters, query: suggestion.topic };
  const relatedHref = relatedFilters && searchProjects(index, relatedFilters).length
    ? projectFilterHref(relatedFilters) : null;
  const showSuggestion = Boolean(relatedHref || suggestion?.product);
  const combined = Object.values(filters).filter(Boolean).length > 1;
  const alternatives = empty && combined ? (["query", "category", "year"] as const).flatMap(field => {
    const value = filters[field];
    if (!value) return [];
    const single: ProjectFilters = { query: "", category: "", year: "", [field]: value };
    if (!searchProjects(index, single).length && !searchOverviews(all, single).length) return [];
    return [{ label: field === "year" ? `${value}년` : value, href: projectFilterHref(single) }];
  }) : [];
  const tourPhoto = /^(꽃장식|조화|조화제작)$/.test(normalizeProjectTerm(query)) ? "r3072" : "r3069";
  const filtered = Boolean(query || category || year);
  const featured = filtered ? [] : selectArchiveHighlights(index);
  const groups = groupProjectsByYear(matches.map((project) => ({ ...project, year: toProjectLink(project).year })));

  return <div className="site-archive">
    <div className="archive-content">
      <header className="archive-heading"><span className="section-label">PROJECT ARCHIVE</span><h1>함께한 프로젝트<span>{index.length}</span></h1>{featured.length > 0 && <Link href="#portfolio-archive">전체 목록 보기 <span aria-hidden="true">↓</span></Link>}</header>
      {featured.length > 0 && <section className="archive-featured" aria-labelledby="archive-featured-title">
        <div className="archive-featured-heading">
          <h2 id="archive-featured-title">대표 프로젝트</h2>
        </div>
        <div className="archive-featured-grid">
          {featured.map(entry => {
            const project = toProjectLink(entry);
            const photo = getReviewPhoto(project.image);
            const poster = entry.frontmatter.heroMedia?.caption?.includes("공식 포스터");
            return <ResultLink kind="featured-card" slug={project.slug} key={project.slug}>
              <div className="archive-featured-cover">
                {/* A responsive, pre-encoded derivative of the project's own cover. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={project.image} srcSet={imageSrcSet(project.image)}
                  sizes="(max-width: 639px) 104px, (max-width: 1023px) 30vw, 22vw"
                  width={photo?.width || 1200} height={photo?.height || 800} alt={poster ? project.alt : ""}
                  style={photo && photo.height > photo.width ? { objectFit: "contain" } : undefined} />
              </div>
              <div className="archive-featured-copy">
                <p>{entry.frontmatter.categories[0]} · {project.year}{poster && " · 공식 포스터"}</p>
                <h3>{homeProjectTitle(project)} <span aria-hidden="true">↗</span></h3>
                <p>{projectRoleLine(entry.frontmatter)}</p>
              </div>
            </ResultLink>;
          })}
        </div>
      </section>}
      <section id="portfolio-archive" tabIndex={-1} aria-label="전체 프로젝트 목록">
        <RestoreResult />
        <ArchiveSearch key={JSON.stringify([query, category, year])}
          applied={filters} categories={categories} years={years} />
        <div className="archive-result">
          <p role="status">{!filtered ? `전체 ${index.length}개 프로젝트`
            : overviews.length ? `프로젝트 ${matches.length}건 · 관련 모음 ${overviews.length}건`
            : `검색 결과 ${matches.length}건`}</p>
          {filtered && <Link href="/portfolio#portfolio-archive">검색 초기화 ×</Link>}
        </div>
        {overviews.length > 0 && <section className="archive-overviews" aria-labelledby="archive-overviews-title">
          <h2 id="archive-overviews-title">관련 사례 모음</h2>
          {overviews.map(entry => {
            const project = toProjectLink(entry);
            const image = entry.frontmatter.gallery?.find(photo => photo.url === `/media/events/${tourPhoto}-1920.webp`)?.url || project.image;
            return <ResultLink key={entry.slug} slug={entry.slug} count={matches.length} kind="overview">
              {image && <div className="archive-overview-photo">
                {/* eslint-disable-next-line @next/next/no-img-element -- Existing responsive project photo. */}
                <img src={image} srcSet={imageSrcSet(image)} sizes="(max-width: 767px) 78px, 114px" alt="" />
              </div>}
              <div><span>{project.title} · {projectDisplayDate(entry.frontmatter)}</span>
                <h3>{projectRoleLine(entry.frontmatter)}</h3></div>
              <span className="archive-overview-link"><span>전체 사례 보기 </span>↗</span>
            </ResultLink>;
          })}
        </section>}
        {groups.map((group) => <section className="archive-year" key={group.year} aria-labelledby={`year-${group.year}`}><h2 id={`year-${group.year}`}>{group.year}<span>{group.projects.length}</span></h2><div>{group.projects.map(entry => {
          const { slug, frontmatter: project } = entry;
          const match = projectSearchMatch(entry, query);
          const row = <>
            <span className="archive-date">{projectArchiveDate(project)}</span>
            <div><h3>{homeProjectTitle(toProjectLink(entry))}</h3>{project.location && <p>{project.location}</p>}</div>
            <span className="archive-scope">
              <span className="archive-description">{projectRoleLine(project)}</span>
              {match && <span className="archive-match">{match}</span>}
            </span>
            <span className="archive-arrow" aria-hidden="true">↗</span>
          </>;
          return <ResultLink slug={slug} count={filtered ? matches.length : undefined} key={slug}>{row}</ResultLink>;
        })}</div></section>)}
        {empty && <div className="archive-empty">
          <h2>{combined ? "선택한 조건에 모두 맞는 프로젝트가 없습니다." : "검색 결과가 없습니다."}</h2>
          {alternatives.length ? <>
            <p>한 가지 조건으로 다시 찾아보세요.</p>
            <div className="archive-alternatives">{alternatives.map(({ label, href }) =>
              <Link key={href} href={href} prefetch={false}>{label}만 보기 <span aria-hidden="true">→</span></Link>
            )}</div>
          </> : !showSuggestion && <p>다른 검색어를 입력하거나 행사 유형과 연도를 바꿔 보세요.</p>}
          {suggestion && showSuggestion && <div className="archive-suggestion">
            <p>{suggestion.prompt}</p>
            <div className="archive-alternatives">
              {suggestion.product && <Link href={`/products#${suggestion.product}`}>{productNames[suggestion.product]} 알아보기 <span aria-hidden="true">→</span></Link>}
              {relatedHref && <Link href={relatedHref}>{suggestion.topic} 사례 보기 <span aria-hidden="true">→</span></Link>}
            </div>
          </div>}
        </div>}
      </section>
      <div className="archive-contact"><Link href="/inquiry" className="text-link">프로젝트 문의 ↗</Link></div>
    </div>
  </div>;
}
