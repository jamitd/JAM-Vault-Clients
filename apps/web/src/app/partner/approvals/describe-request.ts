import { OrganizationUserType } from "@bitwarden/common/admin-console/enums";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";

import { PartnerRequestResponse } from "./partner-approvals.client";

const ROLE_KEYS: Record<OrganizationUserType, string> = {
  [OrganizationUserType.Owner]: "owner",
  [OrganizationUserType.Admin]: "admin",
  [OrganizationUserType.User]: "user",
  [OrganizationUserType.Custom]: "custom",
};

/**
 * Says in words what the portal has asked for. Everything that approving would do has to be here, because it is all
 * that the owner sees before they agree.
 */
export function describeRequest(
  request: PartnerRequestResponse,
  i18n: Pick<I18nService, "t">,
  formatDate: (date: Date) => string,
): { title: string; details: string[] } {
  const name = request.name ?? "";
  const role = (type: OrganizationUserType | null) => (type == null ? "" : i18n.t(ROLE_KEYS[type]));
  const details: string[] = [];

  if (request.email) {
    details.push(
      request.newEmail
        ? i18n.t("portalRequestEmails", request.email, request.newEmail)
        : request.email,
    );
  }

  switch (request.change) {
    case "join":
      return { title: i18n.t("portalRequestJoin", name, role(request.newRole)), details };
    case "role":
      return {
        title: i18n.t("portalRequestRole", name, role(request.currentRole), role(request.newRole)),
        details,
      };
    case "email":
      return { title: i18n.t("portalRequestEmail", name), details };
    case "left":
      details.push(
        request.leavesAt
          ? i18n.t("portalRequestLeftDesc", formatDate(request.leavesAt))
          : i18n.t("portalRequestVaultOffDesc"),
      );
      return {
        title: i18n.t(request.isStudent ? "portalRequestStudentLeft" : "portalRequestLeft", name),
        details,
      };
    case "work_vault_off":
      details.push(i18n.t("portalRequestVaultOffDesc"));
      return { title: i18n.t("portalRequestVaultOff", name), details };
    case "domain":
    case "closed": {
      const domains = request.newDomains.join(", ");
      const addsDomains = i18n.t("portalRequestDomain", domains);
      if (domains) {
        details.push(
          i18n.t("portalRequestDomainDesc"),
          i18n.t("portalRequestCurrentDomains", request.currentDomains.join(", ")),
        );
      }
      if (request.change === "domain") {
        return { title: addsDomains, details };
      }
      return {
        title: i18n.t("portalRequestClose"),
        details: [i18n.t("portalRequestCloseDesc"), ...(domains ? [addsDomains, ...details] : [])],
      };
    }
  }
}
