import { ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { BehaviorSubject } from "rxjs";

import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { PlatformUtilsService } from "@bitwarden/common/platform/abstractions/platform-utils.service";

import {
  BrowserExtensionPromptService,
  BrowserPromptState,
} from "../../services/browser-extension-prompt.service";

import { BrowserExtensionPromptInstallComponent } from "./browser-extension-prompt-install.component";

describe("BrowserExtensionInstallComponent", () => {
  let fixture: ComponentFixture<BrowserExtensionPromptInstallComponent>;
  const pageState$ = new BehaviorSubject(BrowserPromptState.Loading);

  const getDevice = jest.fn();

  beforeEach(async () => {
    getDevice.mockClear();
    await TestBed.configureTestingModule({
      providers: [
        {
          provide: BrowserExtensionPromptService,
          useValue: { pageState$ },
        },
        {
          provide: I18nService,
          useValue: { t: (key: string) => key },
        },
        {
          provide: PlatformUtilsService,
          useValue: { getDevice },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BrowserExtensionPromptInstallComponent);
    fixture.detectChanges();
  });

  it("only shows during error state", () => {
    expect(fixture.nativeElement.textContent).toBe("");

    pageState$.next(BrowserPromptState.Success);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toBe("");

    pageState$.next(BrowserPromptState.Error);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toBe("");

    pageState$.next(BrowserPromptState.ManualOpen);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toBe("");
  });

  describe("error state", () => {
    beforeEach(() => {
      pageState$.next(BrowserPromptState.Error);
      fixture.detectChanges();
    });

    it("shows error text", () => {
      const errorText = fixture.debugElement.query(By.css("p")).nativeElement;
      expect(errorText.textContent).toBe("doNotHaveExtension");
    });

    it("says the extension is coming soon while no store lists it", () => {
      expect(fixture.nativeElement.textContent).toContain("comingSoon");
      expect(fixture.debugElement.query(By.css("a"))).toBeNull();
    });
  });
});
