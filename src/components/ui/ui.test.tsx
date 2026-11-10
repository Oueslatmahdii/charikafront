import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Alert } from "./alert";
import { Button } from "./button";
import { Field } from "./field";
import { PasswordField } from "./password-field";

describe("PasswordField", () => {
  it("hides the password by default and can reveal it", async () => {
    const user = userEvent.setup();
    render(
      <PasswordField
        name="password"
        label="Password"
        autoComplete="current-password"
      />,
    );

    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(input).toHaveAttribute("type", "password");
  });

  it("shows a live strength meter when asked", async () => {
    const user = userEvent.setup();
    render(
      <PasswordField
        name="password"
        label="Password"
        autoComplete="new-password"
        showStrength
      />,
    );

    expect(screen.getByText(/Use 8\+ characters/)).toBeInTheDocument();
    await user.type(
      screen.getByLabelText("Password"),
      "correct horse battery staple",
    );
    expect(screen.getByText(/Strength:/)).toHaveTextContent(/Strong|Excellent/);
  });

  it("links the error message for screen readers", () => {
    render(
      <PasswordField
        name="password"
        label="Password"
        autoComplete="new-password"
        error="Too short."
      />,
    );

    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Too short.");
  });
});

describe("Field", () => {
  it("connects label, input and error", () => {
    render(
      <Field id="email" label="Email" error="Enter a valid email address." />,
    );

    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Enter a valid email address.");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter a valid email address.",
    );
  });

  it("shows a hint when there is no error", () => {
    render(<Field id="email" label="Email" hint="We never share it." />);

    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
      "We never share it.",
    );
    expect(screen.getByLabelText("Email")).not.toHaveAttribute("aria-invalid");
  });
});

describe("Alert", () => {
  it("uses role=alert for errors and role=status otherwise", () => {
    render(
      <>
        <Alert tone="error">Bad</Alert>
        <Alert tone="success">Good</Alert>
      </>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Bad");
    expect(screen.getByRole("status")).toHaveTextContent("Good");
  });
});

describe("Button", () => {
  it("is disabled and busy while loading", () => {
    render(<Button loading>Save</Button>);

    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });
});
