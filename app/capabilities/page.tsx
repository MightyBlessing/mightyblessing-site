/* eslint-disable @next/next/no-img-element -- Existing project media and responsive review derivatives. */
import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";
import { capabilities, capabilityQuestions } from "@/lib/company-content";
import { JsonLd } from "@/components/JsonLd";
import { buildCapabilitiesJsonLd } from "@/lib/structured-data";
import { getAllPortfolios } from "@/lib/content";
import { imageSrcSet } from "@/lib/project-presentation";
import { getProjectProducts } from "@/lib/product-projects";
import { CompanyPage, ProjectContact } from "@/components/redesign/CompanyPage";

export const metadata = buildPageMetadata({ title: "공연·행사 기획과 현장 운영", path: "/capabilities", description: "공연과 행사의 프로그램을 기획하고 무대를 연출합니다. 영상·자막 송출, 참가 신청, 입장 안내도 맡습니다." });

export default function CapabilitiesPage() {
  const projects = new Map(getAllPortfolios().map(project => [project.slug, project.frontmatter]));

  return <CompanyPage label="WHAT WE DO" title={<>공연·행사 기획부터<br />현장 운영까지.</>} intro="기획 단계에서는 프로그램과 무대를 함께 구상합니다. 이미 순서가 정해졌다면 무대 연출이나 현장 진행만 맡기셔도 됩니다.">
    <JsonLd data={buildCapabilitiesJsonLd()} />
    <nav className="company-section-nav" aria-label="업무 분야">
      {capabilities.map((item, index) => <Link href={`#${item.id}`} key={item.id}><span>0{index + 1}</span>{item.title}<span aria-hidden="true">↓</span></Link>)}
      <Link href="#questions">자주 묻는 질문 <span aria-hidden="true">↓</span></Link>
    </nav>
    <div className="capability-chapters">{capabilities.map((item, index) => {
      const cases = item.caseSlugs.flatMap(slug => {
        const project = projects.get(slug);
        return project ? [{ slug, project }] : [];
      });

      return <section className="capability-chapter" id={item.id} key={item.id} aria-labelledby={`${item.id}-title`}>
        <header className="capability-chapter-heading"><span className="capability-number">0{index + 1}</span><h2 id={`${item.id}-title`}>{item.title}</h2></header>
        <div className="capability-chapter-body">
          <h3 className="capability-situation">{item.situation}</h3>
          <p className="capability-scope">{item.scope}</p>
          <div className="capability-deliverables"><h4>주요 업무</h4><ul>{item.deliverables.map(deliverable => <li key={deliverable}>{deliverable}</li>)}</ul></div>
          {cases.length > 0 && <div className="capability-cases"><h4>관련 프로젝트</h4>{cases.map(({ slug, project }) => {
            const media = project.heroMedia?.poster || project.heroMedia?.url || project.thumbnail;
            const scope = item.id === "digital"
              ? getProjectProducts(slug).map(relation => `${relation.product.name} · ${relation.usage}`).join(" / ")
              : project.roles.filter(role => item.caseRoles.includes(role)).join(" · ");
            return <Link className="capability-case" href={`/portfolio/${slug}`} key={slug}>
              {media && <img src={media} srcSet={imageSrcSet(media)} sizes="96px" width={96} height={72} alt="" loading="lazy"
                style={project.heroMedia?.caption?.includes("공식 포스터") ? { objectFit: "contain" } : undefined} />}
              <div><span className="capability-case-title">{project.title}</span><p>{scope || project.roles.join(" · ")}</p></div>
              <span className="capability-case-arrow" aria-hidden="true">↗</span>
            </Link>;
          })}</div>}
          {item.id === "digital" && <Link href="/products" className="company-text-link">포도나무와 LIVE TEXT 살펴보기 <span aria-hidden="true">↗</span></Link>}
        </div>
      </section>;
    })}</div>

    <section className="company-note company-faq" aria-labelledby="capability-questions-title" id="questions">
      <h2 id="capability-questions-title">자주 묻는 질문</h2>
      <div>{capabilityQuestions.map(item => <section key={item.question}>
        <h3>{item.question}</h3><p>{item.answer}</p>
        <Link href={item.href} className="company-text-link">{item.linkLabel} <span aria-hidden="true">→</span></Link>
      </section>)}</div>
    </section>
    <ProjectContact />
  </CompanyPage>;
}
