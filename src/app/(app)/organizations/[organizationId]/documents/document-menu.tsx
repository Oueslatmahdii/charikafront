"use client";

import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useActionState, useRef } from "react";

import { updateDocument } from "@/app/actions/documents";
import { ActionButton } from "@/components/ui/action-button";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { usePopover } from "@/components/ui/use-popover";
import { cn, delay } from "@/lib/cn";
import {
  initialFormState,
  type DocumentItem,
  type FormState,
} from "@/lib/types";

/**
 * "⋯" menu on a document the current user may change (uploader, or
 * owner/admin): edit details (in a native <dialog>) or delete (two-step).
 */
export function DocumentMenu({
  organizationId,
  document,
  categories,
  deleteAction,
}: {
  organizationId: string;
  document: DocumentItem;
  categories: string[];
  deleteAction: () => Promise<FormState>;
}) {
  const { open, toggle, close, rootRef, triggerRef, panelId } = usePopover();
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Actions for ${document.title}`}
        className={cn(
          "grid size-8 place-items-center rounded-lg transition-colors",
          open
            ? "bg-white/[0.08] text-white"
            : "text-zinc-500 hover:bg-white/[0.05] hover:text-white",
        )}
      >
        <MoreHorizontal className="size-4" />
      </button>

      {open && (
        <div
          id={panelId}
          className="animate-in bg-ink-soft/95 absolute top-full right-0 z-30 mt-2 w-56 rounded-2xl border border-white/10 p-1.5 shadow-[0_24px_60px_-12px_rgb(0_0_0/0.8)] backdrop-blur-xl"
          style={delay(0)}
        >
          <button
            type="button"
            onClick={() => {
              close();
              dialogRef.current?.showModal();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-zinc-200 hover:bg-white/[0.06] hover:text-white"
          >
            <Pencil className="size-3.5" />
            Edit details
          </button>
          <ActionButton
            action={deleteAction}
            variant="menu-danger"
            confirmLabel="Click again to delete"
            pendingLabel="Deleting…"
            onSuccess={close}
            icon={<Trash2 className="size-3.5" />}
          >
            Delete document
          </ActionButton>
        </div>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby={`edit-${document.id}`}
        className="bg-ink-raised m-auto w-[min(32rem,calc(100vw-2rem))] rounded-3xl border border-white/10 p-0 text-white shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      >
        <EditForm
          organizationId={organizationId}
          document={document}
          categories={categories}
          onDone={() => dialogRef.current?.close()}
        />
      </dialog>
    </div>
  );
}

function EditForm({
  organizationId,
  document,
  categories,
  onDone,
}: {
  organizationId: string;
  document: DocumentItem;
  categories: string[];
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    async (prev: FormState, formData: FormData) => {
      const result = await updateDocument(
        organizationId,
        document.id,
        prev,
        formData,
      );
      if (result.status === "success") onDone();
      return result;
    },
    initialFormState,
  );
  const values = state.status === "error" ? state.values : undefined;
  const listId = `categories-${document.id}`;

  return (
    <form action={formAction} className="space-y-5 p-6" noValidate>
      <h2 id={`edit-${document.id}`} className="text-lg font-medium">
        Edit document details
      </h2>
      {state.status === "error" && state.message && (
        <Alert tone="error">{state.message}</Alert>
      )}
      <Field
        id={`title-${document.id}`}
        name="title"
        label="Title"
        required
        maxLength={200}
        defaultValue={values?.title ?? document.title}
        error={state.fieldErrors?.title}
      />
      <Field
        id={`category-${document.id}`}
        name="category"
        label="Category"
        hint="Leave empty for no category."
        maxLength={50}
        list={listId}
        defaultValue={values?.category ?? document.category ?? ""}
        error={state.fieldErrors?.category}
      />
      <datalist id={listId}>
        {categories.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <div className="space-y-2">
        <label
          htmlFor={`description-${document.id}`}
          className="text-[13px] font-medium tracking-wide text-zinc-300"
        >
          Description
        </label>
        <textarea
          id={`description-${document.id}`}
          name="description"
          rows={3}
          maxLength={2000}
          defaultValue={values?.description ?? document.description ?? ""}
          className={cn(inputClass, "h-auto py-3")}
        />
        {state.fieldErrors?.description && (
          <p role="alert" className="text-[13px] text-rose-300">
            {state.fieldErrors.description}
          </p>
        )}
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
