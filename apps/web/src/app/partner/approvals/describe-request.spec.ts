import { OrganizationUserType } from "@bitwarden/common/admin-console/enums";

import { describeRequest } from "./describe-request";
import { PartnerRequestResponse } from "./partner-approvals.client";

describe("describeRequest", () => {
  const i18n = { t: (key: string, ...args: unknown[]) => [key, ...args].join("|") };
  const describeIt = (request: object) => {
    const response = new PartnerRequestResponse({
      name: "Alex",
      email: "alex@acme.test",
      ...request,
    });
    const { title, details } = describeRequest(response, i18n, (d) => d.toISOString().slice(0, 10));
    return [title, ...details];
  };
  const { Admin, Owner, User } = OrganizationUserType;

  it.each([
    [{ change: "join", newRole: Admin }, ["portalRequestJoin|Alex|admin", "alex@acme.test"]],
    [
      { change: "role", currentRole: User, newRole: Owner },
      ["portalRequestRole|Alex|user|owner", "alex@acme.test"],
    ],
    [
      { change: "role", currentRole: User, newRole: Owner, newEmail: "x@acme.test" },
      ["portalRequestRole|Alex|user|owner", "portalRequestEmails|alex@acme.test|x@acme.test"],
    ],
    [
      { change: "email", newEmail: "x@acme.test" },
      ["portalRequestEmail|Alex", "portalRequestEmails|alex@acme.test|x@acme.test"],
    ],
    [
      { change: "left", leavesAt: "2027-03-01T00:00:00Z" },
      ["portalRequestLeft|Alex", "alex@acme.test", "portalRequestLeftDesc|2027-03-01"],
    ],
    [
      { change: "left", isStudent: true },
      ["portalRequestStudentLeft|Alex", "alex@acme.test", "portalRequestVaultOffDesc"],
    ],
    [
      { change: "work_vault_off" },
      ["portalRequestVaultOff|Alex", "alex@acme.test", "portalRequestVaultOffDesc"],
    ],
  ])("says everything that %j would do to a person", (request, expected) => {
    expect(describeIt(request)).toEqual(expected);
  });

  it("names new domains, on their own or along with closing", () => {
    const domains = {
      name: "",
      email: "",
      newDomains: ["b.test", "c.test"],
      currentDomains: ["a.test"],
    };
    const details = ["portalRequestDomainDesc", "portalRequestCurrentDomains|a.test"];

    expect(describeIt({ ...domains, change: "domain" })).toEqual([
      "portalRequestDomain|b.test, c.test",
      ...details,
    ]);
    expect(describeIt({ ...domains, change: "closed" })).toEqual([
      "portalRequestClose",
      "portalRequestCloseDesc",
      "portalRequestDomain|b.test, c.test",
      ...details,
    ]);
  });
});
