"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useEffectEvent, useLayoutEffect, useState, type ReactNode } from "react";

type EntryKind = "row" | "overview" | "featured-card";
type ResultOrigin = { detail: string; href: string; kind: EntryKind; count?: number; top: number; returning?: boolean };
const ArchiveContext = createContext<{
  origin: ResultOrigin | null;
  remember: (origin: ResultOrigin | null) => void;
} | null>(null);

// Only a same-tab navigation from the archive creates a return trip.
// Direct visits, copied links and new tabs keep the ordinary archive link.
export function ArchiveNavigation({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [origin, remember] = useState<ResultOrigin | null>(null);
  const [previous, setPrevious] = useState(path);
  if (previous !== path) {
    setPrevious(path);
    if (origin && path !== origin.detail) {
      remember(path === "/portfolio" && previous === origin.detail ? { ...origin, returning: true } : null);
    }
  }
  // Attach the trip only to the entry created by ResultLink. A new visit to
  // the same slug via the rail or another project has its own history entry.
  useLayoutEffect(() => {
    if (origin?.detail === path && !origin.returning && !history.state?.mbResult) {
      history.replaceState({ ...history.state, mbResult: origin }, "");
    }
  }, [origin, path]);
  const restore = useEffectEvent((event: PopStateEvent) => {
    // A manually entered fragment can create an entry without router state.
    // In that case Back changes the URL but leaves the detail mounted.
    if (!event.state && origin?.detail === path && origin.href === location.pathname + location.search + location.hash) {
      router.replace(origin.href, { scroll: false });
      return;
    }
    const saved: ResultOrigin | undefined = event.state?.mbResult;
    if (saved?.detail === location.pathname && /^\/portfolio(?:[?#]|$)/.test(saved.href)) {
      remember(saved);
    }
  });
  useEffect(() => {
    // Read the saved entry before the router commits the new path.
    const onPopState = (event: PopStateEvent) => restore(event);
    window.addEventListener("popstate", onPopState, true);
    return () => window.removeEventListener("popstate", onPopState, true);
  }, []);
  return <ArchiveContext.Provider value={{ origin, remember }}>{children}</ArchiveContext.Provider>;
}

export function ResultLink({ slug, count, children, kind = "row" }: { slug: string; count?: number; children: ReactNode; kind?: EntryKind }) {
  const context = useContext(ArchiveContext);
  const detail = `/portfolio/${slug}`;
  return <Link className={`archive-${kind}`} href={detail} onNavigate={() => {
    const { pathname, search, hash } = window.location;
    context?.remember({ detail, href: pathname + search + hash, kind, count, top: window.scrollY });
  }}>{children}</Link>;
}

export function ArchiveBackLink({ slug }: { slug: string }) {
  const origin = useContext(ArchiveContext)?.origin;
  if (origin?.detail !== `/portfolio/${slug}`) {
    return <Link href="/portfolio" className="detail-back">← 전체 프로젝트</Link>;
  }
  return <Link href={origin.href} className="detail-back" onNavigate={event => {
    if (history.state?.mbResult?.href === origin.href && history.state.mbResult.detail === origin.detail) {
      event.preventDefault();
      window.history.back();
    }
  }}>← {origin.count === undefined ? "전체 프로젝트" : "검색 결과"}{origin.count ? ` ${origin.count}건` : ""}</Link>;
}

// Run on archive mount, after Next has handled the search form's hash.
export function RestoreResult() {
  const context = useContext(ArchiveContext);
  useEffect(() => {
    const origin = context?.origin;
    if (!context || !origin?.returning) return;
    const frame = requestAnimationFrame(() => {
      if (origin.href === location.pathname + location.search + location.hash) {
        // The same event can be both a featured card and a row further down.
        const row = document.querySelector<HTMLAnchorElement>(`.site-archive .archive-${CSS.escape(origin.kind)}[href="${CSS.escape(origin.detail)}"]`);
        row?.focus({ preventScroll: true });
        window.scrollTo({ top: origin.top, behavior: "instant" });
        if (row) {
          const bounds = row.getBoundingClientRect();
          const header = document.querySelector(".global-header")?.getBoundingClientRect().bottom ?? 0;
          if (bounds.bottom <= header || bounds.top >= innerHeight) row.scrollIntoView({ block: "center", behavior: "instant" });
        }
      }
      context.remember(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [context]);
  return null;
}
