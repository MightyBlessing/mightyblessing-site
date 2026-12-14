/* eslint-disable @next/next/no-img-element -- Responsive source media with explicit dimensions. */
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { getPortfolioBySlug, type PortfolioFrontmatter } from "@/lib/content";
import type { PortfolioMediaAsset } from "@/lib/portfolio-media";
import { imageSrcSet, projectDisplayDate, projectFacts, projectRoleLine } from "@/lib/project-presentation";
import { markdownImageSources, mediaSourceKey } from "@/lib/markdown-media";
import { getProjectProducts } from "@/lib/product-projects";
import { inquiryHref } from "@/lib/site-navigation";
import { getReviewPhoto } from "@/lib/review-photos";
import { ArchiveBackLink } from "./ArchiveNavigation";
import "./project-story.css";

const detailImageSizes = "(min-width:1200px) calc(100vw - 352px - clamp(56px, 6vw, 96px)), (min-width:1024px) calc(100vw - 348px), (min-width:768px) calc(100vw - 72px), calc(100vw - 56px)";
const pairedImageSizes = "(min-width:1200px) calc((100vw - 376px - clamp(56px, 6vw, 96px)) / 2), (min-width:1024px) calc((100vw - 372px) / 2), (min-width:768px) calc((100vw - 96px) / 2), calc(100vw - 56px)";
const supportingPhotoWidth = (source: string) => {
  const dimensions = getReviewPhoto(source);
  return Math.min(dimensions?.width || 1200, dimensions && dimensions.height > dimensions.width ? 420 : 1200);
};

function ProjectVideo({ media }: { media: PortfolioMediaAsset }) {
  return <video controls playsInline preload="metadata" src={media.url} poster={media.poster} aria-label={media.alt || media.caption || "프로젝트 영상"} />;
}

