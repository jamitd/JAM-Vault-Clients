import { TestBed } from "@angular/core/testing";
import { mock } from "jest-mock-extended";
import { of } from "rxjs";

import { ApiService } from "@bitwarden/common/abstractions/api.service";
import { OrganizationService } from "@bitwarden/common/admin-console/abstractions/organization/organization.service.abstraction";
import { Organization } from "@bitwarden/common/admin-console/models/domain/organization";
import { BillingAccountProfileStateService } from "@bitwarden/common/billing/abstractions/account/billing-account-profile-state.service";
import { ProductTierType } from "@bitwarden/common/billing/enums";
import { ErrorResponse } from "@bitwarden/common/models/response/error.response";
import { LogService } from "@bitwarden/common/platform/abstractions/log.service";
import { UserId } from "@bitwarden/user-core";

import { AccountPlanState, AccountPlanType } from "../clients/account-plans.client";

import { AccountPlansService } from "./account-plans.service";

describe("AccountPlansService", () => {
  const userId = "user-id" as UserId;
  const family = {
    id: "family-id",
    name: "The Smiths",
    enabled: true,
    usersGetPremium: true,
    isOwner: true,
    productTierType: ProductTierType.Families,
  } as Organization;

  const apiService = mock<ApiService>();
  const logService = mock<LogService>();
  const organizationService = mock<OrganizationService>();
  const billingAccountProfileStateService = mock<BillingAccountProfileStateService>();

  let sut: AccountPlansService;

  beforeEach(() => {
    jest.resetAllMocks();
    organizationService.organizations$.mockReturnValue(of([]));
    billingAccountProfileStateService.hasPremiumPersonally$.mockReturnValue(of(false));

    TestBed.configureTestingModule({
      providers: [
        { provide: ApiService, useValue: apiService },
        { provide: BillingAccountProfileStateService, useValue: billingAccountProfileStateService },
        { provide: LogService, useValue: logService },
        { provide: OrganizationService, useValue: organizationService },
      ],
    });
    sut = TestBed.inject(AccountPlansService);
  });

  function serverReturns(...plans: object[]) {
    apiService.send.mockResolvedValue({ data: plans, continuationToken: null });
  }

  it("gives the day before the plan ends as its last day", async () => {
    serverReturns({
      organizationId: null,
      type: AccountPlanType.Individual,
      state: AccountPlanState.Active,
      isOwner: true,
      validUntil: "2027-07-01T00:00:00Z",
    });

    const [plan] = await sut.getPlans(userId);

    expect(apiService.send).toHaveBeenCalledWith("GET", "/account/plans", null, true, true);
    expect(plan.type).toBe(AccountPlanType.Individual);
    expect(plan.lastDay?.toISOString()).toBe("2027-06-30T23:59:59.999Z");
    expect(plan.graceLastDay).toBeUndefined();
  });

  it("gives the last day that an ended plan keeps working", async () => {
    serverReturns({
      type: AccountPlanType.Individual,
      state: AccountPlanState.Grace,
      isOwner: true,
      validUntil: "2027-07-01T00:00:00Z",
    });

    const [plan] = await sut.getPlans(userId);

    expect(plan.graceLastDay?.toISOString()).toBe("2027-07-14T23:59:59.999Z");
  });

  it("puts owned plans first, names organizations and hides other people's dates", async () => {
    organizationService.organizations$.mockReturnValue(
      of([family, { id: "business-id", name: "Acme" } as Organization]),
    );
    serverReturns(
      { organizationId: "business-id", type: AccountPlanType.Business, state: 0, isOwner: false },
      {
        organizationId: "family-id",
        type: AccountPlanType.Family,
        state: 0,
        isOwner: true,
        validUntil: null,
      },
    );

    const plans = await sut.getPlans(userId);

    expect(plans.map((p) => [p.organizationName, p.lastDay])).toEqual([
      ["The Smiths", null],
      ["Acme", undefined],
    ]);
  });

  describe("when the server has no plan record", () => {
    it("returns nothing for someone without a plan", async () => {
      serverReturns();

      expect(await sut.getPlans(userId)).toEqual([]);
    });

    it("shows a personal plan without a date", async () => {
      serverReturns();
      billingAccountProfileStateService.hasPremiumPersonally$.mockReturnValue(of(true));

      expect(await sut.getPlans(userId)).toEqual([
        { type: AccountPlanType.Individual, state: AccountPlanState.Active, isOwner: true },
      ]);
    });

    it("shows a family that covers the user when the server is too old to list plans", async () => {
      apiService.send.mockRejectedValue(new ErrorResponse(null, 404));
      organizationService.organizations$.mockReturnValue(
        of([family, { id: "free-id", enabled: true, usersGetPremium: false } as Organization]),
      );

      expect(await sut.getPlans(userId)).toEqual([
        {
          type: AccountPlanType.Family,
          state: AccountPlanState.Active,
          isOwner: true,
          organizationName: "The Smiths",
        },
      ]);
      expect(logService.error).not.toHaveBeenCalled();
    });

    it("logs any other server error", async () => {
      apiService.send.mockRejectedValue(new ErrorResponse(null, 500));

      expect(await sut.getPlans(userId)).toEqual([]);
      expect(logService.error).toHaveBeenCalled();
    });
  });
});
