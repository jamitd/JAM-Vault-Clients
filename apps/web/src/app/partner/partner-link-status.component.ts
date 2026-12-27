import { ChangeDetectionStrategy, Component, input } from "@angular/core";

import { CalloutModule, IconModule } from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import { PartnerLinkProblem } from "./partner-link";

/** What to show while a link is loading, or when it cannot be used. */
@Component({
  selector: "app-partner-link-status",
  template: `
    @if (problem(); as problem) {
      <bit-callout type="warning" role="alert">
        {{ (problem === "expired" ? expiredKey() : "partnerLinkUnavailable") | i18n }}
      </bit-callout>
    } @else {
      <p class="tw-text-center tw-mb-0" role="status">
        <bit-icon name="bwi-spinner" class="bwi-spin" aria-hidden="true" />
        <span class="tw-sr-only">{{ "loading" | i18n }}</span>
      </p>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CalloutModule, I18nPipe, IconModule],
})
export class PartnerLinkStatusComponent {
  readonly problem = input.required<PartnerLinkProblem | null>();

  /** The message for a link that has expired or been used, which says how to get another. */
  readonly expiredKey = input.required<string>();
}
