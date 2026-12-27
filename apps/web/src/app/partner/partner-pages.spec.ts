import { Type } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ActivatedRoute, convertToParamMap, provideRouter } from "@angular/router";
import { mock, MockProxy } from "jest-mock-extended";

import { ErrorResponse } from "@bitwarden/common/models/response/error.response";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { LogService } from "@bitwarden/common/platform/abstractions/log.service";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";

import { FamilyVaultClaimComponent } from "./family-vault-claim.component";
import { FamilyVaultOfferComponent } from "./family-vault-offer.component";
import {
  FamilyVaultClaimResponse,
  PartnerLinksClient,
  WorkEmailChangeResponse,
} from "./partner-links.client";
import { WorkEmailChangeComponent } from "./work-email-change.component";

const claim = (overrides = {}) =>
  new FamilyVaultClaimResponse({
    businessName: "Acme",
    isFree: true,
    emailSent: false,
    ...overrides,
  });

const change = new WorkEmailChangeResponse({
  businessName: "Acme",
  currentEmail: "old@acme.test",
  newEmail: "new@acme.test",
});

describe("pages that emailed links open", () => {
  let client: MockProxy<PartnerLinksClient>;
  let validationService: MockProxy<ValidationService>;
  let fixture: ComponentFixture<unknown>;

  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? "";

  async function settle() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function open(component: Type<unknown>, token: string | null = "token") {
    TestBed.configureTestingModule({
      imports: [component],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(token ? { token } : {}) } },
        },
        {
          provide: I18nService,
          useValue: {
            t: (key: string, ...args: string[]) => [key, ...args.filter(Boolean)].join(" "),
          },
        },
        { provide: LogService, useValue: mock<LogService>() },
        { provide: PartnerLinksClient, useValue: client },
        { provide: ValidationService, useValue: validationService },
      ],
    });
    fixture = TestBed.createComponent(component);
    await settle();
  }

  async function press(label: string) {
    const buttons = [...fixture.nativeElement.querySelectorAll("button")] as HTMLButtonElement[];
    buttons.find((b) => b.textContent?.includes(label))!.click();
    await settle();
  }

  async function enterEmail(value: string) {
    const input = fixture.nativeElement.querySelector("input") as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event("input"));
    await press("continue");
  }

  beforeEach(() => {
    client = mock<PartnerLinksClient>();
    client.getFamilyVaultClaim.mockResolvedValue(claim());
    client.getWorkEmailChange.mockResolvedValue(change);
    validationService = mock<ValidationService>();
  });

  describe.each([
    [FamilyVaultClaimComponent, "familyVaultClaimExpired"],
    [FamilyVaultOfferComponent, "familyVaultOfferExpired"],
    [WorkEmailChangeComponent, "workEmailChangeExpired"],
  ] as [Type<unknown>, string][])("%p", (component, expiredKey) => {
    it("changes nothing when it is opened", async () => {
      await open(component);

      expect(client.startFamilyVaultClaim).not.toHaveBeenCalled();
      expect(client.useFamilyVaultOffer).not.toHaveBeenCalled();
      expect(client.answerWorkEmailChange).not.toHaveBeenCalled();
    });

    it("says how to get another link when there is no token", async () => {
      await open(component, null);

      expect(text()).toContain(expiredKey);
      expect(client.getFamilyVaultClaim).not.toHaveBeenCalled();
      expect(client.getWorkEmailChange).not.toHaveBeenCalled();
    });

    it.each([
      [400, expiredKey],
      [500, "partnerLinkUnavailable"],
    ])("explains a %i from the server", async (status, key) => {
      const error = new ErrorResponse({ message: "No" }, status);
      client.getFamilyVaultClaim.mockRejectedValue(error);
      client.getWorkEmailChange.mockRejectedValue(error);

      await open(component);

      expect(text()).toContain(key);
    });
  });

  describe("claiming a family vault", () => {
    it.each([
      [true, "familyVaultClaimFree Acme"],
      [false, "familyVaultClaimHalfPrice Acme"],
    ])("says what the business gives when free is %s", async (isFree, expected) => {
      client.getFamilyVaultClaim.mockResolvedValue(claim({ isFree }));

      await open(FamilyVaultClaimComponent);

      expect(text()).toContain(expected);
    });

    it("emails the personal address and then says to look for it", async () => {
      await open(FamilyVaultClaimComponent);

      await enterEmail("me@example.com");

      expect(client.startFamilyVaultClaim).toHaveBeenCalledWith("token", "me@example.com");
      expect(text()).toContain("familyVaultEmailSentTo me@example.com");
    });

    it("lets the person correct the address", async () => {
      await open(FamilyVaultClaimComponent);
      await enterEmail("wrong@example.com");

      await press("useDifferentEmailAddress");
      await enterEmail("right@example.com");

      expect(client.startFamilyVaultClaim).toHaveBeenLastCalledWith("token", "right@example.com");
    });

    it.each(["", "not an address"])("does not send %p", async (value) => {
      await open(FamilyVaultClaimComponent);

      await enterEmail(value);

      expect(client.startFamilyVaultClaim).not.toHaveBeenCalled();
    });

    it("stays on the form and shows why when the server refuses the address", async () => {
      const error = new ErrorResponse({ message: "Use a personal address" }, 400);
      client.startFamilyVaultClaim.mockRejectedValue(error);
      await open(FamilyVaultClaimComponent);

      await enterEmail("me@acme.test");

      expect(validationService.showError).toHaveBeenCalledWith(error);
      expect(text()).not.toContain("familyVaultEmailSentTo");
    });

    it("warns that an email has already gone", async () => {
      client.getFamilyVaultClaim.mockResolvedValue(claim({ emailSent: true }));

      await open(FamilyVaultClaimComponent);

      expect(text()).toContain("familyVaultEmailAlreadySent");
    });
  });

  it("uses the offer only when the person presses the button", async () => {
    await open(FamilyVaultOfferComponent);

    await press("useThisOffer");

    expect(client.useFamilyVaultOffer).toHaveBeenCalledWith("token");
    expect(text()).toContain("familyVaultOfferUsed");
  });

  describe("changing a work email", () => {
    it("shows both addresses", async () => {
      await open(WorkEmailChangeComponent);

      expect(text()).toContain("old@acme.test");
      expect(text()).toContain("new@acme.test");
    });

    it.each([
      ["agreeToChange", "agree", "workEmailChangeAgreed new@acme.test"],
      ["refuseChange", "refuse", "workEmailChangeRefused old@acme.test"],
    ])("sends the answer for %s", async (button, answer, expected) => {
      await open(WorkEmailChangeComponent);

      await press(button);

      expect(client.answerWorkEmailChange).toHaveBeenCalledWith("token", answer);
      expect(text()).toContain(expected);
    });

    it("does not say it is done when the answer fails", async () => {
      const error = new ErrorResponse({ message: "No" }, 400);
      client.answerWorkEmailChange.mockRejectedValue(error);
      await open(WorkEmailChangeComponent);

      const component = fixture.componentInstance as WorkEmailChangeComponent;
      await expect(component["agree"]()).rejects.toBe(error);
      await settle();

      expect(text()).not.toContain("workEmailChangeAgreed");
    });
  });
});
