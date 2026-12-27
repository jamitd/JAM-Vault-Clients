import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
  withHashLocation,
} from "@angular/router";
import { applicationConfig, Meta, moduleMetadata, StoryObj } from "@storybook/angular";
import { userEvent, within } from "storybook/test";

import { ErrorResponse } from "@bitwarden/common/models/response/error.response";

import { PartnerLinksClient } from "./partner-links.client";
import { WorkEmailChangeComponent } from "./work-email-change.component";

const change = {
  businessName: "Example Ltd",
  currentEmail: "sam.jones@example.com",
  newEmail: "sam.smith@example.com",
};

const withClient = (client: Partial<PartnerLinksClient>) =>
  moduleMetadata({ providers: [{ provide: PartnerLinksClient, useValue: client }] });

export default {
  title: "Web/Partner/Work Email Change",
  component: WorkEmailChangeComponent,
  decorators: [
    applicationConfig({ providers: [provideRouter([], withHashLocation())] }),
    moduleMetadata({
      imports: [WorkEmailChangeComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ token: "token" }) } },
        },
      ],
    }),
  ],
} as Meta<WorkEmailChangeComponent>;

type Story = StoryObj<WorkEmailChangeComponent>;

const client = withClient({
  getWorkEmailChange: () => Promise.resolve(change as never),
  answerWorkEmailChange: () => Promise.resolve(change as never),
});

const press =
  (name: string): Story["play"] =>
  async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name }));
    await canvas.findByRole("status");
  };

export const Default: Story = { decorators: [client] };

export const Agreed: Story = { decorators: [client], play: press("Agree") };

export const Refused: Story = { decorators: [client], play: press("Refuse") };

/** The link is too old, or was already used. */
export const Expired: Story = {
  decorators: [
    withClient({
      getWorkEmailChange: () => Promise.reject(new ErrorResponse({ message: "Expired" }, 400)),
    }),
  ],
};
