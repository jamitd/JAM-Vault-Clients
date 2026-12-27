import { ComponentFixture, TestBed } from "@angular/core/testing";
import { mock } from "jest-mock-extended";

import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { DialogRef } from "@bitwarden/components";

import { GetAppsDialogComponent } from "./get-apps-dialog.component";

describe("GetAppsDialogComponent", () => {
  let fixture: ComponentFixture<GetAppsDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GetAppsDialogComponent],
      providers: [
        { provide: I18nService, useValue: { t: (key: string) => key } },
        { provide: DialogRef, useValue: mock<DialogRef>() },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GetAppsDialogComponent);
    fixture.detectChanges();
  });

  const row = (nameKey: string): HTMLElement =>
    Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll("li")).find((item) =>
      item.textContent?.includes(nameKey),
    )!;

  it("downloads the Windows installer straight from GitHub", () => {
    const link = row("getAppsWindows").querySelector("a")!;

    expect(link.getAttribute("href")).toBe(
      "https://github.com/jamitd/JAM-Vault-Clients/releases/download/test-downloads/JAM-Vault-Test-Windows.exe",
    );
    expect(link.hasAttribute("target")).toBe(false);
  });

  it("downloads the Android app straight from GitHub", () => {
    expect(row("getAppsAndroid").querySelector("a")!.getAttribute("href")).toBe(
      "https://github.com/jamitd/JAM-Vault-Android/releases/download/test-downloads/JAM-Vault-Test-Android.apk",
    );
  });

  it.each(["getAppsBrowserExtension", "getAppsIphone", "getAppsMac"])(
    "shows %s as coming soon, without a link",
    (nameKey) => {
      expect(row(nameKey).textContent).toContain("comingSoon");
      expect(row(nameKey).querySelector("a")).toBeNull();
    },
  );
});
