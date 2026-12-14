import fs from "fs";
import path from "path";
import matter from "gray-matter";
import type { PortfolioMediaAsset } from "./portfolio-media";
import { resolveContentMediaAsset } from "./content-media";
import {
  FEATURED_PORTFOLIO_ORDER_VALUES,
  normalizePortfolioFeaturedSelection,
  resolvePortfolioThumbnailUrl,
  type FeaturedPortfolioOrder,
} from "./portfolio-display";

const contentDir = path.join(process.cwd(), "content");

export type PortfolioStatus = "draft" | "published" | "archived";

export type PortfolioFrontmatter = {
  schemaVersion?: number;
  shortTitle?: string;
  shortRole?: string;
  compactIntro?: boolean;
  displayDate?: string;
  homeOrder?: number;
  railOrder?: number;
  homeHero?: boolean;
  excludedRoles?: string[];
  credits?: { name: string; role: string }[];
  title: string;
  slug: string;
  date: string;
  mediaId?: string;
  status?: PortfolioStatus;
  featured?: boolean;
  featured_order?: FeaturedPortfolioOrder;
  location?: string;
  partner?: string;
  summary: string;
  roles: string[];
  categories: string[];
  thumbnail?: string;
  heroMedia?: PortfolioMediaAsset;
  search_terms?: string[];
  goals?: string;
  scope?: string;
  our_role?: string;
  process?: string;
  metrics?: { label: string; value: string }[];
  testimonials?: { name: string; role: string; text: string }[];
  gallery?: PortfolioMediaAsset[];
  related_cases?: string[];
};

export type PortfolioEntry = { frontmatter: PortfolioFrontmatter; slug: string };

function shouldIncludePortfolio(frontmatter: PortfolioFrontmatter, includeUnpublished?: boolean) {
  return includeUnpublished || frontmatter.status === "published" || (
    process.env.NODE_ENV === "development" && frontmatter.status === "draft" && frontmatter.schemaVersion === 2
  );
}

export function normalizePortfolioFrontmatter(frontmatter: Partial<PortfolioFrontmatter>): PortfolioFrontmatter {
  const heroMedia = resolveContentMediaAsset(frontmatter.heroMedia);
  const gallery = (frontmatter.gallery || [])
    .map((item) => resolveContentMediaAsset(item))
    .filter((item): item is PortfolioMediaAsset => Boolean(item));
  const featuredSelection = normalizePortfolioFeaturedSelection(frontmatter);

  return {
    schemaVersion: frontmatter.schemaVersion,
    shortTitle: frontmatter.shortTitle,
    shortRole: frontmatter.shortRole,
    compactIntro: frontmatter.compactIntro === true || undefined,
    displayDate: frontmatter.displayDate,
    homeOrder: frontmatter.homeOrder,
    railOrder: frontmatter.railOrder,
    homeHero: frontmatter.homeHero,
    excludedRoles: frontmatter.excludedRoles || [],
    credits: (frontmatter.credits || []).map(({ name, role }) => ({ name, role })),
    title: frontmatter.title || "",
    slug: frontmatter.slug || "",
    date: frontmatter.date || "",
    mediaId: frontmatter.mediaId,
    status: frontmatter.status || "published",
    featured: featuredSelection.featured,
    featured_order: featuredSelection.featured_order,
    location: frontmatter.location,
    partner: frontmatter.partner,
    summary: frontmatter.summary || "",
    roles: frontmatter.roles || [],
    categories: frontmatter.categories || [],
    thumbnail: resolvePortfolioThumbnailUrl({
      ...frontmatter,
      heroMedia,
      gallery,
    }),
    heroMedia,
    search_terms: frontmatter.search_terms || [],
    goals: frontmatter.goals,
    scope: frontmatter.scope,
    our_role: frontmatter.our_role,
    process: frontmatter.process,
    metrics: frontmatter.metrics || [],
    testimonials: frontmatter.testimonials || [],
    gallery,
    related_cases: frontmatter.related_cases || [],
  };
}

export function getPortfolioSlugs(options: { includeUnpublished?: boolean } = {}): string[] {
  const dir = path.join(contentDir, "portfolio");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.replace(/\.md$/, ""))
    .filter((slug) => {
      const item = getPortfolioBySlug(slug, options);
      return Boolean(item);
    });
}

