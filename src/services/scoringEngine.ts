import { PropertyListing, ScoreBreakdown } from '../types/deal';

const CORE_STATES = ['TX', 'OK', 'MO', 'TN', 'FL'];

export function calculateMatrixScore(listing: PropertyListing): ScoreBreakdown {
  const normalizedState = (listing.state || '').trim().toUpperCase();

  // 1. Market Dimension (0-2)
  let marketScore = 1;
  let marketReason = `${normalizedState} is an secondary/out-of-footprint market (1 pt).`;
  if (CORE_STATES.includes(normalizedState)) {
    marketScore = 2;
    marketReason = `${normalizedState} is one of WeThree's 5 core acquisition states (2 pts).`;
  }

  // 2. Listing Age Dimension (0-2)
  let ageScore = 0;
  let ageReason = `Listed under 30 days (${listing.dom} DOM) (0 pts).`;
  if (listing.isExpired || listing.dom >= 100) {
    ageScore = 2;
    ageReason = listing.isExpired
      ? `Expired MLS listing off-market — seller fatigue is high (2 pts).`
      : `High staleness: ${listing.dom} days on market (100+ DOM) (2 pts).`;
  } else if (listing.dom >= 30) {
    ageScore = 1;
    ageReason = `Moderately seasoned: ${listing.dom} days on market (30–99 DOM) (1 pt).`;
  }

  // 3. Equity Dimension (0-2)
  // Equity = (value minus debt, as a % of value)
  let equityScore = 1;
  let equityReason = 'Underlying debt is unknown; scored at neutral baseline (1 pt).';
  let equityPercent: number | null = null;

  const value = listing.estValue || listing.askingPrice || 0;
  if (listing.underlyingDebt !== null && value > 0) {
    const rawEquity = (value - listing.underlyingDebt) / value;
    equityPercent = Math.round(rawEquity * 100);

    if (rawEquity >= 0.70) {
      equityScore = 2;
      equityReason = `Strong equity position: ${equityPercent}% (${(value - listing.underlyingDebt).toLocaleString()} spread) (2 pts).`;
    } else if (rawEquity >= 0.50) {
      equityScore = 1;
      equityReason = `Moderate equity position: ${equityPercent}% (50–69% band) (1 pt).`;
    } else {
      equityScore = 0;
      equityReason = `Compressed equity position: ${equityPercent}% (under 50%) (0 pts).`;
    }
  }

  // 4. Terms Signal Dimension (0-2)
  let termsScore = 0;
  let termsReason = 'No creative or terms language detected in listing remarks (0 pts).';
  const remarksLower = (listing.listingRemarks || '').toLowerCase();
  const kwLower = listing.creativeKeywordsFound.map((k) => k.toLowerCase());

  const hasExplicitTerms =
    kwLower.length > 0 ||
    remarksLower.includes('owner financ') ||
    remarksLower.includes('seller financ') ||
    remarksLower.includes('seller terms') ||
    remarksLower.includes('owner will carry') ||
    remarksLower.includes('creative financ') ||
    remarksLower.includes('subject to') ||
    remarksLower.includes('lease option');

  const hasMotivatedLanguage =
    remarksLower.includes('motivated') ||
    remarksLower.includes('flexible') ||
    remarksLower.includes('must sell') ||
    remarksLower.includes('bring offer') ||
    remarksLower.includes('relocated') ||
    remarksLower.includes('as-is');

  if (hasExplicitTerms) {
    termsScore = 2;
    termsReason = `Listing explicitly advertises owner/seller financing or creative terms: "${listing.creativeKeywordsFound.join(', ') || 'Terms mentioned'}" (2 pts).`;
  } else if (hasMotivatedLanguage || listing.hasTermsSignal) {
    termsScore = 1;
    termsReason = 'Remarks show flexible or motivated seller signals (1 pt).';
  }

  // 5. Price Band Dimension (0-2)
  // $250k–$600k = 2; $100k–$249k = 1 (above $600k or commercial also = 1); under $100k = 0.
  let priceScore = 0;
  let priceReason = `Asking price ($${listing.askingPrice.toLocaleString()}) is under $100k — insufficient margin for a standard $35,000 fee (0 pts).`;

  if (listing.askingPrice >= 250000 && listing.askingPrice <= 600000) {
    priceScore = 2;
    priceReason = `Sweet spot price band: $${listing.askingPrice.toLocaleString()} ($250k–$600k) (2 pts).`;
  } else if (listing.askingPrice >= 100000) {
    priceScore = 1;
    priceReason = listing.askingPrice > 600000
      ? `High-ticket listing: $${listing.askingPrice.toLocaleString()} (above $600k / commercial) (1 pt).`
      : `Moderate price band: $${listing.askingPrice.toLocaleString()} ($100k–$249k) (1 pt).`;
  }

  const totalScore = marketScore + ageScore + equityScore + termsScore + priceScore;

  // HARD DISQUALIFIERS (stop and say why):
  // 1. Equity under 50% (when known)
  // 2. Property in Arkansas
  // 3. Listed under 30 days (expired listings are exempt)
  const disqualifiers: string[] = [];

  if (listing.underlyingDebt !== null && value > 0) {
    const rawEq = (value - listing.underlyingDebt) / value;
    if (rawEq < 0.50) {
      disqualifiers.push(
        `Equity is ${Math.round(rawEq * 100)}% (under 50%). Secondary private credit cannot fund upfront payouts when senior mortgage payoff absorbs the available spread.`
      );
    }
  }

  if (normalizedState === 'AR' || normalizedState === 'ARKANSAS') {
    disqualifiers.push(
      'Property is located in Arkansas. WeThree strictly avoids Arkansas due to prohibitive judicial mechanics and statutory restrictions.'
    );
  }

  if (listing.dom < 30 && !listing.isExpired) {
    disqualifiers.push(
      `Property has only been listed for ${listing.dom} days (under 30 DOM). Sellers and listing agents with fresh retail listings retain high retail optimism and will resist creative structures.`
    );
  }

  const isDisqualified = disqualifiers.length > 0;
  let tier: 'Tier 1' | 'Secondary' | 'Dead' = 'Dead';

  if (isDisqualified) {
    tier = 'Dead';
  } else if (totalScore >= 8) {
    tier = 'Tier 1';
  } else if (totalScore >= 5) {
    tier = 'Secondary';
  } else {
    tier = 'Dead';
  }

  return {
    marketScore,
    marketReason,
    ageScore,
    ageReason,
    equityScore,
    equityReason,
    equityPercent,
    termsScore,
    termsReason,
    priceScore,
    priceReason,
    totalScore,
    tier,
    disqualified: isDisqualified,
    disqualificationReason: isDisqualified ? disqualifiers.join(' | ') : undefined,
  };
}
