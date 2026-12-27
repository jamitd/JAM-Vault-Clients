import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { firstValueFrom, startWith } from "rxjs";

import { WINDOW } from "@bitwarden/angular/services/injection-tokens";
import { TwoFactorProviderType } from "@bitwarden/common/auth/enums/two-factor-provider-type";
import { WebAuthnIFrame } from "@bitwarden/common/auth/webauthn-iframe";
import { EnvironmentService } from "@bitwarden/common/platform/abstractions/environment.service";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { PlatformUtilsService } from "@bitwarden/common/platform/abstractions/platform-utils.service";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";
import { OrganizationId } from "@bitwarden/common/types/guid";
import {
  AsyncActionsModule,
  ButtonModule,
  CalloutModule,
  DIALOG_DATA,
  DialogModule,
  DialogRef,
  DialogService,
  FormFieldModule,
  RadioButtonModule,
  TypographyModule,
} from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import {
  PartnerAnswerResponse,
  PartnerApprovalsClient,
  PartnerRequestResponse,
} from "./partner-approvals.client";

export type ApproveRequestsDialogData = {
  organizationId: OrganizationId;
  requests: PartnerRequestResponse[];
  /** The titles of the requests, so that the owner sees what the code is for. */
  titles: string[];
  providers: TwoFactorProviderType[];
};

const PROVIDER_KEYS: Partial<Record<TwoFactorProviderType, string>> = {
  [TwoFactorProviderType.Authenticator]: "authenticatorAppTitle",
  [TwoFactorProviderType.WebAuthn]: "webAuthnTitle",
  [TwoFactorProviderType.Yubikey]: "yubiKeyTitleV2",
};

/** Asks the owner for a new two-step code, and approves the requests with it. */
@Component({
  templateUrl: "./approve-requests-dialog.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncActionsModule,
    ButtonModule,
    CalloutModule,
    DialogModule,
    FormFieldModule,
    I18nPipe,
    RadioButtonModule,
    ReactiveFormsModule,
    TypographyModule,
  ],
})
export class ApproveRequestsDialogComponent {
  protected readonly data = inject<ApproveRequestsDialogData>(DIALOG_DATA);
  private readonly client = inject(PartnerApprovalsClient);
  private readonly dialogRef = inject<DialogRef<PartnerAnswerResponse[]>>(DialogRef);
  private readonly environmentService = inject(EnvironmentService);
  private readonly i18nService = inject(I18nService);
  private readonly platformUtilsService = inject(PlatformUtilsService);
  private readonly validationService = inject(ValidationService);
  private readonly window: Window = inject(WINDOW);

  private readonly securityKeyFrame = signal<WebAuthnIFrame | undefined>(undefined);

  protected readonly providers = this.data.providers
    .filter((type) => PROVIDER_KEYS[type] != null)
    .map((type) => ({ type, nameKey: PROVIDER_KEYS[type]! }));

  protected readonly formGroup = new FormGroup({
    provider: new FormControl(this.providers[0].type, { nonNullable: true }),
    code: new FormControl("", { nonNullable: true, validators: [Validators.required] }),
  });

  private readonly provider = toSignal(
    this.formGroup.controls.provider.valueChanges.pipe(
      startWith(this.formGroup.controls.provider.value),
    ),
    { requireSync: true },
  );

  protected readonly usesSecurityKey = computed(
    () => this.provider() === TwoFactorProviderType.WebAuthn,
  );
  protected readonly usesAuthenticator = computed(
    () => this.provider() === TwoFactorProviderType.Authenticator,
  );

  /** Whether the browser has been asked for the passkey, so that its own button is showing. */
  protected readonly readingSecurityKey = computed(() => this.securityKeyFrame() != null);

  constructor() {
    this.formGroup.controls.provider.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.formGroup.controls.code.reset();
      this.stopSecurityKey();
    });
    inject(DestroyRef).onDestroy(() => this.stopSecurityKey());
  }

  static open(dialogService: DialogService, data: ApproveRequestsDialogData) {
    return dialogService.open<PartnerAnswerResponse[], ApproveRequestsDialogData>(
      ApproveRequestsDialogComponent,
      { data },
    );
  }

  protected readonly submit = async () => {
    if (this.usesSecurityKey()) {
      await this.readSecurityKey();
      return;
    }

    this.formGroup.markAllAsTouched();
    if (this.formGroup.invalid) {
      return;
    }

    const code = this.formGroup.getRawValue().code.replace(/\s/g, "");
    await this.approve(code);
  };

  private async approve(token: string) {
    const { organizationId, requests } = this.data;
    await this.dialogRef.close(
      await this.client.approve(organizationId, requests, this.provider(), token),
    );
  }

  private async readSecurityKey() {
    this.stopSecurityKey();
    const challenge = await this.client.createSecurityKeyChallenge(this.data.organizationId);
    const environment = await firstValueFrom(this.environmentService.environment$);
    const frame = new WebAuthnIFrame(
      this.window,
      environment.getWebVaultUrl(),
      false,
      this.platformUtilsService,
      this.i18nService,
      (token: string) => this.approveWithSecurityKey(token),
      () => this.failSecurityKey(this.i18nService.t("webauthnCancelOrTimeout")),
      () => {},
    );
    this.securityKeyFrame.set(frame);
    frame.init(challenge);
  }

  private async approveWithSecurityKey(token: string) {
    try {
      await this.approve(token);
    } catch (error) {
      this.failSecurityKey(error);
    }
  }

  /** Each challenge can only be used once, so trying again starts from the beginning. */
  private failSecurityKey(error: unknown) {
    this.stopSecurityKey();
    this.validationService.showError(error);
  }

  private stopSecurityKey() {
    this.securityKeyFrame()?.stop();
    this.securityKeyFrame()?.cleanup();
    this.securityKeyFrame.set(undefined);
  }
}
