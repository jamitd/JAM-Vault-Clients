import { TestBed } from "@angular/core/testing";
import { ActivatedRoute, Router } from "@angular/router";
import { mock } from "jest-mock-extended";
import { firstValueFrom, of } from "rxjs";

import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { BillingAccountProfileStateService } from "@bitwarden/common/billing/abstractions";

import { SelfHostedPremiumComponent } from "./self-hosted-premium.component";

describe("SelfHostedPremiumComponent", () => {
  const navigate = jest.fn().mockResolvedValue(true);

  function create(hasPremium: boolean): SelfHostedPremiumComponent {
    navigate.mockClear();
    const billingAccountProfileStateService = mock<BillingAccountProfileStateService>();
    billingAccountProfileStateService.hasPremiumPersonally$.mockReturnValue(of(hasPremium));

    TestBed.configureTestingModule({
      imports: [SelfHostedPremiumComponent],
      providers: [
        { provide: AccountService, useValue: { activeAccount$: of({ id: "user-id" }) } },
        { provide: ActivatedRoute, useValue: {} },
        { provide: BillingAccountProfileStateService, useValue: billingAccountProfileStateService },
        { provide: Router, useValue: { navigate } },
      ],
    }).overrideComponent(SelfHostedPremiumComponent, { set: { template: "", imports: [] } });

    return TestBed.createComponent(SelfHostedPremiumComponent).componentInstance;
  }

  it("shows the plans to someone without a personal plan", async () => {
    const component = create(false);

    expect(await firstValueFrom(component["shouldShowUpgradeView$"])).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });

  it("sends someone with a personal plan to their subscription", () => {
    create(true);

    expect(navigate).toHaveBeenCalledWith(["../user-subscription"], expect.anything());
  });
});
