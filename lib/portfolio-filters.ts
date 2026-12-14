export const normalizeProjectTerm = (value: string) => value.normalize("NFKC").toLowerCase().replace(/[\s,·]+/g, "")
  .replace(/위러브/g, "welove").replace(/라이브텍스트/g, "livetext").replace(/포도나무/g, "grapetree")
  .replace(/컨퍼런스/g, "콘퍼런스").replace(/장신대(학교)?/g, "장로회신학대학교");

export type ProjectFilters = { query: string; category: string; year: string };

export function projectShortcut(label: string, current: ProjectFilters, applied: ProjectFilters) {
  const field = label === "브랜드 행사" ? "category" : "query";
  const matches = (value: string) => normalizeProjectTerm(value) === normalizeProjectTerm(label);
  const active = matches(applied[field]) && matches(current[field]);
  const next = { ...current };
  next[field] = active ? "" : label;
  return { active, href: projectFilterHref(next) };
}

export function projectFilterHref({ query = "", category, year }: Partial<ProjectFilters>) {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (category) params.set("category", category);
  if (year) params.set("year", year);
  return `/portfolio${params.size ? "?" + params : ""}#portfolio-archive`;
}
