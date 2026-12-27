import { TestBed } from "@angular/core/testing";
import { mock, MockProxy } from "jest-mock-extended";
import { of } from "rxjs";

import { OrganizationService } from "@bitwarden/common/admin-console/abstractions/organization/organization.service.abstraction";
import { Organization } from "@bitwarden/common/admin-console/models/domain/organization";
import { UserId } from "@bitwarden/user-core";

import {
  AccountPlanResponse,
  AccountPlansClient,
  AccountPlanState,
  AccountPlanType,
} from "./account-plans.client";
import { PlanNoticeService } from "./plan-notice.service";

describe("PlanNoticeService", () => {
  const userId = "user-id" as UserId;
  let client: MockProxy<AccountPlansClient>;
  let organizationService: MockProxy<OrganizationService>;
  let service: PlanNoticeService;

  const plan = (values: Partial<AccountPlanResponse>) =>
    new AccountPlanResponse({
      OrganizationId: values.organizationId ?? null,
      Type: values.type ?? AccountPlanType.Individual,
      State: values.state ?? AccountPlanState.Active,
      IsOwner: values.isOwner ?? true,
      ValidUntil: values.validUntil ?? null,
    });

  const setup = (plans: AccountPlanResponse[], organizations: Partial<Organization>[] = []) => {
    client.getPlans.mockResolvedValue(plans);
    organizationService.organizations$.mockReturnValue(
      of(organizations.map((o) => ({ enabled: true, ...o }) as Organization)),
    );
  };

  beforeEach(() => {
    client = mock<AccountPlansClient>();
    client.getPlans = jest.fn();
    organizationService = mock<OrganizationService>();
    TestBed.configureTestingModule({
      providers: [
        { provide: AccountPlansClient, useValue: client },
        { provide: OrganizationService, useValue: organizationService },
      ],
    });
    service = TestBed.inject(PlanNoticeService);
  });

  it("has nothing to say when there are no plans", async () => {
    setup([]);
    expect(await service.getNotice(userId)).toBeNull();
  });

  it("has nothing to say when every plan works", async () => {
    setup([plan({})]);
    expect(await service.getNotice(userId)).toBeNull();
  });

  it("has nothing to say when the plans can't be fetched", async () => {
    client.getPlans.mockRejectedValue(new Error("offline"));
    expect(await service.getNotice(userId)).toBeNull();
  });

  it("says that the vault is view-only when every plan is", async () => {
    setup(
      [
        plan({ state: AccountPlanState.ViewOnly }),
        plan({ state: AccountPlanState.ViewOnly, organizationId: "family" }),
      ],
      [{ id: "family" as Organization["id"], name: "Family" }],
    );
    expect(await service.getNotice(userId)).toEqual({ kind: "viewOnly" });
  });

  it("names only the organizations that are view-only when another plan works", async () => {
    setup(
      [
        plan({ state: AccountPlanState.Active }),
        plan({ state: AccountPlanState.ViewOnly, organizationId: "work" }),
      ],
      [{ id: "work" as Organization["id"], name: "Work" }],
    );
    expect(await service.getNotice(userId)).toEqual({
      kind: "organizationsViewOnly",
      organizationNames: ["Work"],
    });
  });

  it("does not call the vault view-only when an organization without a plan covers it", async () => {
    setup(
      [plan({ state: AccountPlanState.ViewOnly })],
      [{ id: "licensed" as Organization["id"], name: "Licensed" }],
    );
    expect(await service.getNotice(userId)).toBeNull();
  });

  it("ignores organizations that are turned off", async () => {
    setup(
      [plan({ state: AccountPlanState.ViewOnly })],
      [{ id: "off" as Organization["id"], name: "Off", enabled: false }],
    );
    expect(await service.getNotice(userId)).toEqual({ kind: "viewOnly" });
  });

  it("gives the owner the last day to renew", async () => {
    setup([plan({ state: AccountPlanState.Grace, validUntil: "2027-03-01T00:00:00Z" })]);
    expect(await service.getNotice(userId)).toEqual({
      kind: "grace",
      endedOn: new Date("2027-02-28T23:59:59.999Z"),
      lastDay: new Date("2027-03-14T23:59:59.999Z"),
    });
  });

  it("does not ask for a renewal while another plan works", async () => {
    setup(
      [
        plan({ state: AccountPlanState.Grace, validUntil: "2027-03-01T00:00:00Z" }),
        plan({ state: AccountPlanState.Active, organizationId: "family" }),
      ],
      [{ id: "family" as Organization["id"], name: "Family" }],
    );
    expect(await service.getNotice(userId)).toBeNull();
  });

  it("does not ask a member to renew the owner's plan", async () => {
    setup(
      [plan({ state: AccountPlanState.Grace, organizationId: "family", isOwner: false })],
      [{ id: "family" as Organization["id"], name: "Family" }],
    );
    expect(await service.getNotice(userId)).toBeNull();
  });

  it("remembers a closed notice for that user and kind only", () => {
    service.dismiss(userId, { kind: "viewOnly" });
    expect(service.isDismissed(userId, { kind: "viewOnly" })).toBe(true);
    expect(service.isDismissed("other" as UserId, { kind: "viewOnly" })).toBe(false);
    expect(
      service.isDismissed(userId, { kind: "organizationsViewOnly", organizationNames: [] }),
    ).toBe(false);
  });
});
