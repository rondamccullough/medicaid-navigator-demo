// Public, non-secret configuration for the FQHC onboarding pages.
// Set these values after creating the free Tally form and Stripe pricing table.
// Never put Stripe secret keys, webhook secrets, or Google credentials in this file.
window.RMN_FQHC_CONFIG = {
  tallyFormUrl: "", // Example: https://tally.so/r/AbCd12
  stripePricingTableId: "", // Public Stripe pricing table ID
  stripePublishableKey: "", // pk_live_... or pk_test_... (never sk_live_...)
  activationConfirmedUrl: "https://app.radiantmotivenavigator.com/fqhc/activation-confirmed/"
};
