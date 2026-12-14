/* eslint-disable @next/next/no-img-element -- Existing project and field photos. */
import Link from "next/link";
import { getFeaturedProducts } from "@/lib/product-content";
import { instagramUrl, inquiryHref } from "@/lib/site-navigation";
import { getAllPortfolios } from "@/lib/content";
import { toSystemProject, type SystemProject } from "@/lib/design-system";
import { homeProjectTitle, imageSrcSet, projectFacts, selectHomeProjects, selectIndexProjects } from "@/lib/project-presentation";
import { getReviewPhoto } from "@/lib/review-photos";
import { getProductProjects } from "@/lib/product-projects";
import { HomeFilmHero } from "./HomeFilmHero";
import { homeHeroCopy } from "@/lib/home-hero-copy";
import { getHomeHeroSlides } from "@/lib/home-hero-slides";
import { getHomeFilm } from "@/lib/home-film";
import "./production-home.css";
import "./home-film.css";
import "./home-update.css";
import "./home-editorial.css";
import "./home-tone.css";
import "./film-typography.css";

function FeaturedProject({ project, lead = false, campus = false }: { project: SystemProject; lead?: boolean; campus?: boolean }) {
  const { image, alt } = campus && project.image === "/media/events/p047-1920.webp"
    ? { image: "/media/events/p082-1920.webp", alt: "붉은 조명 아래 무대 앞에서 관객과 함께 노래하는 CAMPUS WORSHIP 출연진" }
    : project;
  const photo = getReviewPhoto(image);
  const sizes = lead
    ? "auto, (min-width:1200px) calc(100vw - 352px), (min-width:1024px) calc(100vw - 292px), calc(100vw - 16px)"
    : "auto, (min-width:1200px) calc((100vw - 480px) * .58), (min-width:1024px) calc((100vw - 380px) * .58), (min-width:768px) 55vw, calc(100vw - 16px)";
  const facts = projectFacts(project);
  const scope = project.roleLine || project.ourRole;
  return <article className={`editorial-project editorial-project--${lead ? "lead" : "second"}`}>
    <div className="editorial-project-copy">
      <p className="editorial-meta">{project.category} / {project.date}</p>
      <h3><Link href={`/portfolio/${project.slug}`}>{homeProjectTitle(project)}</Link></h3>
      {facts && <p className="case-facts">{facts}</p>}
    </div>
    <Link className="editorial-project-image" href={`/portfolio/${project.slug}`} aria-label={`${project.fullTitle} 프로젝트 보기`}>
      <img src={image} srcSet={imageSrcSet(image)} sizes={sizes} alt={alt}
        width={photo?.width || 1920} height={photo?.height || 1280} loading="lazy"
        style={photo && photo.height > photo.width ? { objectFit: "contain", background: "var(--stage-rule)" } : undefined} />
    </Link>
    <div className="editorial-project-description">
      {scope && <p>{scope}</p>}
      <div className="case-actions">
        <Link className="editorial-link" href={`/portfolio/${project.slug}`}>프로젝트 보기 <span aria-hidden="true">↗</span></Link>
        <Link className="editorial-link" href={inquiryHref(project.slug)} aria-label={`${project.fullTitle} 비슷한 행사 문의하기`}>비슷한 행사 문의하기 <span aria-hidden="true">↗</span></Link>
      </div>
    </div>
  </article>;
}

