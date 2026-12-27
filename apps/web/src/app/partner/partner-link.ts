import { inject, signal } from "@angular/core";
import { ActivatedRoute } from "@angular/router";

import { ErrorResponse } from "@bitwarden/common/models/response/error.response";

/** Why nothing can be shown: the link itself is no use, or JAM Vault could not be reached. */
export type PartnerLinkProblem = "expired" | "unavailable";

/**
 * Loads what an emailed link is about. Opening a link changes nothing, because email scanners open links too.
 * Must be called in an injection context.
 */
export function loadPartnerLink<T>(load: (token: string) => Promise<T>) {
  const token = inject(ActivatedRoute).snapshot.queryParamMap.get("token") ?? "";
  const details = signal<T | null>(null);
  const problem = signal<PartnerLinkProblem | null>(null);

  if (token === "") {
    problem.set("expired");
  } else {
    void load(token).then(
      (result) => details.set(result),
      (error: unknown) =>
        problem.set(
          error instanceof ErrorResponse && error.statusCode === 400 ? "expired" : "unavailable",
        ),
    );
  }

  return { token, details: details.asReadonly(), problem: problem.asReadonly() };
}
