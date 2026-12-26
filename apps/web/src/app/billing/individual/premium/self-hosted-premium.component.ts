import { AsyncPipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterModule } from "@angular/router";
import { filter, map, Observable, of, shareReplay, switchMap } from "rxjs";

import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { BillingAccountProfileStateService } from "@bitwarden/common/billing/abstractions";
import { PLANS_ROUTE } from "@bitwarden/common/billing/types/jam-vault-plans";
import { LinkModule } from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import { PlanCardsComponent } from "../../plans/plan-cards.component";

/** The upgrade page, for people without a personal plan. */
@Component({
  templateUrl: "./self-hosted-premium.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncPipe, I18nPipe, LinkModule, PlanCardsComponent, RouterModule],
})
export class SelfHostedPremiumComponent {
  private readonly accountService = inject(AccountService);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly billingAccountProfileStateService = inject(BillingAccountProfileStateService);
  private readonly router = inject(Router);

  protected readonly plansRoute = `/${PLANS_ROUTE}`;

  private readonly hasPremiumPersonally$: Observable<boolean> =
    this.accountService.activeAccount$.pipe(
      switchMap((account) =>
        account
          ? this.billingAccountProfileStateService.hasPremiumPersonally$(account.id)
          : of(false),
      ),
      shareReplay({ bufferSize: 1, refCount: true }),
    );

  protected readonly shouldShowUpgradeView$ = this.hasPremiumPersonally$.pipe(
    map((hasPremium) => !hasPremium),
  );

  constructor() {
    this.hasPremiumPersonally$
      .pipe(
        filter((hasPremium) => hasPremium),
        switchMap(() =>
          this.router.navigate(["../user-subscription"], { relativeTo: this.activatedRoute }),
        ),
        takeUntilDestroyed(),
      )
      .subscribe();
  }
}
