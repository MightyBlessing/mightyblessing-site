import type { Metadata } from "next";
import { InquiryForm } from "@/components/inquiry/InquiryForm";
import { CompanyPage } from "@/components/redesign/CompanyPage";
import { buildPageMetadata } from "@/lib/seo";
import { getAllPortfolios } from "@/lib/content";

export const metadata: Metadata = buildPageMetadata({ title: "프로젝트 문의", description: "마이티블레싱에 공연과 행사 제작, 현장 운영, 제품 이용에 관해 문의하세요.", path: "/inquiry", keywords: ["프로젝트 문의", "행사 기획", "현장 운영"] });

export default async function InquiryPage({ searchParams }: { searchParams: Promise<{ project?: string | string[] }> }) {
  const params = await searchParams;
  const slug = Array.isArray(params.project) ? params.project[0] : params.project;
  const project = slug ? getAllPortfolios().find(entry => entry.slug === slug) : undefined;
  const reference = project ? { title: project.frontmatter.title, path: `/portfolio/${project.slug}` } : undefined;
  return <CompanyPage label="START A PROJECT" title="어떤 행사를 준비하고 계신가요?" intro="맡기고 싶은 일을 알려 주세요. 날짜와 장소가 정해졌다면 함께 적어 주세요.">
    <InquiryForm key={project?.slug || "general"} reference={reference} />
  </CompanyPage>;
}
