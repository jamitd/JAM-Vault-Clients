import { ComponentFixture, TestBed } from "@angular/core/testing";
import { mock } from "jest-mock-extended";

import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { PlatformUtilsService } from "@bitwarden/common/platform/abstractions/platform-utils.service";

import { PlanCardsComponent } from "./plan-cards.component";

describe("PlanCardsComponent", () => {
  let fixture: ComponentFixture<PlanCardsComponent>;
  let page: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PlanCardsComponent],
      providers: [
        { provide: I18nService, useValue: { t: (key: string) => key } },
        { provide: PlatformUtilsService, useValue: mock<PlatformUtilsService>() },
      ],
    });
    fixture = TestBed.createComponent(PlanCardsComponent);
    fixture.detectChanges();
    page = fixture.nativeElement;
  });

  it("shows each plan's price in pounds", () => {
    const cards = [...page.querySelectorAll("billing-pricing-card")].map((c) => c.textContent);

    expect(cards).toHaveLength(3);
    expect(cards[0]).toContain("£11.99");
    expect(cards[1]).toContain("£29.99");
    expect(cards[2]).toContain("£2.99");
  });

  it("says that plans without a payment page aren't on sale", () => {
    const buttons = [...page.querySelectorAll("billing-pricing-card button")];

    expect(page.textContent).toContain("buyingNotOpenYet");
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(["notOnSaleYet", "notOnSaleYet"]);
    expect(buttons.every((b) => b.getAttribute("aria-disabled") === "true")).toBe(true);
  });

  it("opens an email to JAM IT & Design from the business card", () => {
    const link = page.querySelectorAll("billing-pricing-card")[2].querySelector("a");

    expect(link?.textContent?.trim()).toBe("contactUs");
    expect(link?.getAttribute("href")).toBe(
      "mailto:support@jamitd.co.uk?subject=businessPlanEmailSubject",
    );
  });
});
