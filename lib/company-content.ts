// Shared company facts and the current local-review copy for public information pages.
export const capabilities = [
  {
    id: "planning", title: "기획·연출",
    description: "프로그램을 짜고 무대와 화면을 연출합니다.",
    items: "콘셉트 · 프로그램 구성 · 무대·공간 기획 · 화면 콘텐츠 · 큐시트",
    situation: "프로그램 구성과 무대 연출",
    scope: "프로그램 순서와 무대 배치를 정한 뒤 큐시트를 만듭니다. 출연자가 등장할 때 어떤 영상을 틀고 언제 화면을 바꿀지 적어 둡니다.",
    deliverables: ["프로그램 구성과 큐시트 작성", "무대와 행사 공간 설계", "무대 영상과 인쇄물 제작"],
    caseSlugs: ["ngu-concert-2026", "multitracks-korea-launch-2024"],
    caseRoles: ["공연 제작·연출", "연극과 라이브 공연 사이 무대 전환", "행사 제작물 디자인"],
  },
  {
    id: "production", title: "프로덕션·현장 운영",
    description: "각 팀과 제작 일정을 잡고 리허설과 본행사를 진행합니다.",
    items: "제작 관리 · 기술 파트너 조율 · 리허설 · 중계·화면 운영 · 관객·스태프 운영",
    situation: "리허설과 행사 당일",
    scope: "무대에서는 연출자의 큐에 맞춰 영상과 자막을 띄웁니다. 입구에서는 관객이 어디서 기다리고 어느 문으로 들어갈지 안내합니다.",
    deliverables: ["기술팀 섭외와 제작 일정 관리", "리허설과 본행사 진행", "영상·자막 송출과 관객 안내"],
    caseSlugs: ["campus-worship-2026", "the-sent-2023"],
    caseRoles: ["현장 연출", "영상·자막 송출", "관객 운영", "입장 운영", "포토존·부스 운영", "공연 진행"],
  },
  {
    id: "digital", title: "행사 웹사이트와 참여 도구",
    description: "참가 신청을 받고 QR 코드로 입장을 확인합니다. 관객이 보낸 메시지와 질문을 화면에 띄웁니다.",
    items: "행사 웹 · 등록·QR 입장 · 관객 메시지·질문 · 맞춤 운영 시스템",
    situation: "참가 신청과 관객 참여",
    scope: "포도나무로 미리 신청을 받고 행사장 입구에서 QR 코드를 확인합니다. 관객이 보낸 글이나 사진은 LIVE TEXT에서 검토한 뒤 화면에 띄웁니다.",
    deliverables: ["행사 웹사이트와 운영 시스템 제작", "사전 등록과 현장 QR 체크인", "관객 참여 안내와 메시지 승인·송출"],
    caseSlugs: ["vision-and-newsong-2026", "welove-reconciliation-2026"],
    caseRoles: [],
  },
];

export const studioRoles = [
  { title: "연출·PD", detail: "프로그램을 짜고 큐시트에 맞춰 리허설과 본행사를 진행합니다." },
  { title: "영상·자막", detail: "무대에 필요한 화면 콘텐츠를 제작하고, 현장에서 영상과 자막을 송출합니다." },
  { title: "관객 운영·디지털", detail: "온라인으로 참가 신청을 받고, 현장에서 QR 체크인과 관객 참여 방법을 안내합니다." },
];

export const capabilityQuestions = [
  {
    question: "입장 안내나 영상 송출만 맡길 수 있나요?",
    answer: "네. 기존 제작팀과 역할을 나누고 리허설 일정을 정합니다. 영상 송출을 의뢰하실 때는 카메라 화면 전환과 자막 송출 중 필요한 작업을 알려 주세요.",
    href: "/portfolio", linkLabel: "프로젝트별로 맡은 일 보기",
  },
  {
    question: "교회 예배나 집회도 맡길 수 있나요?",
    answer: "네. 예배 순서가 있으면 보내 주세요. 기획과 무대 연출, 당일 진행 중 어떤 부분을 맡을지 주최 측과 상의합니다.",
    href: "/about", linkLabel: "마이티블레싱 소개",
  },
  {
    question: "현장 운영은 저희가 하고 포도나무만 써도 되나요?",
    answer: "네. 주최 측이 포도나무에서 신청을 받고 현장 스태프가 입장을 확인할 수 있습니다. 운영도 맡기려면 QR 확인과 명단 조회를 누가 담당할지 함께 정합니다.",
    href: "/products#grapetree", linkLabel: "포도나무 입장 확인 예시 보기",
  },
  {
    question: "지역 공연은 리허설 일정을 어떻게 맞추나요?",
    answer: "공연 지역과 현지 출연진이 함께 연습할 수 있는 날짜를 알려 주세요. 어느 연습부터 연출팀이 합류할지 상의합니다.",
    href: "/inquiry", linkLabel: "리허설 일정 문의하기",
  },
  {
    question: "처음 문의할 때 무엇을 보내면 되나요?",
    answer: "날짜나 장소가 미정이어도 됩니다. 행사 내용과 맡기고 싶은 일을 적어 주세요. 예산을 상담할 때는 예상 관객 수와 프로그램 구성도 알려 주세요. 기획안은 이메일로 보내 주세요.",
    href: "/inquiry", linkLabel: "프로젝트 문의하기",
  },
];

export const featuredProducts = [
  {
    id: "grapetree" as const, name: "포도나무", label: "GRAPETREE",
    homeLinkLabel: "등록과 입장 과정 보기", fieldHeight: 960,
    description: "온라인 참가 신청과 QR 체크인",
    detail: "참가자는 온라인으로 신청하고 입장할 때 QR 코드를 보여 줍니다. 운영자는 코드를 스캔해 신청 내역을 확인합니다.",
    href: "https://grapetree.kr/", ui: "grapetree", uiAlt: "포도나무에서 THE SENT 태국 단기선교 참가 티켓을 선택하는 화면", uiCaption: "THE SENT 태국 단기선교 신청 예시 · 화면의 금액은 단기선교 참가비입니다.",
    field: "registration", fieldAlt: "WELOVE CAMPUS WORSHIP 2026의 현장 등록 구역", fieldCaption: "WELOVE CAMPUS WORSHIP 2026 · 등록 현장", width: 1200, height: 1391,
  },
  {
    id: "live-text" as const, name: "LIVE TEXT", label: "LIVE TEXT",
    homeLinkLabel: "질문 승인 과정 보기", fieldHeight: 1080,
    description: "관객이 보내는 메시지, 사진, 질문",
    detail: "관객이 QR 코드를 찍어 질문을 보냅니다. 운영자가 직접 승인하는 방식에서는 ‘승인’을 누르면 질문이 바로 무대 화면에 뜹니다.",
    href: "https://live-text.app/", ui: "livetext-approval", uiAlt: "LIVE TEXT에서 관객 메시지를 승인하거나 보관하는 화면 예시", uiCaption: "LIVE TEXT 운영자 승인 화면 · 데모",
    field: "live-text-field", fieldAlt: "2026년 어노인팅 워십캠프 무대 화면에 띄운 LIVE TEXT 참여용 QR 코드", fieldCaption: "어노인팅 워십캠프 2026 · QR 참여 안내", width: 1200, height: 489,
  },
];
