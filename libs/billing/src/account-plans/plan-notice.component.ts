import { DatePipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { distinctUntilChanged, from, map, of, startWith, switchMap } from "rxjs";

import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { BannerComponent } from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import { PlanNoticeService } from "./plan-notice.service";

/** Tells people that their vault is view-only, or soon will be. Shows nothing while every plan works. */
@Component({
  selector: "billing-plan-notice",
  templateUrl: "./plan-notice.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BannerComponent, DatePipe, I18nPipe],
})
export class PlanNoticeComponent {
  private readonly accountService = inject(AccountService);
  private readonly planNoticeService = inject(PlanNoticeService);

  private readonly current = toSignal(
    this.accountService.activeAccount$.pipe(
      map((account) => account?.id ?? null),
      distinctUntilChanged(),
      switchMap((userId) =>
        userId === null
          ? of(null)
          : from(this.planNoticeService.getNotice(userId)).pipe(
              map((notice) => (notice === null ? null : { userId, notice })),
              startWith(null),
            ),
      ),
    ),
    { initialValue: null },
  );

  protected readonly notice = computed(() => {
    const current = this.current();
    return current && !this.planNoticeService.isDismissed(current.userId, current.notice)
      ? current.notice
      : null;
  });

  protected dismiss(): void {
    const current = this.current();
    if (current) {
      this.planNoticeService.dismiss(current.userId, current.notice);
    }
  }
}
