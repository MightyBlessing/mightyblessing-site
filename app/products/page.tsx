/* eslint-disable @next/next/no-img-element -- Supplied review screenshots, never fabricated product UI. */
import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";
import { getFeaturedProducts, getProductContent } from "@/lib/product-content";
import { getAllPortfolios } from "@/lib/content";
import { getProductProjects } from "@/lib/product-projects";
import { CompanyPage, ProjectContact } from "@/components/redesign/CompanyPage";

export const metadata = buildPageMetadata({ title: "행사 등록·QR 체크인과 관객 참여 도구", path: "/products", description: "포도나무로 행사 신청과 QR 체크인을 관리하고, LIVE TEXT로 관객 메시지·사진·질문을 화면에 띄웁니다. 예배곡 검색과 자막 준비를 돕는 두줄자막도 소개합니다." });

function CheckinExample() {
  return <aside className="checkin-example" aria-labelledby="checkin-example-title">
    <h3 id="checkin-example-title">참가자가 QR을 찾지 못한다면?</h3>
    <p>체크인 권한이 있는 스태프는 이름이나 연락처 끝 네 자리로 신청 내역을 찾아 입장을 처리할 수 있습니다.</p>
    <details>
      <summary>수동 체크인 예시 <span aria-hidden="true" /></summary>
      <div className="checkin-steps">
        <span>운영자 화면 예시 · 가상 참가자 1명</span>
        <ol>
          <li><strong>참가자 검색</strong><span>김참가 · 일반 1매 <b>입장 대기</b></span></li>
          <li><strong>수동 체크인</strong>이름과 인원을 확인하고 ‘김참가 1명 체크인’을 누릅니다.</li>
          <li><strong>참가자 목록에서 확인</strong><span>김참가 · 일반 1매 <b>입장 완료</b></span></li>
        </ol>
      </div>
    </details>
  </aside>;
}

function StageExample() {
  return <figure className="stage-example">
    <figcaption>승인 후 무대 화면 예시</figcaption>
    <div><span>관객 질문</span><strong>오늘 토크에서 가장 중요하게 생각한 주제는 무엇인가요?</strong></div>
  </figure>;
}

