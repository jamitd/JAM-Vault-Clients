import { Location } from "@angular/common";
import { provideLocationMocks } from "@angular/common/testing";
import { ChangeDetectionStrategy, Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { mock } from "jest-mock-extended";

import { ClientType } from "@bitwarden/common/enums";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { PlatformUtilsService } from "@bitwarden/common/platform/abstractions/platform-utils.service";

import { LegalNoticesFooterComponent } from "./legal-notices-footer.component";
import { LEGAL_NOTICES_ROUTE } from "./legal-notices-route";
import { LegalNoticesComponent } from "./legal-notices.component";

@Component({
  template: `<bit-legal-notices-footer></bit-legal-notices-footer>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LegalNoticesFooterComponent],
})
class LoginStubComponent {}

@Component({ template: "", changeDetection: ChangeDetectionStrategy.OnPush })
class HomeStubComponent {}

describe("Legal notices", () => {
  const platformUtilsService = mock<PlatformUtilsService>();
  const i18nService = mock<I18nService>();

  beforeEach(() => {
    platformUtilsService.getClientType.mockReturnValue(ClientType.Web);
    platformUtilsService.getApplicationVersion.mockResolvedValue("2026.12.0");
    i18nService.t.mockImplementation((key) => key);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: "", pathMatch: "full", component: HomeStubComponent },
          { path: "login", component: LoginStubComponent },
          { path: LEGAL_NOTICES_ROUTE, component: LegalNoticesComponent },
        ]),
        provideLocationMocks(),
        { provide: PlatformUtilsService, useValue: platformUtilsService },
        { provide: I18nService, useValue: i18nService },
      ],
    });
  });

  it("shows the company, the link and the version in the footer, without the copyright line", async () => {
    const harness = await RouterTestingHarness.create("/login");
    await harness.fixture.whenStable();

    const text = harness.routeNativeElement!.textContent;
    expect(text).toContain("JAM IT & Design Ltd");
    expect(text).toContain("2026.12.0");
    expect(text).not.toContain("Bitwarden");
    expect(harness.routeNativeElement!.querySelector("a")!.getAttribute("href")).toBe(
      "/legal-notices",
    );
  });

  it("keeps both copyright notices, the warranty statement, the license and the source code", async () => {
    const harness = await RouterTestingHarness.create("/legal-notices");

    const text = harness.routeNativeElement!.textContent;
    const year = new Date().getFullYear();
    expect(text).toContain(`© 2015-${year} Bitwarden Inc.`);
    expect(text).toContain(`Modifications © ${year} JAM IT & Design Ltd`);
    expect(text).toContain("legalNoticesNoWarranty");
    expect(text).toContain("legalNoticesLicense");

    const links = Array.from(harness.routeNativeElement!.querySelectorAll("a"), (a) => a.href);
    expect(links).toEqual([
      "https://www.gnu.org/licenses/gpl-3.0.html",
      "https://github.com/jamitd/JAM-Vault-Clients",
      "https://github.com/jamitd/JAM-Vault-Server",
    ]);
  });

  it("goes back to the page the user came from", async () => {
    const harness = await RouterTestingHarness.create("/login");
    await harness.navigateByUrl("/legal-notices");

    harness.routeNativeElement!.querySelector("button")!.click();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Location).path()).toBe("/login");
  });

  it("goes to the start page when it was the first page opened", async () => {
    const harness = await RouterTestingHarness.create("/legal-notices");

    harness.routeNativeElement!.querySelector("button")!.click();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Location).path()).toBe("/");
  });

  it("leaves the back button to the popup header in the browser extension", async () => {
    platformUtilsService.getClientType.mockReturnValue(ClientType.Browser);
    const harness = await RouterTestingHarness.create("/legal-notices");

    expect(harness.routeNativeElement!.querySelector("button")).toBeNull();
  });
});
