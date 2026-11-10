"use server";

/**
 * Organization Server Actions.
 *
 * Like every Server Action, each one is a public HTTP endpoint: it checks
 * authentication itself, and the backend re-checks membership and role.
 * The organization id is bound on the server page (`action.bind(null, id)`),
 * but we still never trust it — the backend answers 404/403 if it's not ours.
 */

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { errorState, orgPath, text } from "@/lib/action-helpers";
import { api } from "@/lib/api";
import { requireAccessToken } from "@/lib/dal";
import type { FormState, Organization } from "@/lib/types";
import { validateOrganizationName } from "@/lib/validation";

export async function createOrganization(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const token = await requireAccessToken();
  const name = text(formData, "name").trim();
  const values = { name };

  const nameError = validateOrganizationName(name);
  if (nameError)
    return { status: "error", fieldErrors: { name: nameError }, values };

  let organization: Organization;
  try {
    organization = await api<Organization>("/organizations", {
      method: "POST",
      token,
      body: { name },
    });
  } catch (error) {
    return errorState(error, values);
  }
  refresh(); // the sidebar switcher must list the new organization
  redirect(`${orgPath(organization.id)}?created=1`);
}

export async function renameOrganization(
  organizationId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const token = await requireAccessToken();
  const name = text(formData, "name").trim();
  const values = { name };

  const nameError = validateOrganizationName(name);
  if (nameError)
    return { status: "error", fieldErrors: { name: nameError }, values };

  try {
    await api(orgPath(organizationId), {
      method: "PATCH",
      token,
      body: { name },
    });
  } catch (error) {
    return errorState(error, values);
  }
  refresh(); // header, switcher and page title show the new name
  return { status: "success", message: "Organization renamed.", values };
}

export async function deleteOrganization(
  organizationId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const token = await requireAccessToken();
  const confirmation = text(formData, "confirm").trim();

  try {
    // Compare with the REAL name from the backend, not one sent by the form.
    const organization = await api<Organization>(orgPath(organizationId), {
      token,
    });
    if (confirmation !== organization.name)
      return {
        status: "error",
        fieldErrors: { confirm: "Type the organization name exactly." },
      };
    await api(orgPath(organizationId), { method: "DELETE", token });
  } catch (error) {
    return errorState(error);
  }
  refresh();
  redirect("/organizations?deleted=1");
}
