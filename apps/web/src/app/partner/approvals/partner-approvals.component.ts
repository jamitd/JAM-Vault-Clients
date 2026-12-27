import { DatePipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { concatMap, lastValueFrom } from "rxjs";

import { ErrorResponse } from "@bitwarden/common/models/response/error.response";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";
import { OrganizationId } from "@bitwarden/common/types/guid";
import {
  AsyncActionsModule,
  ButtonModule,
  CalloutModule,
  CheckboxModule,
  ContainerComponent,
  DialogService,
  IconModule,
  LinkModule,
  TableModule,
  ToastService,
  TypographyModule,
} from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import { HeaderModule } from "../../layouts/header/header.module";

import { ApproveRequestsDialogComponent } from "./approve-requests-dialog.component";
import { describeRequest } from "./describe-request";
import {
  PartnerAnswerResponse,
  PartnerApprovalsClient,
  PartnerApprovalsResponse,
} from "./partner-approvals.client";

/** Where the owners of a business approve or refuse what the customer portal has asked for. */
@Component({
  selector: "app-partner-approvals",
  templateUrl: "./partner-approvals.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DatePipe],
  imports: [
    AsyncActionsModule,
    ButtonModule,
    CalloutModule,
    CheckboxModule,
    ContainerComponent,
    DatePipe,
    HeaderModule,
    I18nPipe,
    IconModule,
    LinkModule,
    RouterLink,
    TableModule,
    TypographyModule,
  ],
})
export class PartnerApprovalsComponent {
  private readonly client = inject(PartnerApprovalsClient);
  private readonly datePipe = inject(DatePipe);
  private readonly dialogService = inject(DialogService);
  private readonly i18nService = inject(I18nService);
  private readonly toastService = inject(ToastService);
  private readonly validationService = inject(ValidationService);

  private readonly organizationId = signal<OrganizationId | undefined>(undefined);
  private readonly response = signal<PartnerApprovalsResponse | undefined>(undefined);
  private readonly selectedIds = signal<ReadonlySet<string>>(new Set());

  /** The portal does not manage this business, so there will never be anything here. */
  protected readonly notManaged = signal(false);

  /** What went wrong with single requests of the last answer. */
  protected readonly failures = signal<{ title: string; message: string }[]>([]);

  protected readonly rows = computed(() =>
    this.response()?.requests.map((request) => ({
      request,
      ...describeRequest(
        request,
        this.i18nService,
        (date) => this.datePipe.transform(date, "mediumDate") ?? "",
      ),
      selected: this.selectedIds().has(request.id),
    })),
  );
  protected readonly selected = computed(() => this.rows()?.filter((row) => row.selected) ?? []);
  protected readonly answerable = computed(
    () => this.rows()?.filter((row) => !row.request.isAboutYou) ?? [],
  );
  protected readonly allSelected = computed(
    () => this.answerable().length > 0 && this.selected().length === this.answerable().length,
  );
  protected readonly needsTwoStep = computed(
    () => this.response()?.twoFactorProviders.length === 0,
  );

  constructor() {
    inject(ActivatedRoute)
      .params.pipe(
        concatMap((params) => {
          this.organizationId.set(params.organizationId as OrganizationId);
          this.response.set(undefined);
          return this.load();
        }),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  protected toggle(id: string) {
    this.selectedIds.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  }

  protected toggleAll() {
    this.selectedIds.set(
      new Set(this.allSelected() ? [] : this.answerable().map((row) => row.request.id)),
    );
  }

  protected readonly approve = async () => {
    const rows = this.selected();
    const dialog = ApproveRequestsDialogComponent.open(this.dialogService, {
      organizationId: this.organizationId()!,
      requests: rows.map((row) => row.request),
      titles: rows.map((row) => row.title),
      providers: this.response()!.twoFactorProviders,
    });
    const results = await lastValueFrom(dialog.closed);
    if (results) {
      await this.showResults(results, "portalRequestsApproved");
    }
  };

  protected readonly refuse = async () => {
    const rows = this.selected();
    const confirmed = await this.dialogService.openSimpleDialog({
      title: { key: "refusePortalRequests", placeholders: [rows.length] },
      content: { key: "refusePortalRequestsDesc" },
      acceptButtonText: { key: "refuseChange" },
      type: "warning",
    });
    if (confirmed) {
      const requests = rows.map((row) => row.request);
      await this.showResults(
        await this.client.refuse(this.organizationId()!, requests),
        "portalRequestsRefused",
      );
    }
  };

  private async showResults(results: PartnerAnswerResponse[], doneKey: string) {
    const titles = new Map(this.rows()?.map((row) => [row.request.id, row.title]));
    this.failures.set(
      results
        .filter((result) => !result.done)
        .map((result) => ({
          title: titles.get(result.id) ?? "",
          message: result.message ?? this.i18nService.t("unexpectedError"),
        })),
    );
    if (results.some((result) => result.done)) {
      this.toastService.showToast({ variant: "success", message: this.i18nService.t(doneKey) });
    }
    await this.load();
  }

  private async load() {
    this.selectedIds.set(new Set());
    try {
      this.response.set(await this.client.get(this.organizationId()!));
      this.notManaged.set(false);
    } catch (error) {
      if (error instanceof ErrorResponse && error.statusCode === 404) {
        this.notManaged.set(true);
      } else {
        this.validationService.showError(error);
      }
    }
  }
}