export function getPortfolioBySlug(
  slug: string,
  options: { includeUnpublished?: boolean } = {},
): { frontmatter: PortfolioFrontmatter; content: string } | null {
  if (!/^[a-zA-Z0-9가-힣-]+$/.test(slug)) return null;
  const fullPath = path.join(contentDir, "portfolio", `${slug}.md`);
  if (!fs.existsSync(fullPath)) return null;
  const raw = fs.readFileSync(fullPath, "utf-8");
  const { data, content } = matter(raw);
  const frontmatter = normalizePortfolioFrontmatter(data as Partial<PortfolioFrontmatter>);

  if (!shouldIncludePortfolio(frontmatter, options.includeUnpublished)) {
    return null;
  }

  return {
    frontmatter,
    content,
  };
}

function sortByDateDesc(items: PortfolioEntry[]) {
  return [...items].sort((a, b) => new Date(b.frontmatter.date).getTime() - new Date(a.frontmatter.date).getTime());
}

function sortFeatured(items: PortfolioEntry[]) {
  return [...items].sort((a, b) => {
    const orderA = a.frontmatter.featured_order ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.frontmatter.featured_order ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return new Date(b.frontmatter.date).getTime() - new Date(a.frontmatter.date).getTime();
  });
}

export function getAllPortfolios(options: { includeUnpublished?: boolean } = {}): PortfolioEntry[] {
  const slugs = getPortfolioSlugs(options);
  const items = slugs
    .map((slug) => {
      const item = getPortfolioBySlug(slug, options);
      if (!item) return null;
      return { frontmatter: item.frontmatter, slug };
    })
    .filter((x): x is PortfolioEntry => x !== null);

  return sortByDateDesc(items);
}

export function getFeaturedPortfolios(limit = 3): PortfolioEntry[] {
  const all = getAllPortfolios();
  const featuredByOrder = new Map<FeaturedPortfolioOrder, PortfolioEntry>();

  for (const item of sortFeatured(all.filter(({ frontmatter }) => frontmatter.featured))) {
    const featuredOrder = item.frontmatter.featured_order;
    if (featuredOrder === undefined || featuredByOrder.has(featuredOrder)) {
      continue;
    }

    featuredByOrder.set(featuredOrder, item);
  }

  const featured = FEATURED_PORTFOLIO_ORDER_VALUES.map((order) => featuredByOrder.get(order)).filter(
    (item): item is PortfolioEntry => item !== undefined,
  );

  if (featured.length >= limit) {
    return featured.slice(0, limit);
  }

  const fallback = all.filter((item) => !featured.some((featuredItem) => featuredItem.slug === item.slug));
  return [...featured, ...fallback].slice(0, limit);
}

export function getPortfolioCategories(): string[] {
  const categories = new Set<string>();

  for (const { frontmatter } of getAllPortfolios()) {
    for (const category of frontmatter.categories || []) {
      categories.add(category);
    }
  }

  return [...categories].sort((a, b) => a.localeCompare(b, "ko"));
}

function normalizeSearchValue(value: string): string {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

export function filterPortfolios({
  query = "",
  category = "",
}: {
  query?: string;
  category?: string;
} = {}): PortfolioEntry[] {
  const normalizedQuery = normalizeSearchValue(query);
  const normalizedCategory = normalizeSearchValue(category);

  return getAllPortfolios().filter(({ frontmatter }) => {
    const matchesCategory =
      !normalizedCategory ||
      (frontmatter.categories || []).some((item) => normalizeSearchValue(item) === normalizedCategory);

    if (!matchesCategory) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = normalizeSearchValue(
      [
        frontmatter.title,
        frontmatter.shortTitle || "",
        frontmatter.shortRole || "",
        ...(frontmatter.roles || []),
        ...(frontmatter.categories || []),
        ...(frontmatter.search_terms || []),
      ].join(" "),
    );

    return haystack.includes(normalizedQuery);
  });
}

export function searchPortfolios(query: string): PortfolioEntry[] {
  return filterPortfolios({ query });
}

export function getRelatedPortfolios(slug: string, limit = 2): PortfolioEntry[] {
  const current = getPortfolioBySlug(slug);
  if (!current) return [];

  const preferred = (current.frontmatter.related_cases || [])
    .map((relatedSlug) => {
      const item = getPortfolioBySlug(relatedSlug);
      if (!item) return null;
      return { slug: relatedSlug, frontmatter: item.frontmatter };
    })
    .filter((item): item is PortfolioEntry => item !== null);

  if (preferred.length > 0) {
    return preferred.slice(0, limit);
  }

  return getAllPortfolios()
    .filter((item) => item.slug !== slug)
    .slice(0, limit);
}
