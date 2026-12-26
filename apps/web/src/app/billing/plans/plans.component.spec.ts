import { TestBed } from "@angular/core/testing";
import { RouterModule } from "@angular/router";
import { mock } from "jest-mock-extended";

import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { PlatformUtilsService } from "@bitwarden/common/platform/abstractions/platform-utils.service";

import { PlansComponent } from "./plans.component";

describe("PlansComponent", () => {
  function row(labelKey: string): string[] {
    TestBed.configureTestingModule({
      imports: [PlansComponent, RouterModule.forRoot([])],
      providers: [
        { provide: I18nService, useValue: { t: (key: string) => key } },
        { provide: PlatformUtilsService, useValue: mock<PlatformUtilsService>() },
      ],
    });
    const fixture = TestBed.createComponent(PlansComponent);
    fixture.detectChanges();

    const rows = [...fixture.nativeElement.querySelectorAll("tbody tr")] as HTMLElement[];
    const match = rows.find((r) => r.querySelector("th")?.textContent?.trim() === labelKey);
    return [...(match?.querySelectorAll("td .tw-sr-only") ?? [])].map(
      (cell) => cell.textContent ?? "",
    );
  }

  it.each([
    ["planFeatureVerificationCodes", ["yes", "yes", "yes"]],
    ["planFeatureSharedVaults", ["no", "yes", "yes"]],
    ["planFeaturePolicies", ["no", "no", "yes"]],
  ])("compares %s across the plans", (labelKey, expected) => {
    expect(row(labelKey)).toEqual(expected);
  });
});
