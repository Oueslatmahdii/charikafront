/** Shapes of the backend API (FastAPI, /api/v1). Keep in sync with app/schemas/*.py. */

export type UserStatus = "active" | "inactive" | "suspended";

export type User = {
  id: string;
  email: string;
  full_name: string;
  status: UserStatus;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
  email_verified: boolean;
  email_verified_at: string | null;
};

/** In-app notification (the bell). */
export type AppNotification = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  /** Frontend path to open, e.g. /organizations/<id>/documents/<doc> */
  link: string | null;
  organization_id: string | null;
  read_at: string | null;
  created_at: string;
};

export type MembershipRole = "owner" | "admin" | "employee";
export type MembershipStatus = "active" | "suspended";

/** Mirrors app/core/permissions.py on the backend. */
export type Permission =
  | "org:read"
  | "org:update"
  | "org:delete"
  | "members:read"
  | "members:manage"
  | "members:change_role"
  | "invitations:manage"
  | "documents:read"
  | "documents:upload"
  | "documents:manage"
  | "billing:read"
  | "billing:manage"
  | "audit:read";

/** An organization as seen by the current user (includes THEIR role in it). */
export type Organization = {
  id: string;
  name: string;
  role: MembershipRole;
  /** What the current user may do here (UI hints; the backend enforces). */
  permissions: Permission[];
  created_at: string;
  updated_at: string;
};

export type FileType = "pdf" | "docx" | "txt" | "md";
export type DocumentStatus = "uploaded" | "processing" | "ready" | "failed";

export type DocumentItem = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  original_filename: string;
  file_type: FileType;
  size_bytes: number;
  sha256: string;
  status: DocumentStatus;
  /** Reason code when status is "failed" (encrypted_pdf, needs_ocr, ...). */
  processing_error: string | null;
  page_count: number | null;
  /** "page" (PDF) or "section" (Word/TXT/Markdown) */
  page_kind: "page" | "section" | null;
  char_count: number | null;
  processed_at: string | null;
  extracted_metadata: {
    title?: string;
    author?: string;
    created?: string;
    ocr_pages?: number;
  } | null;
  /** Passages indexed for the assistant (null until processed). */
  chunk_count: number | null;
  embedding_model: string | null;
  uploaded_by: { id: string; full_name: string } | null;
  created_at: string;
  updated_at: string;
};

export type CategoryCount = { name: string; count: number };

/** A source the assistant used: [number] in the answer text. */
export type Citation = {
  number: number;
  document_id: string;
  document_title: string;
  page_number: number;
  page_kind: "page" | "section";
  snippet: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  status: "complete" | "streaming" | "interrupted" | "error";
  citations: Citation[];
  /** false: the documents don't contain the answer */
  found: boolean | null;
  /** true: the answer cites at least one real source */
  grounded: boolean | null;
  model: string | null;
  error_code: string | null;
  created_at: string;
};

export type Conversation = {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
};

export type ConversationDetail = Conversation & { messages: ChatMessage[] };

/** Extracted text of one page/section (GET .../documents/{id}/pages). */
export type DocumentPageText = {
  page_number: number;
  text: string;
  char_count: number;
  /** Read from a scanned image: may contain recognition mistakes. */
  ocr: boolean;
};

export type Member = {
  id: string; // membership id — used in /members/{id}
  user_id: string;
  email: string;
  full_name: string;
  role: MembershipRole;
  status: MembershipStatus;
  joined_at: string;
};

export type InvitationStatus =
  "pending" | "accepted" | "declined" | "revoked" | "expired";

export type Invitation = {
  id: string;
  email: string;
  role: MembershipRole;
  status: InvitationStatus;
  expires_at: string;
  invited_by_id: string | null;
  created_at: string;
  responded_at: string | null;
};

/** An invitation in the signed-in user's inbox (GET /users/me/invitations). */
export type MyInvitation = {
  id: string;
  organization_id: string;
  organization_name: string;
  role: MembershipRole;
  invited_by_name: string | null;
  expires_at: string;
  created_at: string;
};

/** What the invitation page shows (POST /invitations/preview, no sign-in needed). */
export type InvitationPreview = {
  organization_id: string;
  organization_name: string;
  email: string;
  role: MembershipRole;
  status: InvitationStatus;
  expires_at: string;
  invited_by_name: string | null;
};

/** Every paginated backend list: ?limit=&offset= */
export type Page<T> = {
  items: T[];
  total: number;
  limit: number;
  offset: number;
};

export type TokenResponse = {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  expires_in: number; // seconds
};

export type ApiErrorDetail = {
  field?: string | null;
  message: string;
  type?: string | null;
};

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[] | Record<string, unknown> | null;
    request_id?: string;
  };
};

/** State returned by every form Server Action (used with React's useActionState). */
export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Values to put back in the form after an error (never passwords). */
  values?: Record<string, string>;
  /** Seconds until a locked account can try again. */
  retryAfter?: number;
  /** Set on success; used as a React `key` to reset a form after saving. */
  submittedAt?: number;
};

export const initialFormState: FormState = { status: "idle" };

// --- Billing (Phase 13) ---------------------------------------------------------

export type PlanId = "free" | "pro" | "business";

export type Plan = {
  id: PlanId;
  name: string;
  price_cents: number;
  currency: string;
  /** null = unlimited */
  members: number | null;
  documents: number | null;
  storage_mb: number | null;
  questions_per_month: number | null;
  features: string[];
};

export type Invoice = {
  id: string;
  plan: PlanId;
  amount_cents: number;
  currency: string;
  status: "paid" | "failed";
  period_start: string | null;
  period_end: string | null;
  created_at: string;
};

export type BillingOverview = {
  subscription: {
    plan: Plan;
    status: "active" | "past_due";
    current_period_start: string | null;
    current_period_end: string | null;
    cancel_at_period_end: boolean;
    grace_until: string | null;
    provider: string | null;
  };
  usage: {
    members: number;
    documents: number;
    storage_bytes: number;
    questions_this_month: number;
  };
  plans: Plan[];
  invoices: Invoice[];
  can_manage: boolean;
};

export type CheckoutSession = {
  organization_id: string;
  organization_name: string;
  plan: Plan;
};

// --- Audit log (Phase 14) -------------------------------------------------------

export type AuditLogItem = {
  id: string;
  action: string;
  /** null = the system (payment provider, scheduled task) or a deleted account */
  actor: { id: string; full_name: string; email: string } | null;
  target_type: string | null;
  target_id: string | null;
  details: Record<string, unknown> | null;
  ip: string | null;
  created_at: string;
};
