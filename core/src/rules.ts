/** Browser-safe access to the clinic rules. The app configures this once at startup. */

export interface ClinicRules {
  clinic: { nameAr: string; nameEn: string; productName: string };
  timezone: string;
  currency: string;
  demoDay: string;
  consultFees: { newVisit: number; followUp: number; online: number };
  permissions: Record<string, string[]>;
  money: { seeVisitPrice: string[]; seeAccounts: string[]; seeReports: string[] };
  themes: { id: string; nameAr: string; dark: boolean }[];
}

let current: ClinicRules | null = null;

/** Called once per surface (and once per test file) with shared/rules.json. */
export function configure(config: { rules: ClinicRules }): void {
  current = config.rules;
}

export function rules(): ClinicRules {
  if (!current) {
    throw new Error("core is not configured — call configure({ rules }) with shared/rules.json");
  }
  return current;
}
