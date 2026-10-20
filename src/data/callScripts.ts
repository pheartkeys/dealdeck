export interface ScriptObjection {
  id: string;
  question: string;
  concern: string;
  rebuttal: string;
}

export const AGENT_OBJECTIONS: ScriptObjection[] = [
  {
    id: 'agent_pof',
    question: '“Show me your Proof of Funds before I present this to my seller.”',
    concern: 'The agent fears tying up an active listing with an uncapitalized wholesaler who cannot close.',
    rebuttal:
      '“I completely respect that. Our parent entity, WeThree, utilizes private institutional balance sheets and dedicated lines of credit to capitalize our acquisitions. Because this is structured creatively with private capital rather than an off-the-shelf Fannie Mae pre-approval letter, our banking verifications and escrow earnest money instructions are submitted alongside our formal purchase and sale agreement once preliminary terms are agreed upon. Let’s confirm whether the structure works for your seller on the non-binding LOI; once confirmed, our closing attorney and balance verifications will be delivered with the master contract.”',
  },
  {
    id: 'agent_assigning',
    question: '“Are you assigning this contract, or are you the end buyer?”',
    concern: 'Fear of a daisy-chain wholesale scam where an amateur walks away when they fail to reassign the deal.',
    rebuttal:
      '“I am the Acquisition Manager for WeThree. We execute contracts utilizing standard vesting language—WeThree LLC and/or assigns—specifically because our internal corporate entity, fund partnership, or designated credit sponsor takes ultimate title at the closing table. We are not unlicensed middlemen shopping paper on social media. Our earnest money is non-refundable following inspection, our debt facilities are established, and your full commission is wired directly through the title company.”',
  },
  {
    id: 'agent_commission_timing',
    question: '“My seller will not pay my commission out of their owner-finance proceeds.”',
    concern: 'The agent assumes their 3% or 6% commission will be delayed into 5-year installment payments.',
    rebuttal:
      '“Your commission is never delayed or deferred. We factor full retail agent commissions directly into our upfront cash acquisition budget. You are cut a full check at the title company on day one, exactly like a cash or conventional deal. Your client does not come out of pocket for your fee.”',
  },
  {
    id: 'agent_default_risk',
    question: '“What protects my client if your fund defaults in year two or three?”',
    concern: 'Fear that the investor collects cash flow, damages the asset, stops servicing payments, and forces a lengthy foreclosure.',
    rebuttal:
      '“Your seller maintains a recorded Deed of Trust or Mortgage against real property in a senior position. But more importantly, look at our structure: we front-load their payments upfront at closing using private debt. Your seller is not sitting by their mailbox hoping a monthly check clears. If our fund vanished tomorrow, your client keeps all the upfront cash, retains the paydown equity, and holds a secured legal lien allowing them to recover an improved property.”',
  },
];

export const OWNER_OBJECTIONS: ScriptObjection[] = [
  {
    id: 'owner_bank_loan',
    question: '“If you guys have good credit and private backing, why don’t you get a bank loan and cash me out?”',
    concern: 'The seller suspects traditional retail lenders rejected the buyer due to poor personal credit or insolvency.',
    rebuttal:
      '“Traditional banks are engineered for single homeowners taking out one loan every seven to ten years. Institutional commercial banks have strict portfolio caps on how many mortgages an investment fund can carry simultaneously, and their bureaucratic underwriting takes 60 days of red tape. By working directly with you on terms, we bypass commercial banking delays and redirect those institutional origination fees directly into an upfront cash payout in your pocket at closing.”',
  },
  {
    id: 'owner_needs_cash',
    question: '“I need all my cash right now to buy my next home.”',
    concern: 'The seller assumes owner financing means walking away from the closing table with zero liquidity.',
    rebuttal:
      '“That is precisely why standard seller finance pitches fail, and why we do not use them. We don’t ask you to wait 5 years to see liquidity. By pairing our private credit partners with your equity, we advance your down payment plus the first several years of payments in a single cash wire at closing. How much actual cash in hand do you require right now to secure your next property?”',
  },
  {
    id: 'owner_who_is_hkv',
    question: '“Who is WeThree? I’ve never heard of your company.”',
    concern: 'Skepticism regarding non-local buyers and fear of title/escrow fraud.',
    rebuttal:
      '“We are a regional real estate investment firm operating across Missouri, Texas, Oklahoma, Tennessee, and Florida, based out of Branson, MO. We don’t waste capital on billboards or television ads; we work directly with property owners and maintain an active portfolio of around 60 properties acquired through creative partnerships. Every transaction is closed through an insured, licensed title company or real estate attorney in your county, and we are happy to provide references from past title officers and sellers we have closed with.”',
  },
  {
    id: 'owner_taxes',
    question: '“What are the tax consequences of this? Won’t I get hit with massive capital gains?”',
    concern: 'Fear of a massive tax liability on paper equity they have not fully liquidated.',
    rebuttal:
      '“You should always confirm the exact numbers with your CPA, but an installment sale structure is typically far more advantageous than an outright cash sale. Under IRS Section 453 installment guidelines, you generally only recognize capital gains on the actual principal payments you receive within a given tax year, preventing you from being bumped into a higher federal income tax bracket by taking the entire sale price all at once.”',
  },
];

