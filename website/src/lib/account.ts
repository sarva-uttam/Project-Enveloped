// Account status. No sign-in provider has been selected or configured (an open owner decision), so accounts are
// reported as unavailable rather than imitated. Replace this module when a provider is approved.

export interface AccountStatus {
  available: boolean;
  /** Plain-language reason shown to visitors. */
  reason: string;
}

export const ACCOUNT: AccountStatus = {
  available: false,
  reason: 'Customer accounts are not available yet. Signing in will come in a later version of the website.',
};
