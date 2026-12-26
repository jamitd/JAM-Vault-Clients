import { Location } from "@angular/common";
import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { Router } from "@angular/router";

import { ClientType } from "@bitwarden/common/enums";
import { PlatformUtilsService } from "@bitwarden/common/platform/abstractions/platform-utils.service";
import { I18nPipe } from "@bitwarden/ui-common";

import { ButtonModule } from "../button";
import { LinkModule } from "../link";
import { TypographyModule } from "../typography";

import { GPL_3_0_TEXT } from "./gpl-3.0";

/**
 * The "Appropriate Legal Notices" that section 5(d) of the GPL v3.0 asks for: the copyright
 * notices, the lack of warranty, the right to pass the app on under the license, and the text
 * of the license. It also says where to get the source code.
 *
 * Bitwarden's copyright notice must stay on this page.
 */
@Component({
  selector: "bit-legal-notices",
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./legal-notices.component.html",
  imports: [ButtonModule, I18nPipe, LinkModule, TypographyModule],
})
export class LegalNoticesComponent {
  private readonly location = inject(Location);
  private readonly platformUtilsService = inject(PlatformUtilsService);
  private readonly router = inject(Router);

  protected readonly year = new Date().getFullYear();
  protected readonly licenseText = GPL_3_0_TEXT;
  protected readonly licenseShown = signal(false);
  protected readonly appSourceUrl = "https://github.com/jamitd/JAM-Vault-Clients";
  protected readonly serverSourceUrl = "https://github.com/jamitd/JAM-Vault-Server";

  /** The browser extension has its own back button in the popup header. */
  protected readonly showBackButton =
    this.platformUtilsService.getClientType() !== ClientType.Browser;

  protected toggleLicense() {
    this.licenseShown.update((shown) => !shown);
  }

  protected async goBack() {
    // The first page opened in a tab has nothing in the app to go back to.
    if (this.router.lastSuccessfulNavigation()?.previousNavigation == null) {
      await this.router.navigate(["/"]);
      return;
    }
    this.location.back();
  }
}
