import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { FormControl, FormGroup, ReactiveFormsModule, ValidationErrors } from "@angular/forms";
import { ActivatedRoute } from "@angular/router";
import { concatMap, firstValueFrom, map, startWith } from "rxjs";

import {
  getOrganizationById,
  OrganizationService,
} from "@bitwarden/common/admin-console/abstractions/organization/organization.service.abstraction";
import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { getUserId } from "@bitwarden/common/auth/services/account.service";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";
import { OrganizationId } from "@bitwarden/common/types/guid";
import {
  AsyncActionsModule,
  BreadcrumbsModule,
  ButtonModule,
  CalloutModule,
  ContainerComponent,
  FormFieldModule,
  IconModule,
  LinkModule,
  SectionComponent,
  SwitchComponent,
  ToastService,
  TypographyModule,
} from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import { HeaderModule } from "../../../../layouts/header/header.module";

import { MicrosoftSsoApiService } from "./microsoft-sso-api.service";
import { MicrosoftSsoResponse } from "./microsoft-sso.response";
import { VerifiedDomainsComponent } from "./verified-domains.component";

const GUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Where an organization sets up Sign in with Microsoft for its members. */
@Component({
  selector: "app-microsoft-sso",
  templateUrl: "microsoft-sso.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncActionsModule,
    BreadcrumbsModule,
    ButtonModule,
    CalloutModule,
    ContainerComponent,
    FormFieldModule,
    HeaderModule,
    I18nPipe,
    IconModule,
    LinkModule,
    ReactiveFormsModule,
    SectionComponent,
    SwitchComponent,
    TypographyModule,
    VerifiedDomainsComponent,
  ],
})
export class MicrosoftSsoComponent {
  private readonly accountService = inject(AccountService);
  private readonly api = inject(MicrosoftSsoApiService);
  private readonly i18nService = inject(I18nService);
  private readonly organizationService = inject(OrganizationService);
  private readonly route = inject(ActivatedRoute);
  private readonly toastService = inject(ToastService);
  private readonly validationService = inject(ValidationService);

  protected readonly organizationId = signal<OrganizationId | undefined>(undefined);
  protected readonly settings = signal<MicrosoftSsoResponse | undefined>(undefined);
  protected readonly isOwner = signal(false);

  protected readonly formGroup = new FormGroup({
    tenantId: new FormControl("", {
      nonNullable: true,
      validators: [(control) => this.validateTenantId(control.value)],
    }),
    enabled: new FormControl(false, { nonNullable: true }),
  });

  private readonly tenantId = toSignal(
    this.formGroup.controls.tenantId.valueChanges.pipe(
      startWith(this.formGroup.controls.tenantId.value),
      map((value) => value.trim()),
    ),
    { requireSync: true },
  );

  protected readonly settingsRoute = computed(() => [
    "/organizations",
    this.organizationId() ?? "",
    "settings",
  ]);

  /** Microsoft's page where an administrator approves JAM Vault for the tenant in the form. */
  protected readonly approveUrl = computed(() => {
    const settings = this.settings();
    if (!settings?.clientId || !settings.approvedUrl || !GUID_PATTERN.test(this.tenantId())) {
      return null;
    }

    const url = new URL(`https://login.microsoftonline.com/${this.tenantId()}/adminconsent`);
    url.searchParams.set("client_id", settings.clientId);
    url.searchParams.set("redirect_uri", settings.approvedUrl);
    return url.toString();
  });

  constructor() {
    this.route.params
      .pipe(
        concatMap((params) => this.load(params.organizationId as OrganizationId)),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  protected readonly submit = async () => {
    this.formGroup.markAllAsTouched();
    const organizationId = this.organizationId();
    if (this.formGroup.invalid || organizationId == null) {
      return;
    }

    const { enabled, tenantId } = this.formGroup.getRawValue();
    this.show(
      await this.api.update(organizationId, { enabled, tenantId: tenantId.trim() || null }),
    );
    this.toastService.showToast({
      variant: "success",
      message: this.i18nService.t("microsoftSsoSaved"),
    });
  };

  private validateTenantId(value: string): ValidationErrors | null {
    const tenantId = value.trim();
    return tenantId === "" || GUID_PATTERN.test(tenantId)
      ? null
      : { tenantId: { message: this.i18nService.t("microsoftTenantIdInvalid") } };
  }

  private async load(organizationId: OrganizationId) {
    this.settings.set(undefined);
    this.organizationId.set(organizationId);

    try {
      const userId = await firstValueFrom(getUserId(this.accountService.activeAccount$));
      const organization = await firstValueFrom(
        this.organizationService.organizations$(userId).pipe(getOrganizationById(organizationId)),
      );
      this.isOwner.set(organization?.isOwner ?? false);
      this.show(await this.api.get(organizationId));
    } catch (error) {
      this.validationService.showError(error);
    }
  }

  private show(settings: MicrosoftSsoResponse) {
    this.settings.set(settings);
    this.formGroup.reset({ enabled: settings.enabled, tenantId: settings.tenantId ?? "" });
    if (this.isOwner() && settings.available) {
      this.formGroup.enable();
    } else {
      this.formGroup.disable();
    }
  }
}
