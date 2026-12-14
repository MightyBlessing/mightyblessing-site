import type { PortfolioEntry } from "./content";
import { getProjectProducts } from "./product-projects";
import { projectRoleLine, toProjectLink } from "./project-presentation";

import { normalizeProjectTerm as normalize, type ProjectFilters } from "./portfolio-filters";

// These are next steps for an empty search, never evidence that a project
// included a given service. Keep the original query and filters intact.
export function suggestProjectSearch(query: string) {
  const term = normalize(query);
  if (/^(관객|청중|참가자|실시간)?(질문|질문접수|질문송출|질의응답|q&a|qna)$/.test(term)) {
    return { prompt: "관객 질문을 화면에 띄우고 싶으신가요?", topic: "관객 참여", product: "live-text" } as const;
  }
  if (/^(현장|행사|참가자)?(등록대|접수대|명단조회|수동체크인|등록데스크)$/.test(term)) {
    return { prompt: "신청 명단으로 입장을 확인하고 싶으신가요?", topic: "등록 부스", product: "grapetree" } as const;
  }
  if (/^(신제품|제품공개|신제품(공개|발표|론칭|런칭)(회|행사)?)$/.test(term)) {
    return { prompt: "브랜드를 소개한 다른 행사를 살펴보세요.", topic: "브랜드 행사" } as const;
  }
  return null;
}

function matchesWork(text: string, term: string) {
  const field = normalize(text);
  return field.includes(term)
    || (term === "영상송출" && field.includes("영상자막송출"))
    || (term === "입장관리" && field.includes("입장안내"));
}

// These phrases describe a combination of duties. Only expand them against
// the recorded work, never against event titles, categories or venue names.
function matchingRoles(roles: string[], term: string) {
  if (term === "기획연출") {
    const planning = roles.find(role => role.includes("기획"));
    const direction = roles.find(role => role.includes("연출"));
    if (planning && direction) return [...new Set([planning, direction])];
  }
  return roles.filter(role => {
    if (matchesWork(role, term)) return true;
    const duty = normalize(role);
    if (term === "입장관리") return duty.includes("입장운영");
    if (term === "현장운영" || term === "현장진행") {
      return /(현장연출|관객운영|입장운영|행사운영|공연진행|패널토크운영|투어운영)/.test(duty);
    }
    return false;
  });
}

function matchingUsage(entry: PortfolioEntry, term: string) {
  return getProjectProducts(entry.slug).find(({ product, usage }) =>
    [product.name, product.label, usage].some(text => normalize(text).includes(term))
    || ((term === "qr체크인" || term === "qr입장") && usage.includes("QR") && usage.includes("체크인")));
}

// Only show reviewed descriptions of work. Other search aliases (including
// spelling variants) are for matching, never for display as duties.
const detailLabels = [
  "입장 팔찌", "QR 코드", "인터파크 모바일 티켓", "이벤터스 사전 등록", "접수 부스",
  "좌석 표시", "구역별 대기 장소", "안내 데스크", "녹음용 마이크", "운영석", "VIP 초청",
];

export function projectSearchScope(entry: PortfolioEntry, query: string) {
  const { roles, our_role } = entry.frontmatter;
  const term = normalize(query);
  if (term) {
    const match = matchingUsage(entry, term);
    if (match) return match.usage;
    const relevant = matchingRoles(roles, term);
    if (relevant.length) return relevant.slice(0, 2).join(" · ");
    if (entry.frontmatter.shortRole && matchesWork(entry.frontmatter.shortRole, term)) return projectRoleLine(entry.frontmatter);
    const sentence = our_role?.split(/(?<=\.)\s+/).find(line => matchesWork(line, term));
    if (sentence) return sentence;
    const label = detailLabels.find(text => entry.frontmatter.search_terms?.includes(text) && matchesWork(text, term));
    if (label) return label;
  }
  return projectRoleLine(entry.frontmatter);
}

// An overview is a separate way into the same events. Match its own name
// and editorial aliases, but apply type and year to the individual events.
export function searchOverviews(all: PortfolioEntry[], { query, category, year }: ProjectFilters) {
  const term = normalize(query);
  if (!term) return [];
  const events = all.filter(({ frontmatter }) => frontmatter.schemaVersion === 2 && frontmatter.status === "published");
  return all.filter(({ frontmatter: project }) => {
    if (project.schemaVersion === 2 || project.status !== "published") return false;
    const aliases = [project.title, project.shortTitle, ...(project.search_terms || [])];
    if (!aliases.some(alias => alias && normalize(alias) === term)) return false;
    const members = events.filter(entry => project.related_cases?.includes(entry.slug));
    const matching = searchProjects(members, { query });
    // Some details (e.g. the tour's flower arrangements) are only documented
    // in the overview. For specific duties respect the year of the actual match.
    return searchProjects(matching.length ? matching : members, { category, year }).length > 0;
  });
}

// Keep the editorial line visible even when many results share the same duty.
export function projectSearchMatch(entry: PortfolioEntry, query: string) {
  const term = normalize(query);
  if (!term) return "";
  const line = normalize(projectRoleLine(entry.frontmatter));
  if (matchesWork(line, term)) return "";
  const scope = projectSearchScope(entry, query);
  return line.includes(normalize(scope)) ? "" : scope;
}

/** Takes an already publication-filtered index; never widens that scope. */
export function searchProjects(projects: PortfolioEntry[], { query = "", category = "", year = "" }: { query?: string; category?: string; year?: string }) {
  const term = normalize(query);
  return projects.filter(entry => {
    const project = entry.frontmatter;
    const fields = [project.title, project.shortTitle, project.location, project.our_role, project.shortRole, ...project.categories, ...(project.search_terms || [])];
    return (!term || fields.some(field => field && matchesWork(field, term)) || matchingRoles(project.roles, term).length > 0 || matchingUsage(entry, term))
      && (!category || project.categories.some(item => normalize(item) === normalize(category)))
      && (!year || toProjectLink(entry).year === year);
  });
}
