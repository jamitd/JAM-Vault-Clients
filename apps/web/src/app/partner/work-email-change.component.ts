import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";

import {
  AsyncActionsModule,
  ButtonModule,
  CalloutModule,
  TypographyModule,
} from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import { loadPartnerLink } from "./partner-link";
import { PartnerLinkStatusComponent } from "./partner-link-status.component";
import { PartnerLinksClient } from "./partner-links.client";

/** Where someone agrees to a new work email address, or refuses it, from a link sent to their current one. */
@Component({
  templateUrl: "./work-email-change.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncActionsModule,
    ButtonModule,
    CalloutModule,
    I18nPipe,
    PartnerLinkStatusComponent,
    RouterLink,
    TypographyModule,
  ],
})
export class WorkEmailChangeComponent {
  private readonly client = inject(PartnerLinksClient);

  protected readonly link = loadPartnerLink(this.client.getWorkEmailChange);
  protected readonly answer = signal<"agree" | "refuse" | null>(null);

  protected readonly agree = () => this.send("agree");
  protected readonly refuse = () => this.send("refuse");

  private async send(answer: "agree" | "refuse") {
    await this.client.answerWorkEmailChange(this.link.token, answer);
    this.answer.set(answer);
  }
}
