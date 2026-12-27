import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";

import {
  AsyncActionsModule,
  ButtonModule,
  CalloutModule,
  FormFieldModule,
  TypographyModule,
} from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import { loadPartnerLink } from "./partner-link";
import { PartnerLinkStatusComponent } from "./partner-link-status.component";
import { PartnerLinksClient } from "./partner-links.client";

/** Where someone claims the family vault that comes with their job, by giving their personal email address. */
@Component({
  templateUrl: "./family-vault-claim.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncActionsModule,
    ButtonModule,
    CalloutModule,
    FormFieldModule,
    I18nPipe,
    PartnerLinkStatusComponent,
    ReactiveFormsModule,
    TypographyModule,
  ],
})
export class FamilyVaultClaimComponent {
  private readonly client = inject(PartnerLinksClient);

  protected readonly link = loadPartnerLink(this.client.getFamilyVaultClaim);

  /** The address that an email has just gone to. */
  protected readonly sentTo = signal<string | null>(null);

  protected readonly formGroup = new FormGroup({
    personalEmail: new FormControl("", {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
  });

  protected readonly submit = async () => {
    this.formGroup.markAllAsTouched();
    if (this.formGroup.invalid) {
      return;
    }

    const personalEmail = this.formGroup.getRawValue().personalEmail.trim();
    await this.client.startFamilyVaultClaim(this.link.token, personalEmail);
    this.sentTo.set(personalEmail);
  };

  protected readonly changeAddress = () => this.sentTo.set(null);
}
