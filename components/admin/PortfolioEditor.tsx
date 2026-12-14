"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { PortfolioEditorPayload } from "@/lib/admin/portfolio-admin";
import type { PortfolioStatus } from "@/lib/content";
import { homeProjectTitle } from "@/lib/project-presentation";

type RelatedCaseOption = {
  slug: string;
  title: string;
  status: PortfolioStatus;
};

type Props = {
  mode: "create" | "edit";
  initialValue: PortfolioEditorPayload;
  relatedCaseOptions: RelatedCaseOption[];
  roleSuggestions: string[];
  categorySuggestions: string[];
};

type GalleryItem = PortfolioEditorPayload["gallery"][number];

function createGalleryItem(): GalleryItem {
  return {
    id: `gallery-${Math.random().toString(36).slice(2, 10)}`,
    type: "image",
    alt: "",
    caption: "",
  };
}

function createMetric() {
  return { label: "", value: "" };
}

function createObjectUrl(file?: File | null) {
  return file ? URL.createObjectURL(file) : "";
}

function MediaPreview({
  type,
  currentUrl,
  currentPoster,
  file,
  label,
}: {
  type: "image" | "video";
  currentUrl?: string;
  currentPoster?: string;
  file?: File | null;
  label: string;
}) {
  const previewUrl = useMemo(() => createObjectUrl(file), [file]);

  useEffect(() => {
    if (!previewUrl) {
      return;
    }
    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const displayUrl = (file ? previewUrl : currentUrl) || "";
  if (!displayUrl) {
    return (
      <div className="rounded-[1rem] border border-dashed border-white/10 bg-black/20 px-4 py-5 text-[0.86rem] text-white/35">
        {label} 미리보기가 없습니다.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[1rem] border border-white/10 bg-black/20">
      {type === "video" ? (
        <video key={displayUrl} aria-label={label} className="aspect-[16/10] w-full object-cover" controls poster={currentPoster || undefined}>
          <source src={displayUrl} type="video/mp4" />
        </video>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={displayUrl} alt={label} className="aspect-[16/10] w-full object-cover" />
      )}
      <div className="border-t border-white/10 px-4 py-2.5 text-[0.78rem] text-white/52">
        {file ? `${label} 새 파일 선택됨: ${file.name}` : `${label} 저장된 파일`}
      </div>
    </div>
  );
}

function TagField({
  label,
  values,
  suggestions,
  onChange,
  placeholder,
}: {
  label: string;
  values: string[];
  suggestions: string[];
  onChange: (nextValue: string[]) => void;
  placeholder: string;
}) {
  const [inputValue, setInputValue] = useState("");
  const inputId = useId();

  function addValue(value: string) {
    const normalized = value.trim();
    if (!normalized || values.includes(normalized)) return;
    onChange([...values, normalized]);
    setInputValue("");
  }

  function removeValue(value: string) {
    onChange(values.filter((item) => item !== value));
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addValue(inputValue);
    }
  }

  return (
    <div>
      <label htmlFor={inputId} className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/46">
        {label}
      </label>
      <div className="mt-2 rounded-[1.4rem] border border-white/10 bg-black/20 px-4 py-3">
        <div className="flex flex-wrap gap-2">
          {values.map((item) => (
            <button
              key={`${label}-${item}`}
              type="button"
              onClick={() => removeValue(item)}
              className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-[0.82rem] font-medium text-white/78"
            >
              {item} <span className="ml-2 text-white/36">×</span>
            </button>
          ))}
        </div>
        <input
          id={inputId}
          value={inputValue}
          onChange={(event) => setInputValue(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => addValue(inputValue)}
          placeholder={placeholder}
          className="mt-3 w-full bg-transparent text-[0.95rem] text-white outline-none placeholder:text-white/26"
        />
      </div>
      {suggestions.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {suggestions
            .filter((item) => !values.includes(item))
            .map((item) => (
              <button
                key={`${label}-suggest-${item}`}
                type="button"
                onClick={() => addValue(item)}
                className="inline-flex items-center rounded-full border border-white/10 px-3 py-1 text-[0.78rem] font-medium text-white/52 transition-colors hover:border-white/20 hover:text-white/80"
              >
                {item}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

function InfoHint({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        className="inline-flex size-5 items-center justify-center rounded-full border border-white/14 bg-white/[0.05] text-[0.68rem] font-semibold text-white/60 transition-colors hover:text-white"
      >
        i
      </button>
      <span className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 hidden w-[240px] -translate-x-1/2 rounded-[1rem] border border-white/10 bg-neutral-950 px-3 py-2.5 text-[0.78rem] leading-[1.6] text-white/72 shadow-[0_16px_40px_rgba(0,0,0,0.28)] group-hover:block group-focus-within:block">
        {text}
      </span>
    </span>
  );
}

function SectionHeading({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="flex items-center gap-2">
      <h2 className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/46">{label}</h2>
      {hint && <InfoHint text={hint} />}
    </div>
  );
}

function FieldLabel({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/46">{label}</span>
      {hint && <InfoHint text={hint} />}
    </div>
  );
}

export function PortfolioEditor({
  mode,
  initialValue,
  relatedCaseOptions,
  roleSuggestions,
  categorySuggestions,
}: Props) {
  const router = useRouter();
  const [value, setValue] = useState<PortfolioEditorPayload>(initialValue);
  const [heroFile, setHeroFile] = useState<File | null>(null);
  const [heroPosterFile, setHeroPosterFile] = useState<File | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<Record<string, File | null>>({});
  const [galleryPosterFiles, setGalleryPosterFiles] = useState<Record<string, File | null>>({});
  const [uploadRevision, setUploadRevision] = useState(0);
  const submitting = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const currentSlug = value.slug || value.previousSlug || "";

  const relatedOptions = relatedCaseOptions.filter((item) => item.slug !== currentSlug);

  function updateField<Key extends keyof PortfolioEditorPayload>(key: Key, nextValue: PortfolioEditorPayload[Key]) {
    setValue((prev) => ({ ...prev, [key]: nextValue }));
  }

  function removeGalleryItem(id: string) {
    setValue(prev => ({ ...prev, gallery: prev.gallery.filter(item => item.id !== id) }));
    setGalleryFiles(prev => Object.fromEntries(Object.entries(prev).filter(([key]) => key !== id)));
    setGalleryPosterFiles(prev => Object.fromEntries(Object.entries(prev).filter(([key]) => key !== id)));
  }

  function updateGalleryItem(id: string, updater: (item: GalleryItem) => GalleryItem) {
    setValue((prev) => ({
      ...prev,
      gallery: prev.gallery.map((item) => (item.id === id ? updater(item) : item)),
    }));
  }

  function moveGalleryItem(id: string, direction: -1 | 1) {
    setValue((prev) => {
      const currentIndex = prev.gallery.findIndex((item) => item.id === id);
      if (currentIndex < 0) return prev;
      const nextIndex = currentIndex + direction;
      if (nextIndex < 0 || nextIndex >= prev.gallery.length) return prev;

      const nextGallery = [...prev.gallery];
      const [target] = nextGallery.splice(currentIndex, 1);
      nextGallery.splice(nextIndex, 0, target);

      return { ...prev, gallery: nextGallery };
    });
  }

  async function handleSave(action: "draft" | "publish" | "archive") {
    if (submitting.current) return;
    submitting.current = true;
    setIsSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();
      formData.append("action", action);
      formData.append("payload", JSON.stringify(value));

      if (heroFile) {
        formData.append("heroFile", heroFile);
      }

      if (heroPosterFile) {
        formData.append("heroPosterFile", heroPosterFile);
      }

      Object.entries(galleryFiles).forEach(([id, file]) => {
        if (file && value.gallery.some(item => item.id === id)) {
          formData.append(`galleryFile:${id}`, file);
        }
      });

      Object.entries(galleryPosterFiles).forEach(([id, file]) => {
        if (file && value.gallery.some(item => item.id === id)) {
          formData.append(`galleryPosterFile:${id}`, file);
        }
      });

      const response = await fetch("/api/admin/portfolio", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json()) as { error?: string; slug?: string; payload?: PortfolioEditorPayload; commitSha?: string };
      if (!response.ok) {
        throw new Error(data.error || "저장 중 오류가 발생했습니다.");
      }
      if (!data.payload) throw new Error("저장 결과를 확인하지 못했습니다. 편집 화면을 다시 열어 저장 상태를 확인해 주세요.");

      const nextSlug = data.slug || value.slug;
      setValue(data.payload);
      setHeroFile(null);
      setHeroPosterFile(null);
      setGalleryFiles({});
      setGalleryPosterFiles({});
      setUploadRevision(revision => revision + 1);
      setSuccess(`콘텐츠가 저장되었습니다.${data.commitSha ? ` 저장 번호 ${data.commitSha.slice(0, 7)}.` : ""} 운영 사이트 반영은 빌드·배포 후 확인해야 합니다.`);
      router.push(`/admin/portfolio/${nextSlug}`);
      router.refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : "저장 중 오류가 발생했습니다.");
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <fieldset disabled={isSubmitting} aria-label="프로젝트 편집" className="min-w-0 space-y-6">
      <div className="flex flex-col gap-4 rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/46">
            {mode === "create" ? "새 포트폴리오" : "포트폴리오 수정"}
          </p>
          <h1 className="mt-3 break-words text-[1.7rem] leading-[1.08] font-semibold tracking-[-0.05em] text-white sm:text-[2.2rem]">
            {value.title || "제목을 입력해 주세요"}
          </h1>
          <p className="mt-2 text-[0.92rem] text-white/48">{value.slug || "slug가 아직 없습니다."}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleSave("draft")}
            className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-[0.88rem] font-medium text-white/82 transition-colors hover:bg-white/[0.08] disabled:opacity-60"
          >
            초안 저장
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleSave("publish")}
            className="inline-flex items-center justify-center rounded-full bg-[#a9bcff] px-4 py-2.5 text-[0.88rem] font-semibold text-[#162349] transition-colors hover:bg-[#bfd0ff] disabled:opacity-60"
          >
            공개 상태로 저장
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleSave("archive")}
            className="inline-flex items-center justify-center rounded-full border border-white/10 bg-black/20 px-4 py-2.5 text-[0.88rem] font-medium text-white/58 transition-colors hover:bg-white/[0.06] disabled:opacity-60"
          >
            보관
          </button>
        </div>
      </div>

      <p className="text-sm text-white/60">이미지 JPG·PNG·WebP 8MB, 영상 MP4 24MB 이하. 한 번에 총 32MB까지 저장할 수 있습니다.</p>
      {value.status === "published" && <p className="text-sm text-white/70">초안으로 저장하면 다음 배포부터 공개 목록과 상세에서 숨겨집니다. 공개를 유지하려면 ‘공개 상태로 저장’을 사용하세요.</p>}
      {(error || success) && (
        <div
          role={error ? "alert" : "status"}
          className={`rounded-[1.4rem] border px-4 py-3 text-[0.92rem] ${
            error
              ? "border-[#ffb1b1]/20 bg-[#ffb1b1]/8 text-[#ffb1b1]"
              : "border-[#a9bcff]/20 bg-[#a9bcff]/10 text-[#d7e0ff]"
          }`}
        >
          {error || success}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.06fr)_minmax(300px,0.94fr)]">
        <section className="space-y-6">
          <div className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-5 sm:p-6">
            <SectionHeading label="기본 정보" hint="포트폴리오 목록과 상세에 직접 노출되는 핵심 정보입니다." />
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <FieldLabel label="상세 제목" hint="상세 페이지와 검색 엔진에 표시하는 공식 행사명입니다." />
                <input
                  aria-label="상세 제목"
                  value={value.title}
                  onChange={(event) => updateField("title", event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none placeholder:text-white/26 focus:border-[#a9bcff]"
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel label="목록용 제목" />
                <input
                  aria-label="목록용 제목"
                  value={value.shortTitle || ""}
                  onChange={(event) => updateField("shortTitle", event.target.value)}
                  placeholder="비워 두면 상세 제목을 사용합니다"
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none placeholder:text-white/26 focus:border-[#a9bcff]"
                />
                <p className="mt-2 text-xs leading-relaxed text-white/55">프로젝트 목록과 왼쪽 색인에 표시합니다. 비워 두면 상세 제목을 사용하며, 끝의 중복 연도는 생략합니다.</p>
                <p className="mt-3 break-words text-sm text-white/75" aria-label="목록 제목 미리보기">
                  목록 표시: {homeProjectTitle({ title: value.shortTitle?.trim() || value.title.trim(), year: value.date.slice(0, 4) }) || "제목을 입력해 주세요"}
                </p>
              </div>
              <div className="sm:col-span-2">
                <FieldLabel label="목록용 한 줄 설명" hint="홈과 목록, 관련 프로젝트에 보여 줄 업무를 짧게 적어 주세요. 비워 두면 앞의 두 역할을 보여 줍니다." />
                <input
                  aria-label="목록용 한 줄 설명"
                  value={value.shortRole || ""}
                  onChange={(event) => updateField("shortRole", event.target.value)}
                  placeholder="예) 연극과 라이브 공연 사이의 무대 전환"
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none placeholder:text-white/26 focus:border-[#a9bcff]"
                />
              </div>
              <div>
                <FieldLabel label="Slug" hint="공개 상세 주소입니다. 저장 후에는 기존 링크 보호를 위해 변경할 수 없습니다." />
                <input
                  aria-label="프로젝트 주소"
                  readOnly={Boolean(value.previousSlug)}
                  value={value.slug}
                  onChange={(event) => updateField("slug", event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none placeholder:text-white/26 focus:border-[#a9bcff]"
                />
              </div>
              <div>
                <FieldLabel label="날짜" hint="정렬과 기본 날짜에 사용합니다. 변경하면 별도 표시 날짜를 초기화합니다." />
                <input
                  aria-label="날짜"
                  type="date"
                  value={value.date}
                  onChange={(event) => setValue(prev => ({ ...prev, date: event.target.value, displayDate: "" }))}
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none focus:border-[#a9bcff]"
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel label="표시 날짜" hint="기간·월 단위 표기를 입력할 수 있습니다. 비워 두면 위 날짜를 표시합니다." />
                <input aria-label="표시 날짜" value={value.displayDate || ""} onChange={event => updateField("displayDate", event.target.value)} placeholder="예: 2026.07 / 2026.07.25–26" className="mt-2 w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none placeholder:text-white/26 focus:border-[#a9bcff]" />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel label="행사 소개" hint="어떤 행사인지 짧게 설명합니다. 맡은 업무는 수행 범위에 따로 작성합니다." />
                <textarea
                  aria-label="행사 소개"
                  value={value.summary}
                  onChange={(event) => updateField("summary", event.target.value)}
                  rows={4}
                  className="mt-2 w-full rounded-[1.4rem] border border-white/10 bg-black/20 px-4 py-3 text-white outline-none placeholder:text-white/26 focus:border-[#a9bcff]"
                />
                <label className="mt-3 flex items-start gap-2 text-sm text-white/80">
                  <input type="checkbox" className="mt-1" checked={Boolean(value.compactIntro)}
                    onChange={event => updateField("compactIntro", event.target.checked)} />
                  <span>상세 상단에 장소와 규모만 간단히 표시
                    <span className="block text-xs text-white/60">행사 소개는 검색 결과와 링크 공유에 사용합니다. 맡은 일은 그대로 표시합니다.</span>
                  </span>
                </label>
              </div>
              <div>
                <FieldLabel label="장소" hint="프로젝트가 열린 장소를 적어 주세요." />
                <input
                  aria-label="장소"
                  value={value.location || ""}
                  onChange={(event) => updateField("location", event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none focus:border-[#a9bcff]"
                />
              </div>
              <div>
                <FieldLabel label="파트너" hint="함께한 단체나 주최 측을 프로젝트 정보에 표시합니다." />
                <input
                  aria-label="파트너"
                  value={value.partner || ""}
                  onChange={(event) => updateField("partner", event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none focus:border-[#a9bcff]"
                />
              </div>
              <div>
                <FieldLabel label="현재 상태" hint="상단의 초안 저장·공개 상태로 저장·보관 버튼으로 변경합니다. 운영 화면에는 배포 후 반영됩니다." />
                <p className="mt-2 text-white/80">{value.status === "published" ? "발행" : value.status === "archived" ? "보관" : "초안"}</p>
              </div>
              <div className="sm:col-span-2 rounded-[1.4rem] border border-white/10 bg-black/20 p-4">
                {value.schemaVersion === 2 ? <>
                  <label htmlFor="home-project-order" className="text-[0.94rem] font-medium text-white/82">홈 프로젝트 순서</label>
                  <select id="home-project-order" value={value.homeOrder ?? ""} onChange={event => updateField("homeOrder", event.target.value ? Number(event.target.value) : null)} className="mt-3 w-full rounded-2xl border border-white/10 bg-neutral-950 px-4 py-3 text-white outline-none focus:border-[#a9bcff]">
                    <option value="">미지정</option>
                    {[1, 2, 3, 4].map(order => <option key={order} value={order}>#{order}</option>)}
                  </select>
                  <p className="mt-3 text-[0.82rem] leading-[1.6] text-white/60">공개된 프로젝트 중 대표 사진이 있는 앞의 두 건이 홈에 표시됩니다. 같은 번호는 이번에 저장한 프로젝트가 가져갑니다. 모든 번호가 미지정이면 최신 사례를 자동 선정합니다.</p>
                </> : <p className="text-sm text-white/60">기존 종합 사례는 상세 주소를 유지하며, 현재 행사 목록과 홈 대표 선정에는 포함되지 않습니다.</p>}
              </div>
            </div>
          </div>

          <div className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-5 sm:p-6">
            <SectionHeading label="태그 및 검색" hint="목록 필터, 검색, 상세 태그 노출에 쓰이는 값들입니다." />
            <div className="mt-5 space-y-5">
              <TagField
                label="Roles"
                values={value.roles}
                suggestions={roleSuggestions}
                onChange={(nextValue) => updateField("roles", nextValue)}
                placeholder="Enter나 쉼표로 추가"
              />
              <TagField
                label="Categories"
                values={value.categories}
                suggestions={categorySuggestions}
                onChange={(nextValue) => updateField("categories", nextValue)}
                placeholder="Enter나 쉼표로 추가"
              />
              <TagField
                label="Search Terms"
                values={value.search_terms}
                suggestions={[]}
                onChange={(nextValue) => updateField("search_terms", nextValue)}
                placeholder="영문명, 행사명 변형, 장소명 등을 추가"
              />
            </div>
          </div>

          <div className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-5 sm:p-6">
            <SectionHeading label="프로젝트 설명" hint="상세 페이지에서 프로젝트 노트와 본문 설명으로 쓰이는 영역입니다." />
            <div className="mt-5 grid gap-4">
              {[
                ["goals", "목표", value.goals || ""],
                ["our_role", "역할", value.our_role || ""],
                ["process", "운영 방식", value.process || ""],
              ].map(([key, label, fieldValue]) => (
                <div key={key}>
                  <label className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/46">{label}</label>
                  <textarea
                    aria-label={label}
                    rows={4}
                    value={fieldValue}
                    onChange={(event) => updateField(key as keyof PortfolioEditorPayload, event.target.value)}
                    className="mt-2 w-full rounded-[1.4rem] border border-white/10 bg-black/20 px-4 py-3 text-white outline-none placeholder:text-white/26 focus:border-[#a9bcff]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <SectionHeading label="Metrics" hint="상세 페이지 상단 fact band에 짧게 노출되는 수치·속성 정보입니다. 예: 참여 규모, 진행 도시, 집회 유형." />
              <button
                type="button"
                onClick={() => updateField("metrics", [...value.metrics, createMetric()])}
                className="inline-flex items-center rounded-full border border-white/10 px-3 py-1 text-[0.8rem] font-medium text-white/70"
              >
                지표 추가
              </button>
            </div>
            <div className="mt-5 grid gap-3">
              {value.metrics.map((metric, index) => (
                <div key={`metric-${index}`} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                  <input
                    value={metric.label}
                    onChange={(event) =>
                      updateField(
                        "metrics",
                        value.metrics.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, label: event.target.value } : item,
                        ),
                      )
                    }
                    placeholder="label"
                    className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none placeholder:text-white/26 focus:border-[#a9bcff]"
                  />
                  <input
                    value={metric.value}
                    onChange={(event) =>
                      updateField(
                        "metrics",
                        value.metrics.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, value: event.target.value } : item,
                        ),
                      )
                    }
                    placeholder="value"
                    className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none placeholder:text-white/26 focus:border-[#a9bcff]"
                  />
                  <button
                    type="button"
                    onClick={() => updateField("metrics", value.metrics.filter((_, itemIndex) => itemIndex !== index))}
                    className="rounded-2xl border border-white/10 px-4 py-3 text-[0.86rem] text-white/52"
                  >
                    삭제
                  </button>
                </div>
              ))}
              {value.metrics.length === 0 && <p className="text-[0.9rem] text-white/36">등록된 지표가 없습니다.</p>}
            </div>
          </div>

          <div className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-5 sm:p-6">
            <SectionHeading label="본문 Markdown" hint="상세 설명 영역에 들어가는 긴 글입니다. 줄바꿈과 목록은 markdown으로 작성합니다." />
            <textarea
              aria-label="본문 Markdown"
              rows={12}
              value={value.content}
              onChange={(event) => updateField("content", event.target.value)}
              className="mt-5 w-full rounded-[1.4rem] border border-white/10 bg-black/20 px-4 py-3 text-[0.95rem] leading-[1.75] text-white outline-none placeholder:text-white/26 focus:border-[#a9bcff]"
            />
          </div>
        </section>

        <section className="space-y-6">
          <div className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-5 sm:p-6">
            <SectionHeading label="Hero Media" hint="목록 대표 카드와 상세 상단 히어로에 공통으로 쓰이는 대표 미디어입니다." />
            <div className="mt-5 space-y-4">
              <select
                aria-label="대표 미디어 형식"
                value={value.heroMedia.type}
                onChange={(event) =>
                  updateField("heroMedia", {
                    ...value.heroMedia,
                    type: event.target.value as "image" | "video",
                  })
                }
                className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none focus:border-[#a9bcff]"
              >
                <option value="image">image</option>
                <option value="video">video</option>
              </select>

              <div>
                <label className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/46">Alt</label>
                <input
                  value={value.heroMedia.alt}
                  onChange={(event) =>
                    updateField("heroMedia", {
                      ...value.heroMedia,
                      alt: event.target.value,
                    })
                  }
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none focus:border-[#a9bcff]"
                />
              </div>

              <MediaPreview
                type={value.heroMedia.type}
                currentUrl={value.heroMedia.existingUrl}
                currentPoster={value.heroMedia.existingPoster}
                file={heroFile}
                label="Hero"
              />

              <div className="grid gap-3">
                <div>
                  <label className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/46">Hero 업로드</label>
                  <input
                    key={`hero-file-${uploadRevision}`}
                    type="file"
                    accept={value.heroMedia.type === "video" ? "video/mp4" : "image/jpeg,image/png,image/webp"}
                    onChange={(event) => setHeroFile(event.target.files?.[0] || null)}
                    className="mt-2 block w-full text-[0.9rem] text-white/65 file:mr-4 file:rounded-full file:border-0 file:bg-[#a9bcff] file:px-4 file:py-2 file:text-[0.84rem] file:font-semibold file:text-[#162349]"
                  />
                </div>

                {value.heroMedia.type === "video" && (
                  <div>
                    <label className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/46">Poster 업로드</label>
                    <input
                      key={`hero-poster-${uploadRevision}`}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => setHeroPosterFile(event.target.files?.[0] || null)}
                      className="mt-2 block w-full text-[0.9rem] text-white/65 file:mr-4 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-2 file:text-[0.84rem] file:font-semibold file:text-[#162349]"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <SectionHeading label="Gallery" hint="상세 페이지의 장면 기록 섹션에 순서대로 들어가는 이미지·영상입니다." />
              <button
                type="button"
                onClick={() => updateField("gallery", [...value.gallery, createGalleryItem()])}
                className="inline-flex items-center rounded-full border border-white/10 px-3 py-1 text-[0.8rem] font-medium text-white/70"
              >
                미디어 추가
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {value.gallery.map((item, index) => (
                <div key={item.id} className="rounded-[1.4rem] border border-white/10 bg-black/20 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[0.9rem] font-medium text-white/78">Gallery #{index + 1}</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => moveGalleryItem(item.id, -1)}
                        className="rounded-full border border-white/10 px-3 py-1 text-[0.76rem] text-white/58"
                      >
                        위로
                      </button>
                      <button
                        type="button"
                        onClick={() => moveGalleryItem(item.id, 1)}
                        className="rounded-full border border-white/10 px-3 py-1 text-[0.76rem] text-white/58"
                      >
                        아래로
                      </button>
                      <button
                        type="button"
                        onClick={() => removeGalleryItem(item.id)}
                        className="rounded-full border border-white/10 px-3 py-1 text-[0.76rem] text-[#ffb1b1]"
                      >
                        삭제
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4">
                    <select
                      value={item.type}
                      onChange={(event) =>
                        updateGalleryItem(item.id, (current) => ({
                          ...current,
                          type: event.target.value as "image" | "video",
                        }))
                      }
                      className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none focus:border-[#a9bcff]"
                    >
                      <option value="image">image</option>
                      <option value="video">video</option>
                    </select>

                    <MediaPreview
                      type={item.type}
                      currentUrl={item.existingUrl}
                      currentPoster={item.existingPoster}
                      file={galleryFiles[item.id]}
                      label={`Gallery ${index + 1}`}
                    />

                    <div className="grid gap-3">
                      <input
                        value={item.alt}
                        onChange={(event) =>
                          updateGalleryItem(item.id, (current) => ({
                            ...current,
                            alt: event.target.value,
                          }))
                        }
                        placeholder="alt"
                        className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none placeholder:text-white/26 focus:border-[#a9bcff]"
                      />
                      <input
                        value={item.caption || ""}
                        onChange={(event) =>
                          updateGalleryItem(item.id, (current) => ({
                            ...current,
                            caption: event.target.value,
                          }))
                        }
                        placeholder="caption"
                        className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none placeholder:text-white/26 focus:border-[#a9bcff]"
                      />
                      <input
                        key={`gallery-file-${uploadRevision}`}
                        type="file"
                        accept={item.type === "video" ? "video/mp4" : "image/jpeg,image/png,image/webp"}
                        onChange={(event) =>
                          setGalleryFiles((prev) => ({
                            ...prev,
                            [item.id]: event.target.files?.[0] || null,
                          }))
                        }
                        className="block w-full text-[0.9rem] text-white/65 file:mr-4 file:rounded-full file:border-0 file:bg-[#a9bcff] file:px-4 file:py-2 file:text-[0.84rem] file:font-semibold file:text-[#162349]"
                      />
                      {item.type === "video" && (
                        <input
                          key={`gallery-poster-${uploadRevision}`}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(event) =>
                            setGalleryPosterFiles((prev) => ({
                              ...prev,
                              [item.id]: event.target.files?.[0] || null,
                            }))
                          }
                          className="block w-full text-[0.9rem] text-white/65 file:mr-4 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-2 file:text-[0.84rem] file:font-semibold file:text-[#162349]"
                        />
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {value.gallery.length === 0 && <p className="text-[0.9rem] text-white/36">등록된 gallery가 없습니다.</p>}
            </div>
          </div>

          <div className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-5 sm:p-6">
            <SectionHeading label="Related Cases" hint="상세 하단의 '함께 보면 좋은 프로젝트'를 수동으로 큐레이션하는 기능입니다. 글이 많아져도 원하는 케이스를 직접 연결할 수 있습니다." />
            <div className="mt-5 grid gap-3">
              {relatedOptions.map((item) => {
                const checked = value.related_cases.includes(item.slug);
                return (
                  <label
                    key={item.slug}
                    className="flex items-start gap-3 rounded-[1.1rem] border border-white/10 bg-black/20 px-4 py-3"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) => {
                        if (event.target.checked) {
                          updateField("related_cases", [...value.related_cases, item.slug]);
                        } else {
                          updateField(
                            "related_cases",
                            value.related_cases.filter((relatedSlug) => relatedSlug !== item.slug),
                          );
                        }
                      }}
                      className="mt-1 size-4 rounded border-white/20"
                    />
                    <div>
                      <p className="text-[0.92rem] font-medium text-white">{item.title}</p>
                      <p className="mt-1 text-[0.82rem] text-white/42">
                        {item.slug} · {item.status}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </fieldset>
  );
}
