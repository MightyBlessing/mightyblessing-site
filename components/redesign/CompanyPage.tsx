import Link from "next/link";
import type { ReactNode } from "react";
import "./company-pages.css";

export function CompanyPage({ label, title, intro, children }: { label: string; title: ReactNode; intro: ReactNode; children: ReactNode }) {
  return <article className="company-page">
    <header className="company-heading"><p className="section-label">{label}</p><h1>{title}</h1><p className="company-intro">{intro}</p></header>
    {children}
  </article>;
}

export function ProjectContact() {
  return <section className="company-contact"><Link href="/inquiry">프로젝트 문의 <span aria-hidden="true">↗</span></Link></section>;
}
