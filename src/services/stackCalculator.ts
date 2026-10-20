import { StackData, PropertyListing } from '../types/deal';

export function calculateCapitalStack(
  listing: PropertyListing,
  userOverrides?: Partial<StackData>
): StackData {
  const purchasePrice = userOverrides?.purchasePrice ?? (listing.askingPrice || 400000);
  const underlyingDebtPayoff = userOverrides?.underlyingDebtPayoff ?? (listing.underlyingDebt || 0);

  // Structure: 'Seller Carry' (most deals), 'Subject-To' (about 1 in 5), or 'Hybrid Wrap'
  const structure = userOverrides?.structure ?? (underlyingDebtPayoff > 0 && Math.random() < 0.2 ? 'Subject-To' : 'Seller Carry');

  // DSCR rental loan at 70-80% loan-to-value funds seller down payment & pays off debt if refinancing
  const dscrLtvPercent = userOverrides?.dscrLtvPercent ?? 75; // default 75%
  const dscrLoanAmount = Math.round(purchasePrice * (dscrLtvPercent / 100));

  // Default down payment: 10% of purchase price if not provided
  const defaultDown = Math.round(purchasePrice * 0.10);
  const sellerDownPayment = userOverrides?.sellerDownPayment ?? defaultDown;

  // Carried principal = price - Underlying Debt - down payment
  const carriedPrincipal = Math.max(0, purchasePrice - underlyingDebtPayoff - sellerDownPayment);

  // Interest rate: default 4.5% if seller carry, or 0% / custom
  const interestRate = userOverrides?.interestRate ?? (structure === 'Subject-To' ? 3.5 : 4.5);

  // Monthly payment: default approx 0.45% - 0.5% of carried balance or precedent ratio
  const defaultMonthly = carriedPrincipal > 0
    ? Math.round((carriedPrincipal * (interestRate / 100)) / 12) + Math.round(carriedPrincipal * 0.001)
    : 1500;
  const monthlyPayment = userOverrides?.monthlyPayment ?? (defaultMonthly > 0 ? defaultMonthly : 1500);

  // Balloon months: default 60 months (5 years)
  const balloonMonths = userOverrides?.balloonMonths ?? 60;

  // Upfront capital calculation (Precedent Deal Formula):
  // Upfront to Seller = Down Payment + (Monthly Payment * Balloon Months)
  // In the precedent: $40,000 down + (60 * $1,500 = $90,000) = $130,000 upfront cash wire
  const upfrontToSeller = sellerDownPayment + (monthlyPayment * balloonMonths);

  // Warnings calculation: Warn (don't block) when a number looks off
  const warnings: string[] = [];

  // 1. Down payment larger than DSCR net proceeds
  const dscrSurplusForDownPayment = dscrLoanAmount - underlyingDebtPayoff;
  if (sellerDownPayment > dscrSurplusForDownPayment) {
    warnings.push(
      `Down payment ($${sellerDownPayment.toLocaleString()}) exceeds available DSCR loan capacity after debt payoff ($${dscrSurplusForDownPayment.toLocaleString()}). Secondary private credit facility or gap partner needed to bridge the $${(sellerDownPayment - dscrSurplusForDownPayment).toLocaleString()} delta.`
    );
  }

  // 2. Underlying debt higher than DSCR max loan
  if (underlyingDebtPayoff > dscrLoanAmount) {
    warnings.push(
      `Underlying debt payoff ($${underlyingDebtPayoff.toLocaleString()}) exceeds the 1st lien DSCR loan amount ($${dscrLoanAmount.toLocaleString()} at ${dscrLtvPercent}% LTV). Consider a Subject-To structure leaving the low-interest senior note in place rather than refinancing.`
    );
  }

  // 3. Negative carried principal check
  if (purchasePrice - underlyingDebtPayoff - sellerDownPayment < 0) {
    warnings.push(
      `Underlying debt plus down payment ($${(underlyingDebtPayoff + sellerDownPayment).toLocaleString()}) exceeds the total purchase price ($${purchasePrice.toLocaleString()}). Check underlying payoff balance.`
    );
  }

  // 4. Low monthly debt coverage
  if (monthlyPayment < 500 && carriedPrincipal > 100000) {
    warnings.push(
      `Monthly payment ($${monthlyPayment.toLocaleString()}) is unusually low relative to carried principal ($${carriedPrincipal.toLocaleString()}). Verify if seller expects principal amortization or interest-only.`
    );
  }

  // 5. Balloon maturity
  if (balloonMonths > 120) {
    warnings.push(
      `Balloon maturity (${Math.round(balloonMonths / 12)} years) exceeds standard 10-year investment horizon. Ensure fund portfolio exit aligns with long-dated maturity.`
    );
  }

  // Initialize Creative Financing fields with smart defaults if not provided
  const existingInterestRate = userOverrides?.existingInterestRate ?? (listing.underlyingDebt ? 3.75 : 0);
  const existingMonthlyPITI = userOverrides?.existingMonthlyPITI ?? (
    underlyingDebtPayoff > 0
      ? Math.round((underlyingDebtPayoff * 0.005) + (purchasePrice * 0.002))
      : 0
  );
  const reinstatementArrears = userOverrides?.reinstatementArrears ?? (listing.isExpired ? 4500 : 0);
  const subtoCashToSeller = userOverrides?.subtoCashToSeller ?? Math.round(purchasePrice * 0.05);

  const sellerCarryNoteType = userOverrides?.sellerCarryNoteType ?? 'interest_only';

  const wrapBuyerSalePrice = userOverrides?.wrapBuyerSalePrice ?? Math.round(purchasePrice * 1.15);
  const wrapBuyerDownPayment = userOverrides?.wrapBuyerDownPayment ?? Math.round(wrapBuyerSalePrice * 0.12);
  const wrapBuyerInterestRate = userOverrides?.wrapBuyerInterestRate ?? 8.75;
  const wrapBuyerMonthlyPayment = userOverrides?.wrapBuyerMonthlyPayment ?? Math.round((wrapBuyerSalePrice - wrapBuyerDownPayment) * (wrapBuyerInterestRate / 100 / 12) + 150);

  const gapFundingAmount = userOverrides?.gapFundingAmount ?? Math.max(10000, sellerDownPayment + reinstatementArrears);
  const gapFundingInterestRate = userOverrides?.gapFundingInterestRate ?? 10.0;
  const gapFundingEquityShare = userOverrides?.gapFundingEquityShare ?? 30; // 30% equity share to gap partner
  const entryFeeSyndication = userOverrides?.entryFeeSyndication ?? gapFundingAmount;

  const novationRetailARV = userOverrides?.novationRetailARV ?? Math.round(listing.estValue || purchasePrice * 1.25);
  const novationRenovationBudget = userOverrides?.novationRenovationBudget ?? 15000;
  const novationAssignmentFee = userOverrides?.novationAssignmentFee ?? 35000;
  const novationGuaranteedSellerNet = userOverrides?.novationGuaranteedSellerNet ?? Math.round(purchasePrice * 0.95);

  const grossMonthlyRent = userOverrides?.grossMonthlyRent ?? Math.round(purchasePrice * 0.0085);
  const operatingExpensePercent = userOverrides?.operatingExpensePercent ?? 30;

  return {
    structure,
    purchasePrice,
    underlyingDebtPayoff,
    dscrLtvPercent,
    dscrLoanAmount,
    sellerDownPayment,
    carriedPrincipal,
    interestRate,
    monthlyPayment,
    balloonMonths,
    upfrontToSeller,
    warnings,
    existingInterestRate,
    existingMonthlyPITI,
    reinstatementArrears,
    subtoCashToSeller,
    sellerCarryNoteType,
    wrapBuyerSalePrice,
    wrapBuyerDownPayment,
    wrapBuyerInterestRate,
    wrapBuyerMonthlyPayment,
    gapFundingAmount,
    gapFundingInterestRate,
    gapFundingEquityShare,
    entryFeeSyndication,
    novationRetailARV,
    novationRenovationBudget,
    novationAssignmentFee,
    novationGuaranteedSellerNet,
    grossMonthlyRent,
    operatingExpensePercent,
  };
}
