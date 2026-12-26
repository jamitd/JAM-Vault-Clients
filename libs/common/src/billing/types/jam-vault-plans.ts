/** The path of the public page in the web vault that lists and compares the plans. */
export const PLANS_ROUTE = "plans";

/** The address that businesses contact to buy JAM Vault. */
export const SALES_EMAIL = "support@jamitd.co.uk";

/** JAM Vault's prices, in pounds sterling. */
export const JamVaultPrices = {
  individual: { annual: 11.99 },
  family: { annual: 29.99, includedPeople: 6, maxPeople: 10, extraPersonAnnual: 6 },
  business: { monthlyPerUser: 2.99, annualPerUser: 32.89 },
} as const;

export type PersonalPlan = "individual" | "family";

/**
 * Where each personal plan is bought. A plan without an address isn't on sale yet, and its button says so.
 * Set these when the payment pages exist.
 */
export const PlanCheckoutUrls: Readonly<Record<PersonalPlan, string | undefined>> = {
  individual: undefined,
  family: undefined,
};