export function ProjectDetail({ project, content }: { project: PortfolioFrontmatter; content: string }) {
  const hero = project.heroMedia;
  // Keep the edition with the series name (Retouched V) without changing the title text.
  const edition = project.title.match(/^(.*?)(\S+ [IVX]+)( — .+)$/);
  const heroDimensions = hero && getReviewPhoto(hero.poster || hero.url);
  const gallery = project.gallery || [];
  const inlineImages = new Set(markdownImageSources(content).map(mediaSourceKey));
  const findMedia = (source: unknown) => typeof source === "string" ? gallery.find(item =>
    mediaSourceKey(item.url) === mediaSourceKey(source) || (item.poster && mediaSourceKey(item.poster) === mediaSourceKey(source))
  ) : undefined;
  const products = getProjectProducts(project.slug);
  const facts = projectFacts(project);
  const compact = project.compactIntro && Boolean(facts);
  const hasOverview = (!compact && facts) || project.partner || project.credits?.length;
  const related = [...new Set(project.related_cases || [])].filter(slug => slug !== project.slug).flatMap(slug => {
    const item = getPortfolioBySlug(slug);
    return item?.frontmatter.status === "published" ? [{ ...item.frontmatter, slug }] : [];
  });
  const hasStory = /^##\s+/m.test(content);
  const annualLinks = project.slug === "the-sent-case" && related.length > 0;
  const supportingPhotos = gallery.filter(media => !inlineImages.has(mediaSourceKey(media.url)) && !(media.poster && inlineImages.has(mediaSourceKey(media.poster))));
  // A single remaining photo spans both columns, even if other photos were used inline.
  const gallerySizes = supportingPhotos.length === 1 ? detailImageSizes : pairedImageSizes;
  return <div className="site-detail">
    <article className={`project-detail${hero ? "" : " project-detail-text"}`}>
      <div className="detail-intro">
        <header className="detail-heading">
          <div className="detail-nav">
            <ArchiveBackLink slug={project.slug} />
            <Link href={inquiryHref(project.slug)}>비슷한 행사 문의하기 <span aria-hidden="true">↗</span></Link>
          </div>
          <p className="section-label">{[projectDisplayDate(project), ...project.categories].join(" / ")}</p>
          <h1>{edition ? <>{edition[1]}<span className="whitespace-nowrap">{edition[2]}</span>{edition[3]}</> : project.title}</h1>
          <div className="detail-brief">
            {compact ? <p className="detail-facts">{facts}</p> : project.summary && <p className="detail-summary">{project.summary}</p>}
            {(project.our_role?.trim() || project.roles.length > 0) && <div className="detail-role-summary" aria-label="마이티블레싱이 맡은 일">
              <span>마이티블레싱이 맡은 일</span>
              <p>{project.our_role || project.roles.join(" · ")}</p>
            </div>}
          </div>
          {annualLinks && <nav className="detail-years" aria-labelledby="related-projects-title">
            <h2 id="related-projects-title">연도별 프로젝트</h2>
            {related.map(item => <Link key={item.slug} href={`/portfolio/${item.slug}`} aria-label={item.title}>
              {projectDisplayDate(item).slice(0, 4)} <span aria-hidden="true">↗</span>
            </Link>)}
          </nav>}
        </header>
        {hero && <figure className="detail-hero" style={{ maxWidth: supportingPhotoWidth(hero.poster || hero.url) }}>{hero.type === "video" ? <ProjectVideo media={hero} /> : <img src={hero.poster || hero.url} srcSet={imageSrcSet(hero.poster || hero.url)} sizes="(min-width:1200px) calc(100vw - 352px), (min-width:1024px) calc(100vw - 292px), calc(100vw - 16px)" alt={hero.alt || project.title} width={heroDimensions?.width || 1920} height={heroDimensions?.height || 1280} fetchPriority="high" />}{hero.caption && <figcaption>{hero.caption}</figcaption>}</figure>}
      </div>
      <div className="detail-body">
        {hasOverview ? (
          <section className="detail-overview">
            <h2>프로젝트 정보</h2>
            <div><dl>
              {!compact && project.location && <div><dt>장소</dt><dd>{project.location}</dd></div>}
              {project.partner && <div><dt>파트너</dt><dd>{project.partner}</dd></div>}
              {!compact && project.metrics?.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
              {project.credits?.map(({ name, role }) => <div key={name + role}><dt>{role}</dt><dd>{name}</dd></div>)}
            </dl></div>
          </section>
        ) : null}
        {project.goals && <section className="detail-overview"><h2>목표</h2><p className="whitespace-pre-line">{project.goals}</p></section>}
        {project.process && <section className="detail-overview"><h2>운영 방식</h2><p className="whitespace-pre-line">{project.process}</p></section>}
        {content.trim() && <div className={`detail-narrative${hasStory ? " project-story" : ""}`}><ReactMarkdown components={{
          a: ({ href, title, children }) => {
            const external = /^https?:\/\//i.test(href || "");
            return <a href={href} title={title} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>{children}{external && <span className="sr-only"> (새 탭)</span>}</a>;
          },
          p: ({ children, node }) => {
            const onlyChild = node?.children.length === 1 ? node.children[0] : undefined;
            if (onlyChild?.type === "element" && onlyChild.tagName === "img") {
              const source = onlyChild.properties.src;
              const media = findMedia(source);
              return <figure className="project-story-figure" style={typeof source === "string" ? { maxWidth: supportingPhotoWidth(source) } : undefined}>{children}{media?.caption && <figcaption>{media.caption}</figcaption>}</figure>;
            }
            return <p>{children}</p>;
          },
          img: ({ src, alt }) => {
            if (typeof src !== "string" || !src) return null;
            const media = findMedia(src);
            if (media?.type === "video") return <ProjectVideo media={media} />;
            const source = media?.poster || src;
            const dimensions = getReviewPhoto(source);
            return <img src={source} srcSet={imageSrcSet(source)} sizes={detailImageSizes} alt={media?.alt || alt || "프로젝트 현장"} width={dimensions?.width || 1920} height={dimensions?.height || 1280} loading="lazy" />;
          },
        }}>{content}</ReactMarkdown></div>}
        {supportingPhotos.length > 0 && <div className="detail-gallery-grid">{supportingPhotos.map((media) => {
          const dimensions = getReviewPhoto(media.poster || media.url);
          return <figure className="detail-gallery" key={media.url} style={{ maxWidth: supportingPhotoWidth(media.poster || media.url) }}>{media.type === "video" ? <ProjectVideo media={media} /> : <img src={media.poster || media.url} srcSet={imageSrcSet(media.poster || media.url)} sizes={`auto, ${dimensions && dimensions.height > dimensions.width ? "min(420px, 100vw)" : gallerySizes}`} alt={media.alt || "프로젝트 현장"} width={dimensions?.width || 1920} height={dimensions?.height || 1280} loading="lazy" />}{media.caption && <figcaption>{media.caption}</figcaption>}</figure>;
        })}</div>}
        {products.length > 0 && <section className="project-tools" aria-labelledby="project-tools-title"><h2 id="project-tools-title">현장에서 사용한 도구</h2><ul>{products.map(relation => <li key={relation.productId}><Link href={`/products#${relation.productId}`}><div><h3>{relation.product.name}</h3><p>{relation.usage}</p></div><span className="project-tool-link">제품 살펴보기 <span aria-hidden="true">→</span></span></Link></li>)}</ul></section>}
        {!annualLinks && related.length > 0 && <section className="project-tools" aria-labelledby="related-projects-title">
          <h2 id="related-projects-title">관련 프로젝트</h2>
          <ul>{related.map(item => <li key={item.slug}>
            <Link href={`/portfolio/${item.slug}`}>
              <div><h3>{item.title}</h3><p>{projectRoleLine(item)}</p></div>
              <span className="project-tool-link">{item.schemaVersion === 2 ? "프로젝트 보기" : "전체 사례 보기"} <span aria-hidden="true">→</span></span>
            </Link>
          </li>)}</ul>
        </section>}
        <div className="detail-contact"><p>비슷한 행사를 준비하고 계신가요?</p><Link href={inquiryHref(project.slug)} className="text-link">프로젝트 문의 ↗</Link></div>
      </div>
    </article>
  </div>;
}
