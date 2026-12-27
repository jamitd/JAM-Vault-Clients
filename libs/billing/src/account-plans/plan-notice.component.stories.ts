import { Meta, moduleMetadata, StoryObj } from "@storybook/angular";
import { of } from "rxjs";

import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { I18nMockService } from "@bitwarden/components";

import { PlanNoticeComponent } from "./plan-notice.component";
import { PlanNotice, PlanNoticeService } from "./plan-notice.service";

const withNotice = (notice: PlanNotice) => [
  moduleMetadata({
    providers: [
      {
        provide: PlanNoticeService,
        useValue: {
          getNotice: () => Promise.resolve(notice),
          isDismissed: () => false,
          dismiss: () => {},
        },
      },
      { provide: AccountService, useValue: { activeAccount$: of({ id: "user-id" }) } },
      {
        provide: I18nService,
        useValue: new I18nMockService({
          close: "Close",
          loading: "Loading",
          warning: "Warning",
          vaultIsViewOnly:
            "Your vault is view only for now. You can view and export your items, but you can't add or change them until your plan is renewed.",
          organizationItemsAreViewOnly: (names) =>
            `Items in ${names} are view only for now. They can't be added or changed until the plan is renewed.`,
          planEndedRenewBy: (date, deadline) =>
            `Your plan ended on ${date}. Renew it by ${deadline} to keep adding and changing items.`,
        }),
      },
    ],
  }),
];

export default {
  title: "Billing/Plan notice",
  component: PlanNoticeComponent,
} as Meta<PlanNoticeComponent>;

type Story = StoryObj<PlanNoticeComponent>;

export const ViewOnly: Story = { decorators: withNotice({ kind: "viewOnly" }) };

export const OrganizationsViewOnly: Story = {
  decorators: withNotice({ kind: "organizationsViewOnly", organizationNames: ["Example Ltd"] }),
};

export const Grace: Story = {
  decorators: withNotice({
    kind: "grace",
    endedOn: new Date("2027-02-28T23:59:59Z"),
    lastDay: new Date("2027-03-14T23:59:59Z"),
  }),
};
