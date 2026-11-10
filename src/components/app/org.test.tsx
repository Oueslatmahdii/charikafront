import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { Organization } from "@/lib/types";

import { OrgMonogram } from "./org-monogram";
import { OrgSwitcherMenu } from "./org-switcher-menu";
import { RoleBadge } from "./role-badge";

const pathname = vi.hoisted(() => ({ value: "/dashboard" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.value }));

const orgs: Organization[] = [
  {
    id: "org-1",
    name: "Atlas Logistics",
    role: "owner",
    permissions: ["org:read"],
    created_at: "2026-11-09T10:00:00Z",
    updated_at: "2026-11-09T10:00:00Z",
  },
  {
    id: "org-2",
    name: "Nova Studio",
    role: "employee",
    permissions: ["org:read"],
    created_at: "2026-11-09T10:00:00Z",
    updated_at: "2026-11-09T10:00:00Z",
  },
];

describe("RoleBadge / OrgMonogram", () => {
  it("shows the role label", () => {
    render(<RoleBadge role="admin" />);
    expect(screen.getByText("Admin")).toBeInTheDocument();
  });

  it("shows the organization initials", () => {
    const { container } = render(
      <OrgMonogram seed="x" name="Atlas Logistics" />,
    );
    expect(container).toHaveTextContent("AL");
  });
});

describe("OrgSwitcherMenu", () => {
  it("shows the organization from the URL as current", () => {
    pathname.value = "/organizations/org-2/settings";
    render(<OrgSwitcherMenu organizations={orgs} />);

    const button = screen.getByRole("button", { name: /Nova Studio/ });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveTextContent("Employee");
  });

  it("opens a list of organizations, closes on Escape", async () => {
    pathname.value = "/organizations/org-1";
    const user = userEvent.setup();
    render(<OrgSwitcherMenu organizations={orgs} />);

    await user.click(screen.getByRole("button", { name: /Atlas Logistics/ }));
    expect(screen.getByRole("link", { name: /Nova Studio/ })).toHaveAttribute(
      "href",
      "/organizations/org-2",
    );
    expect(
      screen.getByRole("link", { name: /Atlas Logistics/ }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: "New organization" }),
    ).toHaveAttribute("href", "/organizations/new");

    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("link", { name: /Nova Studio/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Atlas Logistics/ }),
    ).toHaveFocus();
  });

  it("invites to choose when outside an organization, and handles no organizations", () => {
    pathname.value = "/dashboard";
    const { rerender } = render(<OrgSwitcherMenu organizations={orgs} />);
    expect(
      screen.getByRole("button", { name: "Choose an organization" }),
    ).toHaveTextContent("2 workspaces");

    rerender(<OrgSwitcherMenu organizations={[]} />);
    expect(screen.getByRole("button")).toHaveTextContent("No organization yet");
  });
});
