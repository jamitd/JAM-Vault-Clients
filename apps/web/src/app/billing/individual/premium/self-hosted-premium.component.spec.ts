import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ActivatedRoute, Router } from "@angular/router";
import { mock } from "jest-mock-extended";
import { of } from "rxjs";

import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";

import { AccountPlansService, CustomerPlan } from "../../services/account-plans.service";

import { SelfHostedPremiumComponent } from "./self-hosted-premium.component";

describe("SelfHostedPremiumComponent", () => {
  const navigate = jest.fn().mockResolvedValue(true);

  async function create(
    plans: CustomerPlan[],
  ): Promise<ComponentFixture<SelfHostedPremiumComponent>> {
    navigate.mockClear();
    const accountPlansService = mock<AccountPlansService>();
    accountPlansService.getPlans.mockResolvedValue(plans);

    TestBed.configureTestingModule({
      imports: [SelfHostedPremiumComponent],
      providers: [
        { provide: AccountService, useValue: { activeAccount$: of({ id: "user-id" }) } },
        { provide: ActivatedRoute, useValue: {} },
        { provide: AccountPlansService, useValue: accountPlansService },
        { provide: Router, useValue: { navigate } },
      ],
    }).overrideComponent(SelfHostedPremiumComponent, {
      set: { template: "{{ plans.value()?.length === 0 ? 'upgrade' : '' }}", imports: [] },
    });

    const fixture = TestBed.createComponent(SelfHostedPremiumComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  it("shows the plans to someone without a plan", async () => {
    const fixture = await create([]);

    expect(fixture.nativeElement.textContent).toBe("upgrade");
    expect(navigate).not.toHaveBeenCalled();
  });

  it("sends someone with a plan to the page about their plan", async () => {
    const fixture = await create([mock<CustomerPlan>()]);

    expect(fixture.nativeElement.textContent).toBe("");
    expect(navigate).toHaveBeenCalledWith(["../user-subscription"], expect.anything());
  });
});
