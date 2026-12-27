import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
  untracked,
} from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";

import { OrgDomainApiServiceAbstraction } from "@bitwarden/common/admin-console/abstractions/organization-domain/org-domain-api.service.abstraction";
import { OrganizationDomainResponse } from "@bitwarden/common/admin-console/abstractions/organization-domain/responses/organization-domain.response";
import { OrganizationDomainRequest } from "@bitwarden/common/admin-console/services/organization-domain/requests/organization-domain.request";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";
import { OrganizationId } from "@bitwarden/common/types/guid";
import {
  AsyncActionsModule,
  BadgeModule,
  ButtonModule,
  CopyClickDirective,
  DialogService,
  FormFieldModule,
  IconButtonModule,
  ToastService,
  TypographyModule,
} from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import { PartnerSharedFoldersClient } from "../../../../partner/shared-folders/partner-shared-folders.client";

/** Lists an organization's email domains, and lets someone add, verify and remove them. */
@Component({
  selector: "app-verified-domains",
  templateUrl: "verified-domains.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncActionsModule,
    BadgeModule,
    ButtonModule,
    CopyClickDirective,
    FormFieldModule,
    I18nPipe,
    IconButtonModule,
    ReactiveFormsModule,
    TypographyModule,
  ],
})
export class VerifiedDomainsComponent {
  readonly organizationId = input.required<OrganizationId>();

  private readonly orgDomainApiService = inject(OrgDomainApiServiceAbstraction);
  private readonly dialogService = inject(DialogService);
  private readonly i18nService = inject(I18nService);
  private readonly partnerSharedFoldersClient = inject(PartnerSharedFoldersClient);
  private readonly toastService = inject(ToastService);
  private readonly validationService = inject(ValidationService);

  protected readonly domains = signal<OrganizationDomainResponse[]>([]);

  /** The portal puts back what is changed here by hand, so its businesses can only look. */
  protected readonly managedByPortal = signal<boolean | undefined>(undefined);

  protected readonly formGroup = new FormGroup({
    domainName: new FormControl("", { nonNullable: true, validators: [Validators.required] }),
  });

  constructor() {
    effect(() => {
      const organizationId = this.organizationId();
      void untracked(() => this.load(organizationId));
    });
  }

  protected readonly add = async () => {
    this.formGroup.markAllAsTouched();
    if (this.formGroup.invalid) {
      return;
    }

    const domainName = this.formGroup.getRawValue().domainName.trim().toLowerCase();
    await this.orgDomainApiService.post(
      this.organizationId(),
      new OrganizationDomainRequest(domainName),
    );
    this.formGroup.reset();
    await this.load(this.organizationId());
  };

  protected readonly verify = (domain: OrganizationDomainResponse) => async () => {
    const result = await this.orgDomainApiService.verify(this.organizationId(), domain.id);
    const verified = result.verifiedDate != null;
    this.toastService.showToast({
      variant: verified ? "success" : "error",
      message: this.i18nService.t(
        verified ? "domainVerifiedToast" : "domainNotVerifiedYet",
        domain.domainName,
      ),
    });
    await this.load(this.organizationId());
  };

  protected readonly remove = (domain: OrganizationDomainResponse) => async () => {
    const confirmed = await this.dialogService.openSimpleDialog({
      title: { key: "removeDomain" },
      content: domain.verifiedDate
        ? { key: "microsoftSsoRemoveDomainWarning", placeholders: [domain.domainName] }
        : { key: "removeDomainWarning" },
      type: "warning",
    });
    if (!confirmed) {
      return;
    }

    await this.orgDomainApiService.delete(this.organizationId(), domain.id);
    this.toastService.showToast({
      variant: "success",
      message: this.i18nService.t("domainRemoved"),
    });
    await this.load(this.organizationId());
  };

  private async load(organizationId: OrganizationId) {
    try {
      this.managedByPortal.set(
        await this.partnerSharedFoldersClient.usesCustomerPortal(organizationId),
      );
      this.domains.set(await this.orgDomainApiService.getAllByOrgId(organizationId));
    } catch (error) {
      this.validationService.showError(error);
    }
  }
}