export default function ProductsPage() {
  const portfolios = getAllPortfolios();
  const featuredProducts = getFeaturedProducts();
  const twoline = getProductContent("twoline");

  return <CompanyPage label="OUR PRODUCTS" title="현장에서 쓰는 도구" intro="필요한 제품만 이용하셔도 됩니다. 행사 당일 운영까지 함께 맡기실 수도 있습니다.">
    <nav className="company-section-nav product-section-nav" aria-label="제품 선택">{featuredProducts.map(product => <Link key={product.id} href={`#${product.id}`}><span>{product.name}</span>{product.id === "grapetree" ? "등록·입장" : "관객 참여"}<span aria-hidden="true">↓</span></Link>)}<Link href="#twoline"><span>두줄자막</span>예배 자막<span aria-hidden="true">↓</span></Link></nav>
    <div className="product-directory">{featuredProducts.map(product => {
      const projects = getProductProjects(product.id, portfolios);
      const campus = projects.find(item => item.productId === "grapetree" && item.projectSlug === "campus-worship-2026");
      const otherProjects = projects.filter(item => item !== campus);
      return <section className="product-entry product-entry--connected" id={product.id} key={product.id} aria-labelledby={`${product.id}-title`}>
        <div className="product-overview">
          <div>
            {product.label !== product.name && <p className="section-label">{product.label}</p>}
            <h2 id={`${product.id}-title`}>{product.name}</h2>
            <p className="product-summary">{product.description}</p>
            <p>{product.detail}</p>
            <a href={product.href} target="_blank" rel="noopener noreferrer" className="company-text-link">{product.name} 바로가기 <span aria-hidden="true">↗</span><span className="sr-only"> (새 탭)</span></a>
            {product.id === "grapetree" ? <CheckinExample /> : <aside className="product-explainer">
              <h3>질의응답 시간에만 보여주려면?</h3>
              <p>실시간 채팅과 자동 송출을 끄고 질문을 미리 읽어 두세요. 사회자가 신호를 보내면 그때 한 건씩 승인하세요. 강조할 질문은 ‘하이라이트’로 크게 띄울 수 있습니다.</p>
            </aside>}
          </div>
          {product.screen && <div className="product-screen">
            <figure>
              <figcaption>{product.screen.caption}</figcaption>
              <img src={product.screen.src} alt={product.screen.alt} width={product.screen.width} height={product.screen.height} loading="lazy" />
            </figure>
            {product.id === "live-text" && product.screen.src === "/media/products/livetext-approval.webp" && <StageExample />}
          </div>}
        </div>
        {product.id === "grapetree" && <div className="product-responsibilities">
          <div>
            <h3>주최 측이 직접 운영할 때</h3>
            <p>주최 측이 현장 스태프에게 체크인 권한을 줍니다. 스태프는 QR을 스캔하거나 명단을 검색해 입장을 확인합니다.</p>
          </div>
          <div>
            <h3>현장 운영도 맡길 때</h3>
            <p>입장 안내와 QR 확인을 누가 맡을지 주최 측과 상의합니다. QR이 없는 참가자를 어디로 안내하고 누가 명단을 확인할지도 미리 정합니다.</p>
            <Link className="company-text-link" href="/inquiry">입장 운영 문의하기 <span aria-hidden="true">→</span></Link>
          </div>
        </div>}
        {campus && <figure className="product-operation-field"><img src="/media/products/registration.webp" width={1440} height={960} alt="CAMPUS WORSHIP의 구역별 현장 등록 부스" loading="lazy" /><figcaption><strong>CAMPUS WORSHIP 등록 부스</strong><p>KBS 아레나에 구역별 등록 부스를 마련했습니다. 관객이 QR 티켓을 보여 주면 신청 내역을 확인하고 입장 팔찌를 건넸습니다.</p><Link href={`/portfolio/${campus.projectSlug}`}>CAMPUS WORSHIP 자세히 보기 ↗</Link></figcaption></figure>}
        {product.id === "live-text" && <figure className="product-operation-field">
          <img src={`/media/products/${product.field}.webp`} width={1200} height={800} alt={product.fieldAlt} loading="lazy" />
          <figcaption><strong>{product.fieldCaption}</strong>
            <p>관객은 자리에서 무대 화면의 QR 코드를 찍어 참여할 수 있습니다.</p>
          </figcaption>
        </figure>}
        {otherProjects.length > 0 && <div className="product-projects"><h3>{campus ? "다른 사용 사례" : "사용 사례"}</h3><div>{otherProjects.map(relation => <Link href={`/portfolio/${relation.projectSlug}`} key={relation.projectSlug}><div><span className="product-project-name">{relation.project.title}</span><p>{relation.usage}</p></div><span aria-hidden="true">↗</span></Link>)}</div></div>}
      </section>;
    })}</div>
    <section className="product-entry product-entry--text product-entry--twoline" id="twoline" aria-labelledby="twoline-title">
      <div>
        <p className="section-label">TWOLINE LYRICS</p>
        <h2 id="twoline-title">두줄자막</h2>
        {twoline.screen && <figure className="twoline-screen">
          <a href="https://twoline.kr/how-it-works" target="_blank" rel="noopener noreferrer">
            <span className={twoline.screen.src === "/media/products/twoline-demo.png" ? "twoline-preview" : undefined}>
              <img src={twoline.screen.src} width={twoline.screen.width} height={twoline.screen.height} alt={twoline.screen.alt} loading="lazy" />
            </span>
            <span className="twoline-demo">두줄자막 데모 보기 <span aria-hidden="true">↗</span><span className="sr-only"> (새 탭)</span></span>
          </a>
          <figcaption>{twoline.screen.caption}</figcaption>
        </figure>}
      </div>
      <div>
        <p className="product-summary">{twoline.description}</p>
        <p>{twoline.detail}</p>
        <a href="https://twoline.kr/" target="_blank" rel="noopener noreferrer" className="company-text-link">두줄자막 바로가기 <span aria-hidden="true">↗</span><span className="sr-only"> (새 탭)</span></a>
      </div>
    </section>
    <ProjectContact />
  </CompanyPage>;
}
