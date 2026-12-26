import { DatePipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, effect, inject, resource } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterModule } from "@angular/router";
import { map } from "rxjs";

import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { PLANS_ROUTE, SALES_EMAIL } from "@bitwarden/common/billing/types/jam-vault-plans";
import {
  BadgeModule,
  BadgeVariant,
  BaseCardComponent,
  LinkModule,
  TypographyModule,
} from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import { AccountPlanState, AccountPlanType } from "../../clients/account-plans.client";
import { AccountPlansService } from "../../services/account-plans.service";

/** Shows customers their plan and its last day. People without a plan go to the upgrade page. */
@Component({
  templateUrl: "./self-hosted-account-subscription.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BadgeModule,
    BaseCardComponent,
    DatePipe,
    I18nPipe,
    LinkModule,
    RouterModule,
    TypographyModule,
  ],
})
export class SelfHostedAccountSubscriptionComponent {
  private readonly accountPlansService = inject(AccountPlansService);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly AccountPlanState = AccountPlanState;
  protected readonly plansRoute = `/${PLANS_ROUTE}`;
  protected readonly contactEmail = SALES_EMAIL;

  protected readonly planNames: Readonly<Record<AccountPlanType, string>> = {
    [AccountPlanType.Business]: "planNameBusiness",
    [AccountPlanType.Individual]: "planNameIndividual",
    [AccountPlanType.Family]: "planNameFamily",
  };

  protected readonly states: Readonly<
    Record<AccountPlanState, { label: string; variant: BadgeVariant }>
  > = {
    [AccountPlanState.Active]: { label: "active", variant: "success" },
    [AccountPlanState.Grace]: { label: "ended", variant: "warning" },
    [AccountPlanState.ViewOnly]: { label: "viewOnly", variant: "danger" },
  };

  private readonly userId = toSignal(
    inject(AccountService).activeAccount$.pipe(map((account) => account?.id)),
  );

  protected readonly plans = resource({
    params: () => this.userId(),
    loader: ({ params: userId }) => this.accountPlansService.getPlans(userId),
  });

  constructor() {
    effect(() => {
      if (this.plans.value()?.length === 0) {
        void this.router.navigate(["../premium"], {
          relativeTo: this.activatedRoute,
          replaceUrl: true,
        });
      }
    });
  }
}
