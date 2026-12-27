import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { mock } from "jest-mock-extended";
import { of } from "rxjs";

import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";

import { AccountPlanState, AccountPlanType } from "../../clients/account-plans.client";
import { AccountPlansService, CustomerPlan } from "../../services/account-plans.service";

import { SelfHostedAccountSubscriptionComponent } from "./self-hosted-account-subscription.component";

describe("SelfHostedAccountSubscriptionComponent", () => {
  const lastDay = new Date("2027-06-30T23:59:59.999Z");
  const individual: CustomerPlan = {
    type: AccountPlanType.Individual,
    state: AccountPlanState.Active,
    isOwner: true,
    lastDay,
  };
  let navigate: jest.SpyInstance;

  async function textFor(...plans: CustomerPlan[]): Promise<string> {
    const accountPlansService = mock<AccountPlansService>();
    accountPlansService.getPlans.mockResolvedValue(plans);
    const i18nService = mock<I18nService>();
    i18nService.t.mockImplementation((key, p1) => (p1 ? `${key}(${p1})` : key));

    await TestBed.configureTestingModule({
      imports: [SelfHostedAccountSubscriptionComponent],
      providers: [
        provideRouter([]),
        { provide: AccountService, useValue: { activeAccount$: of({ id: "user-id" }) } },
        { provide: AccountPlansService, useValue: accountPlansService },
        { provide: I18nService, useValue: i18nService },
      ],
    }).compileComponents();
    navigate = jest.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true);

    const fixture = TestBed.createComponent(SelfHostedAccountSubscriptionComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement.textContent;
  }

  it("shows the plan and its last day, without any licence or cloud buttons", async () => {
    const text = await textFor(individual);

    expect(text).toContain("planNameIndividual");
    expect(text).toContain("June 30, 2027");
    expect(text).toContain("active");
    expect(text).not.toContain("updateLicense");
    expect(text).not.toContain("launchCloudSubscription");
    expect(navigate).not.toHaveBeenCalled();
  });

  it("says when a family plan has no end date", async () => {
    const text = await textFor({
      ...individual,
      type: AccountPlanType.Family,
      organizationName: "The Smiths",
      lastDay: null,
    });

    expect(text).toContain("planNameFamily");
    expect(text).toContain("The Smiths");
    expect(text).toContain("noEndDate");
  });

  it("doesn't show an end to someone who doesn't own the plan", async () => {
    const text = await textFor({
      ...individual,
      type: AccountPlanType.Family,
      isOwner: false,
      lastDay: undefined,
    });

    expect(text).not.toContain("lastDayOfPlan");
    expect(text).toContain("planManagedByOwner");
  });

  it("says how long an ended plan keeps working", async () => {
    const text = await textFor({
      ...individual,
      state: AccountPlanState.Grace,
      graceLastDay: new Date("2027-07-14T23:59:59.999Z"),
    });

    expect(text).toContain("planEndedGrace(July 14, 2027)");
  });

  it("explains a view-only plan", async () => {
    expect(await textFor({ ...individual, state: AccountPlanState.ViewOnly })).toContain(
      "planViewOnlyDesc",
    );
  });

  it("sends someone without a plan to the upgrade page", async () => {
    await textFor();

    expect(navigate).toHaveBeenCalledWith(["../premium"], expect.anything());
  });
});