/** Shared by / and the development home preview; publication rules stay in content.ts. */
export function ProductionHome() {
  const all = getAllPortfolios();
  const products = getFeaturedProducts();
  const [lead, second] = selectHomeProjects(all).slice(0, 2).map(toSystemProject);
  const recent = selectIndexProjects(all)
    .filter(item => item.slug !== lead?.slug && item.slug !== second?.slug)
    .slice(0, 2).map(toSystemProject);
  const campus = all.find(item => item.slug === "campus-worship-2026" && item.frontmatter.status === "published");
  const processPhoto = campus ? {
    src: "/media/events/p075-1920.webp", width: 1920, height: 1280,
    alt: "운영석에서 헤드셋을 쓰고 모니터를 바라보는 스태프",
    caption: `${campus.frontmatter.shortTitle || campus.frontmatter.title} · 헤드셋을 쓴 스태프`,
  } : {
    src: "/media/products/production.webp", width: 1600, height: 1067,
    alt: "SOS 공연 현장의 제작 데스크와 운영 화면", caption: "SOS · 현장 제작 데스크",
  };
  const field = all.find(item => item.slug === "vision-and-newsong-2026" && item.frontmatter.status === "published");
  const [firstPhoto, lastPhoto] = field?.frontmatter.gallery ?? [];
  const fieldPhotos = [firstPhoto, field?.frontmatter.heroMedia, lastPhoto].filter(photo => photo?.type === "image" && photo.url);
  const film = getHomeFilm(all.map(toSystemProject));
  const heroEntry = all.find(({ slug }) => slug === (film?.cuts[0]?.projectSlug ?? homeHeroCopy.photo.projectSlug));
  const heroProject = heroEntry ? toSystemProject(heroEntry) : lead;
  const slides = getHomeHeroSlides(all.map(toSystemProject), heroProject);
  // A failed film must return to the same project as its encoded opening poster.
  const poster = slides.find(slide => slide.id === film?.cuts[0]?.mediaId) ?? slides.find(slide => slide.project.slug === film?.cuts[0]?.projectSlug) ?? slides[0];
  return <div className="production-home">
    <div className="production-home-body" id="home-content">
      <HomeFilmHero poster={poster} film={film} />
      <div className="production-home-sections home-editorial">
        <section className="home-section editorial-work" id="work" aria-labelledby="home-work-title">
          <div className="editorial-section-heading"><div><p className="editorial-eyebrow">SELECTED WORK</p><h2 id="home-work-title">대표 프로젝트</h2></div><Link href="/portfolio" className="editorial-link">전체 프로젝트 <span aria-hidden="true">→</span></Link></div>
          <p className="editorial-work-intro">입장 안내나 영상 송출만 맡기셔도 됩니다.</p>
          {lead && <FeaturedProject project={lead} lead campus={lead.slug === campus?.slug} />}
          {second && <FeaturedProject project={second} />}
          {recent.length > 0 && <div className="recent-work">
            <h3>최근 현장</h3>
            {recent.map(item => <Link key={item.slug} href={`/portfolio/${item.slug}`}>
              <span className="editorial-meta">{item.date}</span>
              <strong>{homeProjectTitle(item)}</strong>
              <span>{item.roleLine}</span>
              <span aria-hidden="true">↗</span>
            </Link>)}
          </div>}
        </section>

        <section className="home-section editorial-process" id="capabilities" aria-labelledby="home-capabilities-title">
          <div className="editorial-section-heading"><div><p className="editorial-eyebrow">HOW WE WORK</p><h2 id="home-capabilities-title">첫 회의부터 마지막 큐까지</h2></div><Link href="/capabilities" className="editorial-link">하는 일 보기 <span aria-hidden="true">→</span></Link></div>
          <div className="editorial-about" id="about" data-home-location="about"><p>이미 함께하는 제작팀이 있다면, 각 팀이 맡을 일과 리허설 일정을 먼저 정합니다.</p><Link href="/about" className="editorial-link">마이티블레싱 소개 <span aria-hidden="true">→</span></Link></div>
          <div className="editorial-process-body">
            <figure className="editorial-process-image">
              <img src={processPhoto.src} srcSet={imageSrcSet(processPhoto.src)}
                sizes="auto, (min-width:1200px) calc((100vw - 480px) * .58), (min-width:1024px) calc((100vw - 380px) * .58), calc(100vw - 56px)"
                alt={processPhoto.alt} width={processPhoto.width} height={processPhoto.height} loading="lazy" />
              <figcaption>{processPhoto.caption}</figcaption>
            </figure>
            <ol className="editorial-steps">
              <li><span aria-hidden="true">01</span><div><h3>기획과 연출</h3><p>어떤 자리인지, 누가 오는지 듣고 프로그램 순서와 무대 구성을 정합니다.</p></div></li>
              <li><span aria-hidden="true">02</span><div><h3>제작 준비</h3><p>음향·조명·무대 담당자와 제작 일정을 잡고, 무대에 띄울 영상과 자막을 만듭니다.</p></div></li>
              <li><span aria-hidden="true">03</span><div><h3>리허설과 현장 운영</h3><p>리허설에서는 출연자의 등장과 영상 시작 시점을 맞춥니다. 행사 당일에는 관객을 안내하고 무대 진행을 맡습니다.</p></div></li>
            </ol>
          </div>
        </section>

        <section className="home-section editorial-products" id="products" aria-labelledby="home-products-title">
          <div className="editorial-section-heading"><div><p className="editorial-eyebrow">BUILT FOR THE FIELD</p><h2 id="home-products-title">행사 등록과 관객 참여 도구</h2></div><Link href="/products" className="editorial-link">전체 제품 <span aria-hidden="true">→</span></Link></div>
          <div className="editorial-tools">{products.map((product) => {
            const applications = getProductProjects(product.id, all);
            const application = (product.id === "live-text" ? applications.find(item => item.projectSlug === "welove-reconciliation-2026") : applications[0]) ?? applications[0];
            return <article key={product.id} className="editorial-tool" data-product={product.id}>
              <h3>{product.name}</h3>
              <figure>
                <img src={`/media/products/${product.field}.webp`} alt={product.fieldAlt} width="1440" height={product.fieldHeight} loading="lazy" />
                <figcaption>{product.fieldCaption}</figcaption>
              </figure>
              <div className="editorial-tool-copy">
                <p>{product.homeDescription || product.description}</p>
                <Link href={`/products#${product.id}`} className="editorial-link">{product.homeLinkLabel} <span aria-hidden="true">→</span></Link>
              </div>
              {application && <Link className="editorial-tool-case" href={`/portfolio/${application.projectSlug}`}>
                <span className="editorial-meta">{product.id === "live-text" ? "다른 사용 사례" : "포도나무 사용 사례"}</span>
                <strong>{homeProjectTitle({ title: application.project.shortTitle || application.project.title, year: application.project.date.slice(0, 4) })} <span aria-hidden="true">↗</span></strong>
              </Link>}
            </article>;
          })}</div>
        </section>

        {field && fieldPhotos.length === 3 && <figure className="field-notes">
          <Link className="field-images" href={`/portfolio/${field.slug}`} aria-label={`${field.frontmatter.title} 현장 보기`}>
            {fieldPhotos.map((photo, index) => photo && <img key={photo.url} src={photo.url} srcSet={imageSrcSet(photo.url)}
              sizes={index === 1
                ? "auto, (max-width:696px) calc(100vw - 16px), (max-width:1023px) 44vw, calc((100vw - 300px) * .45)"
                : "auto, (max-width:696px) calc(50vw - 10px), 28vw"}
              loading="lazy" alt={photo.alt || ""} />)}
          </Link>
          <figcaption>
            <Link className="editorial-link" href={`/portfolio/${field.slug}`}>{field.frontmatter.shortTitle} · {field.frontmatter.location} <span aria-hidden="true">↗</span></Link>
            <a className="editorial-link" href={instagramUrl} target="_blank" rel="noopener noreferrer">인스타그램에서 사진 더 보기 <span aria-hidden="true">↗</span><span className="sr-only"> (새 탭)</span></a>
          </figcaption>
        </figure>}

        <section className="home-section editorial-inquiry" id="contact" aria-labelledby="home-inquiry-title"><p className="editorial-eyebrow">START A PROJECT</p><h2 id="home-inquiry-title">프로젝트 문의</h2><p>일정이나 장소를 정하기 전에도 편하게 연락해 주세요.</p><div className="editorial-inquiry-actions"><Link className="editorial-inquiry-button" href="/inquiry">문의하기 <span aria-hidden="true">↗</span></Link><a href="mailto:contact@mightyblessing.com">contact@mightyblessing.com</a></div></section>
      </div>
    </div>
  </div>;
}
