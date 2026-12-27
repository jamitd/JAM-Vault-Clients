import { ChangeDetectionStrategy, Component, effect, inject, resource } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterModule } from "@angular/router";
import { map } from "rxjs";

import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { PLANS_ROUTE } from "@bitwarden/common/billing/types/jam-vault-plans";
import { LinkModule } from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import { PlanCardsComponent } from "../../plans/plan-cards.component";
import { AccountPlansService } from "../../services/account-plans.service";

/** The upgrade page, for people who aren't covered by any plan. */
@Component({
  templateUrl: "./self-hosted-premium.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [I18nPipe, LinkModule, PlanCardsComponent, RouterModule],
})
export class SelfHostedPremiumComponent {
  private readonly accountPlansService = inject(AccountPlansService);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly plansRoute = `/${PLANS_ROUTE}`;

  private readonly userId = toSignal(
    inject(AccountService).activeAccount$.pipe(map((account) => account?.id)),
  );

  protected readonly plans = resource({
    params: () => this.userId(),
    loader: ({ params: userId }) => this.accountPlansService.getPlans(userId),
  });

  constructor() {
    effect(() => {
      if (this.plans.value()?.length) {
        void this.router.navigate(["../user-subscription"], {
          relativeTo: this.activatedRoute,
          replaceUrl: true,
        });
      }
    });
  }
}
