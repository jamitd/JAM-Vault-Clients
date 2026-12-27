import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { mock, MockProxy } from "jest-mock-extended";
import { of } from "rxjs";

import { WINDOW } from "@bitwarden/angular/services/injection-tokens";
import { TwoFactorProviderType } from "@bitwarden/common/auth/enums/two-factor-provider-type";
import { WebAuthnIFrame } from "@bitwarden/common/auth/webauthn-iframe";
import { EnvironmentService } from "@bitwarden/common/platform/abstractions/environment.service";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { LogService } from "@bitwarden/common/platform/abstractions/log.service";
import { PlatformUtilsService } from "@bitwarden/common/platform/abstractions/platform-utils.service";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";
import { OrganizationId } from "@bitwarden/common/types/guid";
import { DIALOG_DATA, DialogRef } from "@bitwarden/components";

import {
  ApproveRequestsDialogComponent,
  ApproveRequestsDialogData,
} from "./approve-requests-dialog.component";
import { PartnerAnswerResponse, PartnerApprovalsClient } from "./partner-approvals.client";

const i18nService = {
  t: (key: string, ...args: unknown[]) => [key, ...args.filter((a) => a != null)].join(" "),
};

jest.mock("@bitwarden/common/auth/webauthn-iframe");

// The dialog watches its own scrolling with this, and jsdom does not have it.
global.IntersectionObserver = class {
  observe() {}
  disconnect() {}
} as unknown as typeof IntersectionObserver;

describe("ApproveRequestsDialogComponent", () => {
  const { Authenticator, WebAuthn, Yubikey } = TwoFactorProviderType;
  const results = [new PartnerAnswerResponse({ id: "r1", done: true })];
  let client: MockProxy<PartnerApprovalsClient>;
  let dialogRef: MockProxy<DialogRef>;
  let validationService: MockProxy<ValidationService>;
  let fixture: ComponentFixture<ApproveRequestsDialogComponent>;

  const root = () => fixture.nativeElement as HTMLElement;
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  async function open(providers: TwoFactorProviderType[]) {
    const data: ApproveRequestsDialogData = {
      organizationId: "org-1" as OrganizationId,
      requests: [],
      titles: ["Close this business"],
      providers,
    };
    TestBed.configureTestingModule({
      imports: [ApproveRequestsDialogComponent],
      providers: [
        provideNoopAnimations(),
        { provide: DIALOG_DATA, useValue: data },
        { provide: DialogRef, useValue: dialogRef },
        {
          provide: EnvironmentService,
          useValue: { environment$: of({ getWebVaultUrl: () => "https://vault.test" }) },
        },
        { provide: I18nService, useValue: i18nService },
        { provide: LogService, useValue: mock<LogService>() },
        { provide: PartnerApprovalsClient, useValue: client },
        { provide: PlatformUtilsService, useValue: mock<PlatformUtilsService>() },
        { provide: ValidationService, useValue: validationService },
        { provide: WINDOW, useValue: window },
      ],
    });
    fixture = TestBed.createComponent(ApproveRequestsDialogComponent);
    await settle();
  }

  async function submit(code?: string) {
    if (code != null) {
      const input = root().querySelector<HTMLInputElement>("input[formControlName=code]")!;
      input.value = code;
      input.dispatchEvent(new Event("input"));
    }
    root().querySelector<HTMLButtonElement>("button[type=submit]")!.click();
    await settle();
  }

  beforeEach(() => {
    jest.mocked(WebAuthnIFrame).mockClear();
    client = mock<PartnerApprovalsClient>();
    client.approve.mockResolvedValue(results);
    dialogRef = mock<DialogRef>();
    validationService = mock<ValidationService>();
  });

  it("shows what is being approved, and approves with the code", async () => {
    await open([Authenticator]);
    expect(root().textContent).toContain("Close this business");

    await submit("123 456");

    expect(client.approve).toHaveBeenCalledWith("org-1", [], Authenticator, "123456");
    expect(dialogRef.close).toHaveBeenCalledWith(results);
  });

  it("stays open after a wrong code", async () => {
    const error = new Error("wrong");
    client.approve.mockRejectedValue(error);
    await open([Yubikey]);

    await submit("abc");

    expect(validationService.showError).toHaveBeenCalledWith(error);
    expect(dialogRef.close).not.toHaveBeenCalled();
  });

  it("does not send an empty code", async () => {
    await open([Authenticator]);

    await submit();

    expect(client.approve).not.toHaveBeenCalled();
  });

  it("approves with a passkey, using a new challenge each time", async () => {
    client.createSecurityKeyChallenge.mockResolvedValue({ challenge: "abc" });
    await open([WebAuthn, Authenticator]);
    await submit();

    const [frame] = jest.mocked(WebAuthnIFrame).mock.instances;
    expect(frame.init).toHaveBeenCalledWith({ challenge: "abc" });
    const [, , , , , succeed, fail] = jest.mocked(WebAuthnIFrame).mock.calls[0];

    fail("cancelled");
    expect(frame.cleanup).toHaveBeenCalled();
    expect(validationService.showError).toHaveBeenCalledWith("webauthnCancelOrTimeout");

    await submit();
    expect(client.createSecurityKeyChallenge).toHaveBeenCalledTimes(2);
    await succeed("signed");

    expect(client.approve).toHaveBeenCalledWith("org-1", [], WebAuthn, "signed");
    expect(dialogRef.close).toHaveBeenCalledWith(results);
  });
});
