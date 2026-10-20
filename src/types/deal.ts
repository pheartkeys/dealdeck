/**
 * Data structures for WeThree Deal Desk
 */

export type MarketState = 'MO' | 'TX' | 'OK' | 'TN' | 'FL' | 'AR' | string;

export interface PropertyListing {
  address: string;
  city: string;
  state: MarketState;
  zip: string;
  propertyType: string;
  beds: number | null;
  baths: number | null;
  sqft: number | null;
  askingPrice: number;
  estValue: number;
  dom: number;
  isExpired: boolean;
  listingRemarks: string;
  creativeKeywordsFound: string[];
  hasTermsSignal: boolean;
  listingAgent: {
    name: string;
    phone: string;
    email: string;
    brokerage?: string;
  } | null;
  contactRole: 'Agent' | 'Owner';
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  underlyingDebt: number | null; // null represents "unknown"
  unknownFactsToAsk: string[];
  sourceUrl: string;
}

export interface ScoreBreakdown {
  marketScore: number; // 0-2 (TX, OK, MO, TN, FL = 2; others = 1)
  marketReason: string;
  ageScore: number;    // 0-2 (expired or 100+ DOM = 2; 30-99 = 1; <30 = 0)
  ageReason: string;
  equityScore: number; // 0-2 (70%+ = 2; 50-69% = 1; <50% = 0; unknown = 1)
  equityReason: string;
  equityPercent: number | null;
  termsScore: number;  // 0-2 (mentions terms = 2; flexible = 1; none = 0)
  termsReason: string;
  priceScore: number;  // 0-2 ($250k-$600k = 2; $100k-$249k or >$600k = 1; <$100k = 0)
  priceReason: string;
  totalScore: number;  // 0-10
  tier: 'Tier 1' | 'Secondary' | 'Dead';
  disqualified: boolean;
  disqualificationReason?: string;
}

export interface PipelineRecord {
  leadId: string; // LD-###
  dateQueued: string;
  address: string;
  marketState: string;
  leadChannel: 'Expired (NX Leads)' | 'On-Market Terms (Zillow)' | 'FSBO' | 'Direct';
  contactRole: 'Owner' | 'Agent';
  contactName: string;
  phone: string;
  email: string;
  askingPrice: number;
  estValue: number;
  estDebtPayoff: number | null; // null = unknown
  equityPercent: string;
  dom: number;
  matrixScore: number;
  tier: 'Tier 1' | 'Secondary' | 'Dead';
  pipelineStage: 'Queued' | 'Call 1 done' | 'Call 2 pitched' | 'LOI out' | 'LOI signed' | 'Dead';
  callback: string;
  notes: string;
}

export interface Call1Data {
  factFindingCompleted: boolean;
  sellerWhySold: string;
  conditionNotes: string;
  discoveredDebt: number | null;
  baselineDownPayment: number;
  baselineMonthlyPayment: number;
  baselineBalloonYears: number;
  callbackDate: string;
  callbackTime: string;
  agentCommissionProtected: boolean;
  objectionsHandled: string[];
}

export interface QuestionnaireAnswer {
  questionId: string;
  question: string;
  explainerForAgent?: string;
  answer: string;
}

export type CreativeStructure =
  | 'Seller Carry'
  | 'Subject-To'
  | 'Hybrid Wrap'
  | 'Morby Method'
  | 'Novation'
  | 'Cash / DSCR'
  | 'Cash Offer';

export interface StackData {
  structure: CreativeStructure;
  purchasePrice: number;
  underlyingDebtPayoff: number; // 0 if free & clear
  dscrLtvPercent: number; // typically 70-80%
  dscrLoanAmount: number;
  sellerDownPayment: number;
  carriedPrincipal: number; // price - underlying debt - down payment
  interestRate: number; // %
  monthlyPayment: number;
  balloonMonths: number; // typically 36 to 60 or 120
  upfrontToSeller: number; // down payment + (monthly * balloon) in precedent model
  warnings: string[];

  // SubTo / Subject-To Parameters
  existingInterestRate?: number;
  existingMonthlyPITI?: number;
  reinstatementArrears?: number;
  subtoCashToSeller?: number;

  // Seller Financing / Carryback Options
  sellerCarryNoteType?: 'amortized' | 'interest_only' | 'principal_only';