export interface QuestionnairePrompt {
  id: string;
  title: string;
  question: string;
  explainerForAgent: string;
  inputType: 'currency' | 'text' | 'choice';
  choices?: string[];
  placeholder: string;
}

export const QUESTIONNAIRE_STEPS: QuestionnairePrompt[] = [
  {
    id: 'underlying_debt',
    title: '1. Underlying Debt Payoff',
    question: 'What is the current remaining mortgage balance or payoff on the property?',
    explainerForAgent:
      'We need the exact payoff balance because our initial closing brings all-cash to pay off existing lender liens or wrap them lawfully.',
    inputType: 'currency',
    placeholder: 'e.g. $48,000 (or $0 if owned free & clear)',
  },
  {
    id: 'other_liens',
    title: '2. Other Liens or Encumbrances',
    question: 'Are there any secondary mortgages, HELOCs, tax liens, mechanic liens, or HOA balances against the title?',
    explainerForAgent:
      'All subordinate liens must be cleared at closing through our title company escrow to deliver clean, marketable title.',
    inputType: 'text',
    placeholder: 'e.g. None, free and clear second lien position',
  },
  {
    id: 'condition',
    title: '3. Physical Property Condition',
    question: 'What is the age and condition of major systems (roof, HVAC, plumbing, electrical, foundation)?',
    explainerForAgent:
      'We purchase 100% "AS IS, WHERE IS" without demanding seller repair credits, but our underwriting requires an accurate maintenance baseline.',
    inputType: 'text',
    placeholder: 'e.g. Roof 4 yrs old, HVAC original, kitchen remodeled 2019',
  },
  {
    id: 'occupancy',
    title: '4. Current Occupancy',
    question: 'Is the home currently vacant, owner-occupied, or tenant-occupied (lease terms)?',
    explainerForAgent:
      'WeThree can close with existing tenants in place or vacant; we need lease terms and security deposit ledger if occupied.',
    inputType: 'choice',
    choices: ['Vacant', 'Owner-Occupied', 'Tenant-Occupied (Month-to-Month)', 'Tenant-Occupied (Fixed Lease)'],
    placeholder: 'Select occupancy status',
  },
  {
    id: 'timeline',
    title: '5. Seller Timeline',
    question: 'What is the ideal closing date or timeline to hand over keys?',
    explainerForAgent:
      'Our standard escrow is 30 days following a 15-day due diligence period, but we can expedite or delay to match seller plans.',
    inputType: 'text',
    placeholder: 'e.g. Within 30 days, or by the end of next month',
  },
  {
    id: 'lowest_down_payment',
    title: '6. Minimum Down Payment Requirement',
    question: 'What is the minimum cash down payment the seller must walk away with at closing to make this a win?',
    explainerForAgent:
      'Our private credit lines advance the down payment in a lump sum cash wire at closing, bypassing conventional lender delays.',
    inputType: 'currency',
    placeholder: 'e.g. $40,000 (typically 10% to 15% of purchase price)',
  },
  {
    id: 'monthly_payment',
    title: '7. Monthly Payment Acceptance',
    question: 'What monthly principal/interest payment would the seller accept on the carried equity balance?',
    explainerForAgent:
      'In our upfront structure, monthly payments across the balloon duration can be compounded into upfront closing cash.',
    inputType: 'currency',
    placeholder: 'e.g. $1,500/month',
  },
  {
    id: 'carry_duration',
    title: '8. Carry Term / Balloon Horizon',
    question: 'How long is the seller comfortable carrying the balance before our fund executes a complete refinance or sale payout?',
    explainerForAgent:
      'Typical carry terms are 36 to 60 months (up to 10 years). The seller retains a recorded secured lien until paid in full.',
    inputType: 'choice',
    choices: ['36 Months (3 Years)', '60 Months (5 Years - Standard)', '84 Months (7 Years)', '120 Months (10 Years)'],
    placeholder: 'Select carry term',
  },
];

export const SECONDARY_OUTREACH_TEMPLATES = {
  email: {
    subject: 'WeThree — Creative acquisition inquiry for {address}',
    body: `Hello {contact_name},

My name is {acquisition_manager} with WeThree. I was reviewing the listing for {address} in {city}, {state}.

We are an institutional investment fund actively acquiring residential properties creatively across Missouri, Texas, Oklahoma, Tennessee, and Florida. We noted that the property has been on the market for {dom} days and may benefit from a non-traditional acquisition structure.

We specialize in structures where property owners receive substantial cash upfront at the closing table while carrying the remaining equity with strong legal security. For listing agents, all professional brokerage commissions are 100% protected and paid on our side on HUD-1 at closing.

If you or your client would be open to reviewing a polite, non-binding Letter of Intent outlining our purchase terms, please let me know. 

If this property is under contract or creative terms are not of interest, simply reply "opt out" and we will immediately remove this file from our queue.

Warm regards,

{acquisition_manager}
Acquisition Manager | WeThree LLC
Branson, Missouri | (417) 555-0100`,
  },
  sms: {
    body: `Hi {contact_name}, this is {acquisition_manager} with WeThree. I saw your listing on {address}. We buy properties creatively and can structure upfront cash with seller financing. Would you be open to reviewing a non-binding offer? (Reply STOP to opt out)`,
  },
};
