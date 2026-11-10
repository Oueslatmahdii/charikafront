import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { FormState } from "@/lib/types";

import { ActionButton } from "./action-button";

describe("ActionButton", () => {
  it("runs the action and calls onSuccess", async () => {
    const user = userEvent.setup();
    const action = vi.fn(async (): Promise<FormState> => ({
      status: "success",
    }));
    const onSuccess = vi.fn();
    render(
      <ActionButton action={action} onSuccess={onSuccess}>
        Resend
      </ActionButton>,
    );

    await user.click(screen.getByRole("button", { name: "Resend" }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
    expect(action).toHaveBeenCalledOnce();
  });

  it("needs a second click when a confirmation is required", async () => {
    const user = userEvent.setup();
    const action = vi.fn(async (): Promise<FormState> => ({
      status: "success",
    }));
    render(
      <ActionButton action={action} confirmLabel="Click again to remove">
        Remove
      </ActionButton>,
    );

    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(action).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", { name: "Click again to remove" }),
    );
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
  });

  it("shows the backend's error message", async () => {
    const user = userEvent.setup();
    const action = async (): Promise<FormState> => ({
      status: "error",
      message: "An organization needs at least one active owner.",
    });
    render(<ActionButton action={action}>Leave</ActionButton>);

    await user.click(screen.getByRole("button", { name: "Leave" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "at least one active owner",
    );
  });
});
