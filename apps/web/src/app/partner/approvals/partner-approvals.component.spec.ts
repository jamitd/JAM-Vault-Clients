import { NO_ERRORS_SCHEMA } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ActivatedRoute, provideRouter } from "@angular/router";
import { mock, MockProxy } from "jest-mock-extended";
import { of } from "rxjs";

import { ErrorResponse } from "@bitwarden/common/models/response/error.response";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { LogService } from "@bitwarden/common/platform/abstractions/log.service";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";
import { DialogRef, DialogService, ToastService } from "@bitwarden/components";

import { HeaderModule } from "../../layouts/header/header.module";

import { ApproveRequestsDialogComponent } from "./approve-requests-dialog.component";
import {
  PartnerAnswerResponse,
  PartnerApprovalsClient,
  PartnerApprovalsResponse,
} from "./partner-approvals.client";
import { PartnerApprovalsComponent } from "./partner-approvals.component";

const i18nService = {
  t: (key: string, ...args: unknown[]) => [key, ...args.filter((a) => a != null)].join(" "),
};

const dates = { requestedAt: "2027-03-01T00:00:00Z", expiresAt: "2027-03-08T00:00:00Z" };
const alex = { id: "alex", version: "1", change: "email", name: "Alex", ...dates };
const you = { id: "you", version: "2", change: "email", name: "You", isAboutYou: true, ...dates };
const beth = { id: "beth", version: "3", change: "email", name: "Beth", ...dates };

describe("PartnerApprovalsComponent", () => {
  let client: MockProxy<PartnerApprovalsClient>;
  let dialogService: MockProxy<DialogService>;
  let toastService: MockProxy<ToastService>;
  let validationService: MockProxy<ValidationService>;
  let fixture: ComponentFixture<PartnerApprovalsComponent>;

  const root = () => fixture.nativeElement as HTMLElement;
  const text = () => root().textContent ?? "";
  const boxes = () => [...root().querySelectorAll<HTMLInputElement>("input[type=checkbox]")];
  const button = (label: string) =>
    [...root().querySelectorAll("button")].find((b) => b.textContent?.includes(label))!;
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const click = async (element: HTMLElement) => {
    element.click();
    await settle();
  };

  async function open(requests: object[] = [alex, you, beth], twoFactorProviders = [0]) {
    client.get.mockResolvedValue(new PartnerApprovalsResponse({ twoFactorProviders, requests }));
    fixture = TestBed.createComponent(PartnerApprovalsComponent);
    await settle();
  }

  beforeEach(() => {
    client = mock<PartnerApprovalsClient>();
    dialogService = mock<DialogService>();
    toastService = mock<ToastService>();
    validationService = mock<ValidationService>();
    TestBed.configureTestingModule({
      imports: [PartnerApprovalsComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { params: of({ organizationId: "org-1" }) } },
        { provide: DialogService, useValue: dialogService },
        { provide: I18nService, useValue: i18nService },
        { provide: LogService, useValue: mock<LogService>() },
        { provide: PartnerApprovalsClient, useValue: client },
        { provide: ToastService, useValue: toastService },
        { provide: ValidationService, useValue: validationService },
      ],
    }).overrideComponent(PartnerApprovalsComponent, {
      remove: { imports: [HeaderModule] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it("selects nothing by itself, and never a request about the owner who is looking", async () => {
    await open();
    expect(boxes().map((b) => b.checked)).toEqual([false, false, false, false]);
    expect(button("approveSelected").getAttribute("aria-disabled")).toBe("true");

    await click(boxes()[0]);

    expect(boxes().map((b) => b.checked)).toEqual([true, true, false, true]);
    expect(boxes()[2].disabled).toBe(true);
    expect(text()).toContain("portalRequestAboutYou");
  });

  it("approves the selected requests through the dialog and says which were not done", async () => {
    await open();
    await click(boxes()[1]);
    await click(boxes()[3]);
    const results = [
      new PartnerAnswerResponse({ id: "alex", done: true }),
      new PartnerAnswerResponse({ id: "beth", done: false, message: "It has changed." }),
    ];
    const dialog = { closed: of(results) } as DialogRef<PartnerAnswerResponse[]>;
    const openDialog = jest.spyOn(ApproveRequestsDialogComponent, "open").mockReturnValue(dialog);

    await click(button("approveSelected"));

    const data = openDialog.mock.calls[0][1];
    expect(data.organizationId).toBe("org-1");
    expect(data.requests.map((r) => r.id)).toEqual(["alex", "beth"]);
    expect(text()).toContain("portalRequestEmail Beth: It has changed.");
    expect(toastService.showToast).toHaveBeenCalledWith(
      expect.objectContaining({ message: "portalRequestsApproved" }),
    );
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it.each([true, false])("refuses only when that is confirmed: %s", async (confirmed) => {
    client.refuse.mockResolvedValue([new PartnerAnswerResponse({ id: "alex", done: true })]);
    dialogService.openSimpleDialog.mockResolvedValue(confirmed);
    await open();
    await click(boxes()[1]);

    await click(button("refuseSelected"));

    expect(client.refuse).toHaveBeenCalledTimes(confirmed ? 1 : 0);
  });

  it("does not offer approval to an owner without a strong second step", async () => {
    await open([alex], []);
    await click(boxes()[1]);

    expect(text()).toContain("portalRequestsTwoStepDesc");
    expect(button("approveSelected").getAttribute("aria-disabled")).toBe("true");
    expect(button("refuseSelected").getAttribute("aria-disabled")).not.toBe("true");
  });

  it("says when nothing is waiting", async () => {
    await open([]);

    expect(text()).toContain("noPortalRequests");
  });

  it("explains that the portal does not manage the business", async () => {
    client.get.mockRejectedValue(new ErrorResponse({ message: "No" }, 404));
    fixture = TestBed.createComponent(PartnerApprovalsComponent);
    await settle();

    expect(text()).toContain("portalNotUsed");
    expect(validationService.showError).not.toHaveBeenCalled();
  });
});
