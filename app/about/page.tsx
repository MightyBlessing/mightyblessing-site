/* eslint-disable @next/next/no-img-element -- Existing local review derivative. */
import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";
import { getAllPortfolios } from "@/lib/content";
import { CompanyPage, ProjectContact } from "@/components/redesign/CompanyPage";

export const metadata = buildPageMetadata({ title: "공연·행사 프로덕션 소개", path: "/about", description: "마이티블레싱의 연출자, PD, 영상 제작팀이 공연과 행사를 기획하고 현장 진행을 맡습니다." });

export default function AboutPage() {
  const projects = getAllPortfolios().filter(project => project.frontmatter.status === "published");
  const workingProject = projects.find(project => project.slug === "sos-2024");
  const projectLink = (slug: string, label: string) => projects.some(project => project.slug === slug)
    ? <Link href={`/portfolio/${slug}`}>{label}</Link>
    : label;

  return <CompanyPage label="ABOUT MIGHTY BLESSING" title={<>예배 생중계에서<br />전국 투어까지</>} intro={<>
    2020년, 어노인팅과 제이어스, 위러브가 함께한 {projectLink("digital-bible-conference-2020", "말씀 사경회")}를 사흘간 생중계했습니다.{" "}
    2년 뒤에는 {projectLink("welove-case", "위러브 전국 투어")}에서 부산, 전주, 용인 세 도시의 무대를 연출했습니다.
  </>}>
    {workingProject && <figure className="company-field company-field--working"><img src="/media/products/production.webp" width={1440} height={960} alt={`${workingProject.frontmatter.title}의 영상과 자막을 송출하는 제작진`} loading="eager" /><figcaption><span>{workingProject.frontmatter.title} · 영상·자막 송출과 현장 연출</span><Link href={`/portfolio/${workingProject.slug}`}>프로젝트 보기 <span aria-hidden="true">↗</span></Link></figcaption></figure>}
    <section className="company-note company-background"><div><p className="section-label">OUR TEAM</p><h2>마이티블레싱 제작팀</h2></div><div><p>연출자와 PD, 영상 제작자가 함께 콘서트와 예배, 콘퍼런스, 브랜드 행사를 기획하고 진행합니다.</p><Link href="/portfolio" className="company-text-link">프로젝트 살펴보기 <span aria-hidden="true">→</span></Link></div></section>
    <section className="company-note"><div><p className="section-label">PRODUCTION PARTNERS</p><h2>함께 일하는<br />기술팀</h2></div><div><p>공연장과 무대 구성에 따라 음향, 조명, LED, 무대 분야의 전문팀을 섭외합니다. 마이티블레싱의 연출자와 PD가 각 팀과 제작 일정을 잡고 현장 진행을 맡습니다.</p><Link href="/capabilities" className="company-text-link">하는 일 살펴보기 <span aria-hidden="true">→</span></Link></div></section>
    <section className="company-note">
      <div><p className="section-label">OUR PRODUCTS</p><h2>직접 만든 도구</h2></div>
      <div>
        <p>참가 신청과 입장 확인에 쓰려고 포도나무를 만들었습니다. 관객이 보낸 글과 사진을 무대 화면에 띄울 때는 LIVE TEXT를 씁니다.</p>
        <Link href="/products" className="company-text-link">제품 보기 <span aria-hidden="true">→</span></Link>
      </div>
    </section>
    <ProjectContact />
  </CompanyPage>;
}
