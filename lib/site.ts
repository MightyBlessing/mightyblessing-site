const defaultSiteUrl = "https://mightyblessing.com";

export const siteName = "Mighty Blessing";
export const siteNameKo = "마이티블레싱";
export const siteTitle = `${siteNameKo} | 공연·행사 기획·제작·운영`;
export const siteDescription = "마이티블레싱은 공연과 행사를 기획하고 무대 연출과 현장 운영을 맡습니다. 행사 등록과 관객 참여에 쓰는 포도나무와 LIVE TEXT도 직접 만듭니다.";

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "") || defaultSiteUrl;
export const googleAnalyticsId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || "";
