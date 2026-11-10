"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useActionState, useId, useRef } from "react";

import {
  deleteConversation,
  renameConversation,
} from "@/app/actions/conversations";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import {
  initialFormState,
  type Conversation,
  type FormState,
} from "@/lib/types";

/** Title + rename (dialog) + delete (two-step). */
export function ConversationHeader({
  organizationId,
  conversation,
}: {
  organizationId: string;
  conversation: Conversation;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId(); // unique even if Next keeps a hidden copy of this page
  const [state, formAction, pending] = useActionState(
    async (prev: FormState, formData: FormData) => {
      const result = await renameConversation(
        organizationId,
        conversation.id,
        prev,
        formData,
      );
      if (result.status === "success") dialog.current?.close();
      return result;
    },
    initialFormState,
  );

  return (
    <div className="flex items-center gap-2 border-b border-white/[0.06] pb-3">
      <h2 className="min-w-0 flex-1 truncate font-medium text-white">
        {conversation.title}
      </h2>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label="Rename conversation"
        className="grid size-8 place-items-center rounded-lg text-zinc-500 hover:bg-white/[0.05] hover:text-white"
      >
        <Pencil className="size-3.5" />
      </button>
      <ActionButton
        action={deleteConversation.bind(null, organizationId, conversation.id)}
        variant="ghost"
        confirmLabel="Click again to delete"
        pendingLabel="Deleting…"
        icon={<Trash2 className="size-3.5" />}
      >
        Delete
      </ActionButton>

      <dialog
        ref={dialog}
        aria-labelledby={`${id}-heading`}
        className="bg-ink-raised m-auto w-[min(28rem,calc(100vw-2rem))] rounded-3xl border border-white/10 p-0 text-white backdrop:bg-black/60"
      >
        <form action={formAction} className="space-y-5 p-6" noValidate>
          <h2 id={`${id}-heading`} className="text-lg font-medium">
            Rename conversation
          </h2>
          <Field
            id={`${id}-title`}
            name="title"
            label="Title"
            maxLength={120}
            defaultValue={state.values?.title ?? conversation.title}
            error={state.fieldErrors?.title}
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </Button>
            <Button type="submit" loading={pending}>
              Save
            </Button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
