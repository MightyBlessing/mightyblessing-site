import { createContext } from "react";

export type InquiryDraft = { email: string; message: string; includeReference: boolean };

// Owned by the persistent site frame. No draft data in browser storage or history.
export const InquiryDrafts = createContext<Map<string, InquiryDraft> | null>(null);
