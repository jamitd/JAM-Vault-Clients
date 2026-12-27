import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";

import { AsyncActionsModule, ButtonModule, TypographyModule } from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import { loadPartnerLink } from "./partner-link";
import { PartnerLinkStatusComponent } from "./partner-link-status.component";
import { PartnerLinksClient } from "./partner-links.client";

/** Where someone who already owns a family vault puts the offer that comes with their job on it. */
@Component({
  templateUrl: "./family-vault-offer.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncActionsModule,
    ButtonModule,
    I18nPipe,
    PartnerLinkStatusComponent,
    RouterLink,
    TypographyModule,
  ],
})
export class FamilyVaultOfferComponent {
  private readonly client = inject(PartnerLinksClient);

  protected readonly link = loadPartnerLink(this.client.getFamilyVaultClaim);
  protected readonly done = signal(false);

  protected readonly useOffer = async () => {
    await this.client.useFamilyVaultOffer(this.link.token);
    this.done.set(true);
  };
}
