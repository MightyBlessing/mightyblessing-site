"use client";

import { useContext, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { toAbsoluteUrl } from "@/lib/seo";
import { InquiryDrafts } from "@/components/inquiry/InquiryDrafts";

const CONTACT_EMAIL = "contact@mightyblessing.com";
const REQUEST_TIMEOUT_MS = 20_000;
const UNCONFIRMED_DELIVERY = `전송 결과를 확인하지 못했습니다. 작성하신 내용은 그대로 남아 있습니다. 이미 전달되었을 수 있으니, 다시 보내기 전에 ${CONTACT_EMAIL}으로 접수 여부를 확인해 주세요.`;

type InquiryResult =
  | { delivery: "email" }
  | { delivery: "mailto"; to: string; subject: string }
  | { delivery: "error"; message: string };

type InquiryFormState = {
  email: string;
  message: string;
  company: string;
};

const initialState: InquiryFormState = {
  email: "",
  message: "",
  company: "",
};

const subscribeToHydration = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

type FieldErrors = Partial<Record<"email" | "message", string>>;

function buildMailBody(value: InquiryFormState) {
  return [
    "새 프로젝트 문의가 도착했습니다.",
    "",
    `회신받을 이메일: ${value.email}`,
    "",
    "[문의 내용]",
    value.message,
  ].join("\n");
}

export function InquiryForm({ reference }: { reference?: { title: string; path: string } } = {}) {
  const fieldId = useId();
  const isHydrated = useSyncExternalStore(subscribeToHydration, getClientSnapshot, getServerSnapshot);
  const emailInput = useRef<HTMLInputElement>(null);
  const messageInput = useRef<HTMLTextAreaElement>(null);
  const activeRequest = useRef<AbortController | null>(null);
  const drafts = useContext(InquiryDrafts);
  const draftKey = reference?.path ?? "general";
  const draft = drafts?.get(draftKey);
  const [value, setValue] = useState(draft ? { ...initialState, email: draft.email, message: draft.message } : initialState);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [mailtoHref, setMailtoHref] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [includeReference, setIncludeReference] = useState(draft?.includeReference ?? true);
  const [copyStatus, setCopyStatus] = useState("");

  useEffect(() => () => {
    const request = activeRequest.current;
    activeRequest.current = null;
    request?.abort();
  }, []);

  function remember({ email, message }: InquiryFormState, include: boolean) {
    if (!email && !message && include) drafts?.delete(draftKey);
    else drafts?.set(draftKey, { email, message, includeReference: include });
  }

  function toggleReference() {
    setIncludeReference(!includeReference);
    remember(value, !includeReference);
    setFieldErrors(prev => ({ ...prev, message: undefined }));
    setMailtoHref("");
    setSuccess("");
  }

  function clearDraft() {
    drafts?.delete(draftKey);
    setValue(initialState);
    setIncludeReference(true);
    setFieldErrors({});
    setCopyStatus("");
    setMailtoHref("");
    setError("");
    setSuccess("");
  }

  function updateField<Key extends keyof InquiryFormState>(key: Key, nextValue: InquiryFormState[Key]) {
    if (key === "message") setCopyStatus("");
    const next = { ...value, [key]: nextValue };
    setValue(next);
    if (key !== "company") remember(next, includeReference);
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    setError("");
    setSuccess("");
    setMailtoHref("");
  }

  const referenceNote = reference && includeReference ? `\n\n참고 프로젝트: ${reference.title}\n${toAbsoluteUrl(reference.path)}` : "";
  const messageLimit = 10000 - referenceNote.length;
  const directMail = reference && includeReference
    ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`[프로젝트 문의] ${reference.title}`)}&body=${encodeURIComponent(referenceNote.trim())}`
    : `mailto:${CONTACT_EMAIL}`;

  async function copyMessage() {
    const input = messageInput.current;
    if (!input || !value.message.trim()) return;
    try {
      await navigator.clipboard.writeText(value.message);
      if (input.value === value.message) setCopyStatus("문의 내용을 복사했습니다. 메일 본문에 붙여 넣어 주세요.");
    } catch {
      if (input.value !== value.message) return;
      input.focus();
      input.select();
      setCopyStatus("자동으로 복사하지 못했습니다. 선택된 내용을 직접 복사해 주세요.");
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isHydrated || activeRequest.current) return;
    setError("");
    setSuccess("");
    setMailtoHref("");

    const nextErrors: FieldErrors = {};
    if (!value.email.trim()) nextErrors.email = "회신받을 이메일을 입력해 주세요.";
    else if (value.email.trim().length > 254) nextErrors.email = "이메일은 254자 이내로 입력해 주세요.";
    else if (emailInput.current?.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email.trim())) nextErrors.email = "이메일 주소를 다시 확인해 주세요.";
    if (!value.message.trim()) nextErrors.message = "문의 내용을 입력해 주세요.";
    else if (value.message.trimEnd().length > messageLimit) nextErrors.message = `문의 내용은 ${messageLimit.toLocaleString("ko-KR")}자 이내로 입력해 주세요.`;
    setFieldErrors(nextErrors);

    if (nextErrors.email || nextErrors.message) {
      if (nextErrors.email) emailInput.current?.focus();
      else messageInput.current?.focus();
      return;
    }

    const submittedValue = { ...value, message: value.message.trimEnd() + referenceNote };

    const controller = new AbortController();
    activeRequest.current = controller;
    setIsSubmitting(true);

    let timedOut = false;
    let rejectAborted: () => void = () => {};
    // Race the entire response, including its body. Aborting alone cannot bound
    // a stalled transport, and a late response must never clear newer input.
    const aborted = new Promise<never>((_resolve, reject) => {
      rejectAborted = () => reject(new Error("Inquiry request stopped"));
      controller.signal.addEventListener("abort", rejectAborted, { once: true });
    });
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    try {
      const result = await Promise.race([
        (async (): Promise<InquiryResult> => {
          const response = await fetch("/api/inquiry", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(submittedValue),
            signal: controller.signal,
          });

          // Proxy and provider failures may contain HTML or internal details.
          // Only successful, recognized delivery results are trusted here.
          if (!response.ok) {
            return {
              delivery: "error",
              message: response.status === 400
                ? "이메일 형식과 문의 내용을 확인해 주세요. 작성하신 내용은 그대로 남아 있습니다."
                : UNCONFIRMED_DELIVERY,
            };
          }
          const data: unknown = await response.json();
          if (typeof data !== "object" || data === null || !("ok" in data) || data.ok !== true || !("delivery" in data)) {
            return { delivery: "error", message: UNCONFIRMED_DELIVERY };
          }
          if (data.delivery === "email") return { delivery: "email" };
          if (data.delivery === "mailto") {
            return {
              delivery: "mailto",
              to: "to" in data && typeof data.to === "string" ? data.to : CONTACT_EMAIL,
              subject: "subject" in data && typeof data.subject === "string" ? data.subject : "[프로젝트 문의]",
            };
          }
          return { delivery: "error", message: UNCONFIRMED_DELIVERY };
        })(),
        aborted,
      ]);
      if (activeRequest.current !== controller) return;

      if (result.delivery === "error") {
        setError(result.message);
        return;
      }
      if (result.delivery === "mailto") {
        const href = `mailto:${result.to}?subject=${encodeURIComponent(
          result.subject,
        )}&body=${encodeURIComponent(buildMailBody(submittedValue))}`;
        setMailtoHref(href);
        setSuccess("아직 문의가 접수되지 않았습니다. 아래 링크를 열고 메일 앱에서 보내기를 눌러 주세요.");
        return;
      }

      clearDraft();
      setSuccess("문의가 접수되었습니다. 내용을 확인한 뒤 이메일로 답변드리겠습니다.");
    } catch {
      if (activeRequest.current === controller) {
        setError(`${timedOut ? "응답이 지연되어 " : ""}${UNCONFIRMED_DELIVERY}`);
      }
    } finally {
      clearTimeout(timeout);
      controller.signal.removeEventListener("abort", rejectAborted);
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setIsSubmitting(false);
      }
    }
  }

  const form = (
    <form method="post" action="/api/inquiry" noValidate onSubmit={handleSubmit} className="inquiry-form" aria-busy={isSubmitting}>
      <noscript><p className="inquiry-status">문의는 <a href={directMail} className="underline">이메일로 보내 주세요.</a></p></noscript>
      {reference && includeReference && (
        <div className="inquiry-reference">
          <div>
            <span>참고 프로젝트</span>
            <a href={reference.path} target="_blank" rel="noopener noreferrer">{reference.title} ↗<span className="sr-only"> (새 탭)</span></a>
            <p>문의할 때 이 링크도 함께 보냅니다.</p>
          </div>
          <button type="button" disabled={!isHydrated || isSubmitting} onClick={toggleReference}>해제</button>
        </div>
      )}
      <input
        type="text"
        name="company"
        value={value.company}
        onChange={(event) => updateField("company", event.target.value)}
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
      />

      <label>회신받을 이메일<input
        ref={emailInput}
        type="email"
        name="email"
        aria-label="회신받을 이메일"
        value={value.email}
        onChange={(event) => updateField("email", event.target.value)}
        placeholder="name@example.com"
        className="inquiry-field"
        autoComplete="email"
        readOnly={!isHydrated || isSubmitting}
        aria-invalid={Boolean(fieldErrors.email)}
        aria-describedby={fieldErrors.email ? `${fieldId}-email-error` : undefined}
        required
      />{fieldErrors.email && <span id={`${fieldId}-email-error`} className="inquiry-status" data-error="true">{fieldErrors.email}</span>}</label>

      <div className="inquiry-message">
        <label>문의 내용<textarea
          ref={messageInput}
          name="message"
          aria-label="문의 내용"
          value={value.message}
          onChange={(event) => updateField("message", event.target.value)}
          placeholder="예) 신청은 저희가 받습니다. 행사 당일 QR 확인과 입장 안내만 맡길 수 있을까요?"
          rows={4}
          className="inquiry-field"
          readOnly={!isHydrated || isSubmitting}
          aria-invalid={Boolean(fieldErrors.message)}
          aria-describedby={`${fieldId}-attachment${fieldErrors.message ? ` ${fieldId}-message-error` : ""}`}
          required
        />{fieldErrors.message && <span id={`${fieldId}-message-error`} className="inquiry-status" data-error="true">{fieldErrors.message}</span>}</label>
        <p id={`${fieldId}-attachment`}>기획안이나 제안서는 <Link replace href="#inquiry-email">이메일로 보내 주세요.</Link></p>
      </div>

      {(error || success) && (
        <p
          role={error ? "alert" : "status"}
          aria-atomic="true"
          className="inquiry-status"
          data-error={Boolean(error)}
        >
          {error || success}
          {mailtoHref && <> <a href={mailtoHref} className="underline">메일 작성 창 열기 ↗</a></>}
        </p>
      )}

      <button
        type="submit"
        disabled={!isHydrated || isSubmitting}
        className="inquiry-submit"
      >
        {isSubmitting ? "전송 중..." : "문의 보내기"}
      </button>
      {(value.email || value.message || !includeReference) && (
        <div className="inquiry-draft">
          {(value.email || value.message) && <span>이 탭을 닫거나 새로고침하면 작성한 내용이 사라집니다.</span>}
          {!includeReference && <button type="button" disabled={isSubmitting} onClick={toggleReference}>참고 프로젝트 다시 넣기</button>}
          {(value.email || value.message) && <button type="button" disabled={isSubmitting} onClick={() => {
            if (!window.confirm("작성한 이메일 주소와 문의 내용을 지울까요?")) return;
            clearDraft();
            emailInput.current?.focus();
          }}>작성 내용 지우기</button>}
        </div>
      )}
    </form>
  );

  return (
    <div className="inquiry-layout">
      <div>
        {form}
        <p className="inquiry-privacy">
          입력한 이메일과 문의 내용은 상담과 회신에 사용합니다.<br />
          <Link href="/privacy" target="_blank" rel="noopener noreferrer">개인정보처리방침 ↗<span className="sr-only"> (새 탭)</span></Link>
        </p>
      </div>
      <aside className="inquiry-aside" id="inquiry-email" tabIndex={-1}>
        <h2>이메일로 문의하기</h2>
        {value.message.trim() && (
          <button type="button" className="inquiry-copy" onClick={copyMessage}>작성한 내용 복사</button>
        )}
        <p className="inquiry-copy-status" role="status" aria-atomic="true">{copyStatus}</p>
        <a className="inquiry-direct" href={directMail}>{CONTACT_EMAIL} ↗</a>
        <Link href="/capabilities" target="_blank" rel="noopener noreferrer" className="company-text-link">
          하는 일 살펴보기 ↗<span className="sr-only"> (새 탭)</span>
        </Link>
      </aside>
    </div>
  );
}
