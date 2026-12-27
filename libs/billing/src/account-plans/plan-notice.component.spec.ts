import { ComponentFixture, TestBed } from "@angular/core/testing";
import { mock, MockProxy } from "jest-mock-extended";
import { BehaviorSubject } from "rxjs";

import { Account, AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";

import { PlanNoticeComponent } from "./plan-notice.component";
import { PlanNotice, PlanNoticeService } from "./plan-notice.service";

describe("PlanNoticeComponent", () => {
  let fixture: ComponentFixture<PlanNoticeComponent>;
  let service: MockProxy<PlanNoticeService>;
  let activeAccount$: BehaviorSubject<Account | null>;

  const text = () => fixture.nativeElement.textContent.trim();

  const show = async (notice: PlanNotice | null) => {
    service.getNotice.mockResolvedValue(notice);
    fixture = TestBed.createComponent(PlanNoticeComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(() => {
    service = mock<PlanNoticeService>();
    service.isDismissed.mockReturnValue(false);
    activeAccount$ = new BehaviorSubject<Account | null>({ id: "user-id" } as Account);
    const i18nService = mock<I18nService>();
    i18nService.t.mockImplementation((key, ...args) => [key, ...args.filter(Boolean)].join("|"));
    TestBed.configureTestingModule({
      imports: [PlanNoticeComponent],
      providers: [
        { provide: PlanNoticeService, useValue: service },
        { provide: AccountService, useValue: { activeAccount$ } },
        { provide: I18nService, useValue: i18nService },
      ],
    });
  });

  it("shows nothing without a notice", async () => {
    await show(null);
    expect(text()).toBe("");
  });

  it("says that the vault is view-only", async () => {
    await show({ kind: "viewOnly" });
    expect(text()).toContain("vaultIsViewOnly");
  });

  it("names the organizations that are view-only", async () => {
    await show({ kind: "organizationsViewOnly", organizationNames: ["Work", "Club"] });
    expect(text()).toContain("organizationItemsAreViewOnly|Work, Club");
  });

  it("gives the dates in UTC", async () => {
    await show({
      kind: "grace",
      endedOn: new Date("2027-02-28T23:59:59.999Z"),
      lastDay: new Date("2027-03-14T23:59:59.999Z"),
    });
    expect(text()).toContain("planEndedRenewBy|Feb 28, 2027|Mar 14, 2027");
  });

  it("remembers that the notice was closed", async () => {
    await show({ kind: "viewOnly" });
    fixture.nativeElement.querySelector("button").click();
    expect(service.dismiss).toHaveBeenCalledWith("user-id", { kind: "viewOnly" });
  });

  it("shows nothing when no account is active", async () => {
    activeAccount$.next(null);
    await show({ kind: "viewOnly" });
    expect(text()).toBe("");
    expect(service.getNotice).not.toHaveBeenCalled();
  });
});