  // Wraparound Mortgage Parameters
  wrapBuyerSalePrice?: number;
  wrapBuyerDownPayment?: number;
  wrapBuyerInterestRate?: number;
  wrapBuyerMonthlyPayment?: number;

  // Morby Method (Entry Fee Mezzanine & Gap Syndication)
  gapFundingAmount?: number;
  gapFundingInterestRate?: number;
  gapFundingEquityShare?: number;
  entryFeeSyndication?: number;

  // Novation Agreement Parameters
  novationRetailARV?: number;
  novationRenovationBudget?: number;
  novationAssignmentFee?: number;
  novationGuaranteedSellerNet?: number;

  // General Underwriting Parameters
  grossMonthlyRent?: number;
  operatingExpensePercent?: number;
}

export interface Call2Data {
  precedentPitched: boolean;
  scarcityPresented: boolean;
  loiAgreed: boolean;
  secondaryEmailSubject: string;
  secondaryEmailBody: string;
  secondarySmsBody: string;
}

export interface StickyNote {
  id: string;
  text: string;
  createdAt: string;
  color: 'amber' | 'emerald' | 'sky' | 'rose' | 'violet';
  isPinned?: boolean;
}

export interface LoiData {
  buyerName: string; // "WeThree LLC and/or assigns"
  propertyAddress: string;
  purchasePrice: number;
  financingStructure: string;
  downPayment: number;
  carriedAmount: number;
  monthlyPayment: number;
  interestRate: number;
  balloonMonths: number;
  dueDiligenceDays: number; // 15
  closeOfEscrowDays: number; // 30
  signatoryGaryOrPete: string; // "Gary or Pete (WeThree Principal)"
  isNonBinding: boolean;
}

export interface TcHandoffData {
  projectedFeeTotal: number; // $35,000
  teamShare: number; // 25% -> $8,750
  hkvShare: number; // 75% -> $26,250
  tcEmailRecipient: string;
  emailSubject: string;
  emailBody: string;
}

export interface DispositionListing {
  headline: string;
  marketLocation: string;
  negotiatedPrice: number;
  downPaymentInPlace: number;
  sellerCarryAmount: number;
  monthlyPayment: number;
  interestRate: number;
  balloonYears: number;
  existingCapitalStack: string;
  dealHighlights: string[];
  claimInstructions: string;
}

export interface StageTransitionLog {
  id: string;
  fromStage: number | null; // null if initial ingestion
  toStage: number;
  timestamp: string; // ISO string
  userId: string; // user email or identifier
  userName: string; // display name
  userRole?: string; // e.g. "Acquisition Manager", "Underwriter"
  action: string;
  durationInPrevStageDays?: number;
  notes?: string;
}

export interface AgentIntakeMetadata {
  sourceAgentName: string; // e.g. "Vapi Outbound Qualifier v2", "Zillow Terms Scraper"
  sourceAgentType: 'voice_ai' | 'scraper_bot' | 'crm_webhook' | 'mcp_agent';
  ingestedAt: string;
  confidenceScore: number; // 0-100
  transcriptSummary?: string;
  rawTranscript?: string;
  extractedSignals: string[];
  recommendedStructure?: CreativeStructure;
  sellerWhySold?: string;
  conditionNotes?: string;
}

export interface InboundAgentLead {
  id: string;
  ingestedAt: string;
  status: 'unread' | 'claimed' | 'dismissed';
  listing: PropertyListing;
  agentMetadata: AgentIntakeMetadata;
  matrixScore: number;
  tier: 'Tier 1' | 'Secondary' | 'Dead';
  disqualified: boolean;
  disqualificationReason?: string;
}

export interface FullDealSession {
  id: string;
  createdAt: string;
  currentStage: number; // 1 to 11
  maxStageReached: number;
  stageEnteredAt: Record<number, string>; // ISO date string per stage
  stageDurationsDays: Record<number, number>; // Duration in days per stage
  stageTransitions: StageTransitionLog[];
  stickyNotes: StickyNote[];
  isHalted: boolean;
  haltReason: string | null;
  listing: PropertyListing;
  scoring: ScoreBreakdown;
  pipelineRecord: PipelineRecord;
  call1: Call1Data;
  questionnaire: QuestionnaireAnswer[];
  stack: StackData;
  call2: Call2Data;
  loi: LoiData;
  tcHandoff: TcHandoffData;
  disposition: DispositionListing;
  agentMetadata?: AgentIntakeMetadata;
}


