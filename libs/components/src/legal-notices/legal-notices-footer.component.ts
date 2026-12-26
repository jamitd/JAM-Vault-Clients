import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { from } from "rxjs";

import { PlatformUtilsService } from "@bitwarden/common/platform/abstractions/platform-utils.service";
import { I18nPipe } from "@bitwarden/ui-common";

import { LinkModule } from "../link";
import { TypographyModule } from "../typography";

import { LEGAL_NOTICES_ROUTE } from "./legal-notices-route";

/**
 * The company name, a link to the legal notices page, and the app version. Shown at the bottom of
 * the pages a user sees before logging in.
 */
@Component({
  selector: "bit-legal-notices-footer",
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./legal-notices-footer.component.html",
  imports: [I18nPipe, LinkModule, RouterLink, TypographyModule],
})
export class LegalNoticesFooterComponent {
  private readonly platformUtilsService = inject(PlatformUtilsService);

  protected readonly legalNoticesLink = `/${LEGAL_NOTICES_ROUTE}`;
  protected readonly version = toSignal(from(this.platformUtilsService.getApplicationVersion()));
}
