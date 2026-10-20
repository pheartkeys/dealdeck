import React, { useState, useEffect } from 'react';
import { PropertyListing, StackData, CreativeStructure } from '../types/deal';
import {
  Layers,
  AlertTriangle,
  ArrowRight,
  DollarSign,
  Calculator,
  CheckCircle2,
  TrendingUp,
  Sparkles,
  Percent,
  Sliders,
  RefreshCw,
  BarChart2,
  ShieldCheck,
  FileText,
  Briefcase,
  HelpCircle,
  Zap,
  CheckSquare,
  Square,
  Check,
  ArrowUpRight,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar,
  ReferenceLine,
  Cell,
  Legend,
} from 'recharts';

interface Stage7StackProps {
  listing: PropertyListing;
  stack: StackData;
  onUpdateStack: (overrides: Partial<StackData>) => void;
  onProceedToNext: () => void;
}

const CREATIVE_MODES: Array<{
  id: CreativeStructure;
  label: string;
  tag: string;
  desc: string;
}> = [
  {
    id: 'Cash Offer',
    label: 'Cash Offer',
    tag: 'All-Cash Baseline',
    desc: 'Unlevered all-cash acquisition with $0 debt service and pure NOI return.',
  },
  {
    id: 'Seller Carry',
    label: 'Seller Carryback',
    tag: 'Precedent Model',
    desc: 'Seller finances remaining equity balance via junior or senior promissory note.',
  },
  {
    id: 'Subject-To',
    label: 'Subject-To (SubTo)',
    tag: 'Debt Takeover',
    desc: 'Take over existing low-rate senior mortgage in place without bank qualifying.',
  },
  {
    id: 'Hybrid Wrap',
    label: 'Wraparound Mortgage',
    tag: 'Spread Arbitrage',
    desc: 'Wrap underlying loan and resell to end-buyer at higher price & interest rate.',
  },
  {
    id: 'Morby Method',
    label: 'Morby Method',
    tag: '$0 Out-of-Pocket',
    desc: 'SubTo + Gap private money lender funding entry fee with equity/yield split.',
  },
  {
    id: 'Novation',
    label: 'Novation Agreement',
    tag: 'Retail Spread',
    desc: 'Guarantee seller net walkaway, renovate lightly, and novate buyer at retail ARV.',
  },
  {
    id: 'Cash / DSCR',
    label: 'Conventional / DSCR',
    tag: 'Bank Benchmark',
    desc: 'Standard commercial rental debt at 7.5% bank rate for baseline comparison.',
  },
];

export const Stage7Stack: React.FC<Stage7StackProps> = ({
  listing,
  stack,
  onUpdateStack,
  onProceedToNext,
}) => {
  const activeMode: CreativeStructure = stack.structure || 'Seller Carry';

  // Base Financial Values
  const price = stack.purchasePrice || listing.askingPrice || 400000;
  const underlyingDebt = stack.underlyingDebtPayoff || listing.underlyingDebt || 0;
  const downPayment = stack.sellerDownPayment || Math.round(price * 0.10);
  const carriedBalance = stack.carriedPrincipal;
  const interestRate = stack.interestRate;
  const balloonMonths = stack.balloonMonths || 60;
  const monthlyPayment = stack.monthlyPayment || 1500;

  // Extended Creative Model State
  const [subtoArrears, setSubtoArrears] = useState<number>(stack.reinstatementArrears || 4500);
  const [subtoCashSeller, setSubtoCashSeller] = useState<number>(stack.subtoCashToSeller || 20000);
  const [existingRate, setExistingRate] = useState<number>(stack.existingInterestRate || 3.5);
  const [existingPiti, setExistingPiti] = useState<number>(stack.existingMonthlyPITI || 1450);

  const [wrapSalePrice, setWrapSalePrice] = useState<number>(stack.wrapBuyerSalePrice || Math.round(price * 1.15));
  const [wrapDown, setWrapDown] = useState<number>(stack.wrapBuyerDownPayment || Math.round(price * 0.12));
  const [wrapRate, setWrapRate] = useState<number>(stack.wrapBuyerInterestRate || 8.75);

  const [gapAmount, setGapAmount] = useState<number>(stack.gapFundingAmount || Math.round(downPayment + subtoArrears));
  const [gapRate, setGapRate] = useState<number>(stack.gapFundingInterestRate || 10.0);
  const [gapEquityShare, setGapEquityShare] = useState<number>(stack.gapFundingEquityShare || 35);

  const [novArv, setNovArv] = useState<number>(stack.novationRetailARV || Math.round(listing.estValue || price * 1.25));
  const [novRehab, setNovRehab] = useState<number>(stack.novationRenovationBudget || 15000);
  const [novGuaranteedNet, setNovGuaranteedNet] = useState<number>(stack.novationGuaranteedSellerNet || Math.round(price * 0.95));

  // Dynamic Rent & OpEx for Cashflow / ROI Modeling
  const [monthlyRent, setMonthlyRent] = useState<number>(stack.grossMonthlyRent || Math.round(price * 0.0085));
  const [opexPercent, setOpexPercent] = useState<number>(stack.operatingExpensePercent || 30);
  const [chartView, setChartView] = useState<'compare' | 'sensitivity' | 'wealth' | 'waterfall'>('compare');
  const [compareMetric, setCompareMetric] = useState<'coc' | 'cashflow' | 'entry' | 'roi5'>('coc');
  const [waterfallScenario, setWaterfallScenario] = useState<string>(activeMode);
  const [selectedScenarios, setSelectedScenarios] = useState<string[]>([
    'Cash Offer',
    'Seller Carry',
    'Subject-To',
    'Hybrid Wrap',
  ]);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  // Synchronize when parent stack changes
  useEffect(() => {
    if (stack.purchasePrice) {
      // keep consistent
    }
  }, [stack.purchasePrice]);

  // Derived Structure-Specific Calculations
  let structureEntryFee = downPayment;
  let structureTotalDebt = carriedBalance;
  let structureMonthlyDebtService = monthlyPayment;
  let structureGrossRevenue = monthlyRent;
  let structureNetMonthlyCashflow = 0;
  let structureCashOnCash = 0;
  let structureDescription = '';

  const monthlyGrossRent = monthlyRent;
  const monthlyOpex = Math.round(monthlyGrossRent * (opexPercent / 100));
  const monthlyNOI = monthlyGrossRent - monthlyOpex;

  if (activeMode === 'Seller Carry') {
    structureEntryFee = downPayment;
    structureTotalDebt = carriedBalance;
    structureMonthlyDebtService = monthlyPayment;
    structureNetMonthlyCashflow = monthlyNOI - structureMonthlyDebtService;
    structureCashOnCash = structureEntryFee > 0
      ? Number(((structureNetMonthlyCashflow * 12 / structureEntryFee) * 100).toFixed(1))
      : 0;
    structureDescription = `Seller carries $${carriedBalance.toLocaleString()} at ${interestRate}% for ${balloonMonths} months. Down payment: $${downPayment.toLocaleString()}.`;
  } else if (activeMode === 'Subject-To') {
    structureEntryFee = subtoCashSeller + subtoArrears + 3500; // closing costs
    structureTotalDebt = underlyingDebt;
    structureMonthlyDebtService = existingPiti;
    structureNetMonthlyCashflow = monthlyNOI - structureMonthlyDebtService;
    structureCashOnCash = structureEntryFee > 0
      ? Number(((structureNetMonthlyCashflow * 12 / structureEntryFee) * 100).toFixed(1))
      : 0;
    structureDescription = `Take over underlying senior debt of $${underlyingDebt.toLocaleString()} at ${existingRate}% ($${existingPiti.toLocaleString()}/mo). Seller cash: $${subtoCashSeller.toLocaleString()}.`;
  } else if (activeMode === 'Hybrid Wrap') {
    const wrapNoteBalance = wrapSalePrice - wrapDown;
    const wrapIncomingPayment = Math.round((wrapNoteBalance * (wrapRate / 100 / 12)) + (wrapNoteBalance * 0.001));
    structureGrossRevenue = wrapIncomingPayment;
    structureMonthlyDebtService = underlyingDebt > 0 ? existingPiti : monthlyPayment;
    structureNetMonthlyCashflow = wrapIncomingPayment - structureMonthlyDebtService;
    structureEntryFee = Math.max(0, downPayment - wrapDown);
    structureCashOnCash = structureEntryFee > 0
      ? Number(((structureNetMonthlyCashflow * 12 / structureEntryFee) * 100).toFixed(1))
      : 99.9;
    structureDescription = `Wrap underlying loan. Resell to end-buyer for $${wrapSalePrice.toLocaleString()} at ${wrapRate}%. Monthly spread: +$${structureNetMonthlyCashflow.toLocaleString()}/mo.`;
  } else if (activeMode === 'Morby Method') {
    const gapMonthlyCost = Math.round(gapAmount * (gapRate / 100 / 12));
    structureMonthlyDebtService = existingPiti + gapMonthlyCost;
    const totalNetCashflow = monthlyNOI - structureMonthlyDebtService;
    structureNetMonthlyCashflow = Math.round(totalNetCashflow * ((100 - gapEquityShare) / 100));
    // Operator out of pocket cash is reduced to near $0
    const outOfPocket = Math.max(1000, (subtoCashSeller + subtoArrears + 3500) - gapAmount);
    structureEntryFee = outOfPocket;
    structureCashOnCash = outOfPocket > 0
      ? Number(((structureNetMonthlyCashflow * 12 / outOfPocket) * 100).toFixed(1))
      : 120.0;
    structureDescription = `SubTo with gap partner funding $${gapAmount.toLocaleString()} at ${gapRate}% + ${gapEquityShare}% equity. Operator out-of-pocket cash: $${outOfPocket.toLocaleString()}.`;
  } else if (activeMode === 'Novation') {
    const projectedNetGross = novArv - novGuaranteedNet - novRehab - (novArv * 0.06); // closing/agent fees
    structureEntryFee = novRehab + 2500; // cleaning/escrow
    structureTotalDebt = 0;
    structureMonthlyDebtService = 0;
    structureNetMonthlyCashflow = 0;
    structureCashOnCash = Number(((projectedNetGross / structureEntryFee) * 100).toFixed(1));
    structureDescription = `Guaranteed seller net: $${novGuaranteedNet.toLocaleString()}. Retail ARV: $${novArv.toLocaleString()}. Net wholesale fee: ~$${projectedNetGross.toLocaleString()}.`;
  } else if (activeMode === 'Cash Offer') {
    structureEntryFee = price + Math.round(price * 0.02);
    structureTotalDebt = 0;
    structureMonthlyDebtService = 0;
    structureNetMonthlyCashflow = monthlyNOI;
    structureCashOnCash = structureEntryFee > 0
      ? Number(((structureNetMonthlyCashflow * 12 / structureEntryFee) * 100).toFixed(1))
      : 0;
    structureDescription = `100% All-Cash purchase offer of $${price.toLocaleString()} with $0 debt service. Pure NOI return of $${monthlyNOI.toLocaleString()}/mo.`;
  } else {
    // Conventional / DSCR
    const dscrLoan = Math.round(price * 0.75);
    const dscrMonthly = Math.round((dscrLoan * (7.5 / 100 / 12)) + (dscrLoan * 0.0015));
    structureEntryFee = price - dscrLoan;
    structureTotalDebt = dscrLoan;
    structureMonthlyDebtService = dscrMonthly;
    structureNetMonthlyCashflow = monthlyNOI - dscrMonthly;
    structureCashOnCash = structureEntryFee > 0
      ? Number(((structureNetMonthlyCashflow * 12 / structureEntryFee) * 100).toFixed(1))
      : 0;
    structureDescription = `Traditional 75% DSCR commercial loan ($${dscrLoan.toLocaleString()}) at 7.5% interest rate.`;
  }

  // Precedent Upfront Total calculation
  const upfrontPayoutToSeller = downPayment + (monthlyPayment * balloonMonths);

  // Full Multi-Scenario Underwriting Library for Real-Time Comparison
  const scenariosList = [
    {
      id: 'Cash Offer',
      name: 'Cash Offer (All-Cash)',
      shortName: 'Cash Offer',
      tag: '0% Debt',
      color: '#38BDF8', // sky-400
      entryFee: price + Math.round(price * 0.02),
      totalDebt: 0,
      monthlyDebtService: 0,
      monthlyNetCashflow: monthlyNOI,
      annualCashflow: monthlyNOI * 12,
      cashOnCash: Number(((monthlyNOI * 12 / (price + Math.round(price * 0.02))) * 100).toFixed(1)),
      fiveYearWealth: Math.round(monthlyNOI * 60 + (price * 0.15)),
      fiveYearRoi: Number((((monthlyNOI * 60 + (price * 0.15)) / (price + Math.round(price * 0.02))) * 100).toFixed(1)),
      desc: '100% unlevered all-cash purchase ($0 debt service, pure NOI yield).',
      badge: 'Unlevered Baseline',
    },
    {
      id: 'Seller Carry',
      name: 'Seller Carryback',
      shortName: 'Seller Carry',
      tag: 'Precedent Model',
      color: '#10B981', // emerald-500
      entryFee: downPayment,
      totalDebt: carriedBalance,
      monthlyDebtService: monthlyPayment,
      monthlyNetCashflow: monthlyNOI - monthlyPayment,
      annualCashflow: (monthlyNOI - monthlyPayment) * 12,
      cashOnCash: downPayment > 0 ? Number(((((monthlyNOI - monthlyPayment) * 12) / downPayment) * 100).toFixed(1)) : 0,
      fiveYearWealth: Math.round((monthlyNOI - monthlyPayment) * 60 + (price * 0.15) + (carriedBalance * 0.08)),
      fiveYearRoi: downPayment > 0 ? Number((((((monthlyNOI - monthlyPayment) * 60 + (price * 0.15)) / downPayment)) * 100).toFixed(1)) : 0,
      desc: `$${carriedBalance.toLocaleString()} carried @ ${interestRate}%, $${monthlyPayment.toLocaleString()}/mo, ${balloonMonths}mo balloon.`,
      badge: 'Precedent 18.5%',
    },
    {
      id: 'Subject-To',
      name: 'Subject-To (SubTo)',
      shortName: 'Subject-To',
      tag: 'Debt Takeover',
      color: '#F59E0B', // amber-500
      entryFee: subtoCashSeller + subtoArrears + 3500,
      totalDebt: underlyingDebt > 0 ? underlyingDebt : Math.round(price * 0.65),
      monthlyDebtService: existingPiti,
      monthlyNetCashflow: monthlyNOI - existingPiti,
      annualCashflow: (monthlyNOI - existingPiti) * 12,
      cashOnCash: (subtoCashSeller + subtoArrears + 3500) > 0 ? Number(((((monthlyNOI - existingPiti) * 12) / (subtoCashSeller + subtoArrears + 3500)) * 100).toFixed(1)) : 0,
      fiveYearWealth: Math.round((monthlyNOI - existingPiti) * 60 + (price * 0.15) + ((underlyingDebt || price * 0.65) * 0.12)),
      fiveYearRoi: (subtoCashSeller + subtoArrears + 3500) > 0 ? Number((((((monthlyNOI - existingPiti) * 60 + (price * 0.15)) / (subtoCashSeller + subtoArrears + 3500))) * 100).toFixed(1)) : 0,
      desc: `Take over senior loan @ ${existingRate}% ($${existingPiti.toLocaleString()}/mo). Seller cash: $${subtoCashSeller.toLocaleString()}.`,
      badge: 'Low-Rate Debt',
    },
    {
      id: 'Hybrid Wrap',
      name: 'Wraparound Mortgage',
      shortName: 'Hybrid Wrap',
      tag: 'Spread Arbitrage',
      color: '#A855F7', // purple-500
      entryFee: Math.max(1000, downPayment - wrapDown),
      totalDebt: wrapSalePrice - wrapDown,
      monthlyDebtService: underlyingDebt > 0 ? existingPiti : monthlyPayment,
      monthlyNetCashflow: Math.round((wrapSalePrice - wrapDown) * (wrapRate / 100 / 12)) - (underlyingDebt > 0 ? existingPiti : monthlyPayment),
      annualCashflow: (Math.round((wrapSalePrice - wrapDown) * (wrapRate / 100 / 12)) - (underlyingDebt > 0 ? existingPiti : monthlyPayment)) * 12,
      cashOnCash: Math.max(1000, downPayment - wrapDown) > 0
        ? Number(((((Math.round((wrapSalePrice - wrapDown) * (wrapRate / 100 / 12)) - (underlyingDebt > 0 ? existingPiti : monthlyPayment)) * 12) / Math.max(1000, downPayment - wrapDown)) * 100).toFixed(1))
        : 99.9,
      fiveYearWealth: Math.round((Math.round((wrapSalePrice - wrapDown) * (wrapRate / 100 / 12)) - (underlyingDebt > 0 ? existingPiti : monthlyPayment)) * 60 + (wrapSalePrice - price)),
      fiveYearRoi: Math.max(1000, downPayment - wrapDown) > 0
        ? Number((((((Math.round((wrapSalePrice - wrapDown) * (wrapRate / 100 / 12)) - (underlyingDebt > 0 ? existingPiti : monthlyPayment)) * 60 + (wrapSalePrice - price)) / Math.max(1000, downPayment - wrapDown))) * 100).toFixed(1))
        : 99.9,
      desc: `Resell on wrap for $${wrapSalePrice.toLocaleString()} @ ${wrapRate}%. Monthly arbitrage: +$${(Math.round((wrapSalePrice - wrapDown) * (wrapRate / 100 / 12)) - (underlyingDebt > 0 ? existingPiti : monthlyPayment)).toLocaleString()}/mo.`,
      badge: 'Arbitrage Yield',
    },
    {
      id: 'Morby Method',
      name: 'Morby Method ($0 Entry)',
      shortName: 'Morby Method',
      tag: '$0 Out-of-Pocket',
      color: '#EC4899', // pink-500
      entryFee: Math.max(1500, (subtoCashSeller + subtoArrears + 3500) - gapAmount),
      totalDebt: (underlyingDebt || Math.round(price * 0.65)) + gapAmount,
      monthlyDebtService: existingPiti + Math.round(gapAmount * (gapRate / 100 / 12)),
      monthlyNetCashflow: Math.round((monthlyNOI - (existingPiti + Math.round(gapAmount * (gapRate / 100 / 12)))) * ((100 - gapEquityShare) / 100)),
      annualCashflow: Math.round((monthlyNOI - (existingPiti + Math.round(gapAmount * (gapRate / 100 / 12)))) * ((100 - gapEquityShare) / 100)) * 12,
      cashOnCash: Math.max(1500, (subtoCashSeller + subtoArrears + 3500) - gapAmount) > 0
        ? Number((((Math.round((monthlyNOI - (existingPiti + Math.round(gapAmount * (gapRate / 100 / 12)))) * ((100 - gapEquityShare) / 100)) * 12) / Math.max(1500, (subtoCashSeller + subtoArrears + 3500) - gapAmount)) * 100).toFixed(1))
        : 120.0,
      fiveYearWealth: Math.round(Math.round((monthlyNOI - (existingPiti + Math.round(gapAmount * (gapRate / 100 / 12)))) * ((100 - gapEquityShare) / 100)) * 60 + ((price * 0.15) * ((100 - gapEquityShare) / 100))),
      fiveYearRoi: Math.max(1500, (subtoCashSeller + subtoArrears + 3500) - gapAmount) > 0
        ? Number((((Math.round((monthlyNOI - (existingPiti + Math.round(gapAmount * (gapRate / 100 / 12)))) * ((100 - gapEquityShare) / 100)) * 60 + ((price * 0.15) * ((100 - gapEquityShare) / 100))) / Math.max(1500, (subtoCashSeller + subtoArrears + 3500) - gapAmount)) * 100).toFixed(1))
        : 120.0,
      desc: `SubTo + Gap PML funding $${gapAmount.toLocaleString()} @ ${gapRate}% + ${gapEquityShare}% equity split.`,
      badge: '$0 Out-of-Pocket',
    },
    {
      id: 'Cash / DSCR',
      name: 'Conventional / DSCR',
      shortName: 'DSCR Loan',
      tag: '7.5% Commercial',
      color: '#64748B', // slate-500
      entryFee: Math.round(price * 0.25) + 3500,
      totalDebt: Math.round(price * 0.75),
      monthlyDebtService: Math.round((Math.round(price * 0.75) * (7.5 / 100 / 12)) + (Math.round(price * 0.75) * 0.0015)),
      monthlyNetCashflow: monthlyNOI - Math.round((Math.round(price * 0.75) * (7.5 / 100 / 12)) + (Math.round(price * 0.75) * 0.0015)),
      annualCashflow: (monthlyNOI - Math.round((Math.round(price * 0.75) * (7.5 / 100 / 12)) + (Math.round(price * 0.75) * 0.0015))) * 12,
      cashOnCash: Number(((((monthlyNOI - Math.round((Math.round(price * 0.75) * (7.5 / 100 / 12)) + (Math.round(price * 0.75) * 0.0015))) * 12) / (Math.round(price * 0.25) + 3500)) * 100).toFixed(1)),
      fiveYearWealth: Math.round((monthlyNOI - Math.round((Math.round(price * 0.75) * (7.5 / 100 / 12)) + (Math.round(price * 0.75) * 0.0015))) * 60 + (price * 0.15)),
      fiveYearRoi: Number((((((monthlyNOI - Math.round((Math.round(price * 0.75) * (7.5 / 100 / 12)) + (Math.round(price * 0.75) * 0.0015))) * 60 + (price * 0.15)) / (Math.round(price * 0.25) + 3500))) * 100).toFixed(1)),
      desc: `Traditional 75% LTV DSCR loan ($${Math.round(price * 0.75).toLocaleString()}) @ 7.5% commercial bank rate.`,
      badge: 'Commercial Bank',
    },
    {
      id: 'Novation',
      name: 'Novation Agreement',
      shortName: 'Novation',
      tag: 'Retail ARV Flip',
      color: '#14B8A6', // teal-500
      entryFee: novRehab + 2500,
      totalDebt: 0,
      monthlyDebtService: 0,
      monthlyNetCashflow: 0,
      annualCashflow: Math.max(0, novArv - novGuaranteedNet - novRehab - (novArv * 0.06)),
      cashOnCash: (novRehab + 2500) > 0 ? Number(((Math.max(0, novArv - novGuaranteedNet - novRehab - (novArv * 0.06)) / (novRehab + 2500)) * 100).toFixed(1)) : 0,
      fiveYearWealth: Math.max(0, novArv - novGuaranteedNet - novRehab - (novArv * 0.06)),
      fiveYearRoi: (novRehab + 2500) > 0 ? Number(((Math.max(0, novArv - novGuaranteedNet - novRehab - (novArv * 0.06)) / (novRehab + 2500)) * 100).toFixed(1)) : 0,
      desc: `Guaranteed seller net $${novGuaranteedNet.toLocaleString()}, retail ARV $${novArv.toLocaleString()}, wholesale fee ~$${Math.max(0, novArv - novGuaranteedNet - novRehab - (novArv * 0.06)).toLocaleString()}.`,
      badge: 'Retail Spread',
    },
  ];

  // Active Scenarios based on user toggles
  const activeScenariosData = scenariosList.filter((s) => selectedScenarios.includes(s.id));

  const toggleScenario = (id: string) => {
    setSelectedScenarios((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev; // Keep at least one
        return prev.filter((item) => item !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleAdoptScenario = (scenarioId: string) => {
    onUpdateStack({
      structure: scenarioId as CreativeStructure,
    });
    setSyncStatus(`Adopted ${scenarioId} structure for Deal Stack & LOI!`);
    setTimeout(() => setSyncStatus(null), 3000);
  };

  // Sensitivity Data for Recharts
  const rateTicks = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const sensitivityChartData = rateTicks.map((r) => {
    const debtCalc = activeMode === 'Subject-To' ? underlyingDebt : carriedBalance;
    const testDebtService = Math.round((debtCalc * (r / 100 / 12)) + (debtCalc * 0.001));
    const testNetMonthly = monthlyNOI - testDebtService;
    const testCoc = structureEntryFee > 0
      ? Number(((testNetMonthly * 12 / structureEntryFee) * 100).toFixed(1))
      : 0;
    return {
      rate: `${r}%`,
      rateVal: r,
      cashOnCash: testCoc,
      annualCashflow: testNetMonthly * 12,
      isCurrent: Math.abs(r - interestRate) < 0.25,
    };
  });

  // Dynamic 5-Year Cumulative Wealth Data mapped across selected scenarios
  const dynamicWealthChartData = [1, 2, 3, 4, 5].map((yr) => {
    const entry: Record<string, any> = { year: `Year ${yr}` };
    activeScenariosData.forEach((s) => {
      if (s.id === 'Novation') {
        entry[s.id] = s.annualCashflow;
      } else {
        const annualFlow = s.annualCashflow * yr;
        const equityApprec = Math.round(price * 0.03 * yr);
        const debtPaydown = Math.round((s.totalDebt * 0.02) * yr);
        entry[s.id] = Math.max(0, annualFlow + equityApprec + debtPaydown);
      }
    });
    return entry;
  });

  // Selected Waterfall Scenario inspection
  const inspectedWaterfallScenario = scenariosList.find((s) => s.id === waterfallScenario) || scenariosList[1];
  const inspectedDebt = inspectedWaterfallScenario.monthlyDebtService;
  const inspectedNet = inspectedWaterfallScenario.monthlyNetCashflow;

  const waterfallData = [
    {
      name: 'Gross Rent',
      amount: monthlyGrossRent * 12,
      displayAmount: monthlyGrossRent * 12,
      fill: '#10B981',
      label: `+$${(monthlyGrossRent * 12).toLocaleString()}/yr`,
    },
    {
      name: 'Operating Exp.',
      amount: -monthlyOpex * 12,
      displayAmount: monthlyOpex * 12,
      fill: '#64748B',
      label: `-$${(monthlyOpex * 12).toLocaleString()}/yr (${opexPercent}%)`,
    },
    {
      name: 'Debt Service',
      amount: -inspectedDebt * 12,
      displayAmount: inspectedDebt * 12,
      fill: '#F43F5E',
      label: `-$${(inspectedDebt * 12).toLocaleString()}/yr`,
    },
    {
      name: 'Net Cashflow',
      amount: inspectedNet * 12,
      displayAmount: Math.abs(inspectedNet * 12),
      fill: inspectedNet >= 0 ? inspectedWaterfallScenario.color : '#EF4444',
      label: `${inspectedNet >= 0 ? '+' : '-'}$${Math.abs(inspectedNet * 12).toLocaleString()}/yr`,
    },
  ];

  // Handle Sync to Stack & LOI
  const handleApplyToStackAndLoi = () => {
    onUpdateStack({
      structure: activeMode,
      purchasePrice: price,
      sellerDownPayment: downPayment,
      carriedPrincipal: carriedBalance,
      interestRate: interestRate,
      monthlyPayment: structureMonthlyDebtService,
      balloonMonths: balloonMonths,
      upfrontToSeller: upfrontPayoutToSeller,
      reinstatementArrears: subtoArrears,
      subtoCashToSeller: subtoCashSeller,
      existingInterestRate: existingRate,
      existingMonthlyPITI: existingPiti,
      wrapBuyerSalePrice: wrapSalePrice,
      wrapBuyerDownPayment: wrapDown,
      wrapBuyerInterestRate: wrapRate,
      gapFundingAmount: gapAmount,
      gapFundingInterestRate: gapRate,
      gapFundingEquityShare: gapEquityShare,
      novationRetailARV: novArv,
      novationRenovationBudget: novRehab,
      novationGuaranteedSellerNet: novGuaranteedNet,
      grossMonthlyRent: monthlyRent,
      operatingExpensePercent: opexPercent,
    });

    setSyncStatus(`Applied ${activeMode} structure into deal parameters!`);
    setTimeout(() => setSyncStatus(null), 3500);
  };

  return (
    <div className="space-y-5">
      {/* Stage Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400 font-bold">
              Stage 7 of 11 · Institutional Capital Stack
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-violet-500/10 text-violet-400 border border-violet-500/30">
              Creative Finance Engine
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
            Multi-Scenario Capital Stack & Underwriting Terminal
          </h1>
          <p className="text-xs text-slate-400 mt-0.5 max-w-3xl">
            Simulate and structure transactions across Seller Carry, Subject-To, Wraparound Mortgages, Morby Method, Novation, and DSCR banking. Shows complete mathematical ledger with live Recharts sensitivity models.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleApplyToStackAndLoi}
            className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs font-mono rounded-md transition-colors flex items-center gap-1.5 shadow-sm"
            title="Sync active structure into deal and LOI generator"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Apply to Deal</span>
          </button>

          <button
            onClick={onProceedToNext}
            className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs font-mono rounded-md transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <span>Stage 8: Call 2 Pitch</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {syncStatus && (
        <div className="p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs font-mono flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{syncStatus}</span>
        </div>
      )}

      {/* Warnings Panel */}
      {stack.warnings.length > 0 && (
        <div className="p-3 rounded-lg bg-amber-950/30 border border-amber-600/40 space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase font-mono">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>Underwriting Alert Flags (Non-Blocking)</span>
          </div>
          <ul className="space-y-1 text-xs text-amber-200/90 pl-5 list-disc font-sans">
            {stack.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Creative Financing Structure Segmented Tabs */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold text-white uppercase font-mono tracking-wider">
              Acquisition Structure Switcher
            </span>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Selected: <strong className="text-white">{activeMode}</strong>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {CREATIVE_MODES.map((mode) => {
            const isSelected = activeMode === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => onUpdateStack({ structure: mode.id })}
                className={`p-2.5 rounded-lg text-left transition-all flex flex-col justify-between border ${
                  isSelected
                    ? 'bg-amber-400/10 border-amber-400 text-white shadow-sm ring-1 ring-amber-400/40'
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className={`text-[9px] font-mono font-bold uppercase px-1 py-0.2 rounded ${
                      isSelected ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {mode.tag}
                    </span>
                  </div>
                  <div className="text-xs font-bold leading-tight">{mode.label}</div>
                </div>
                <div className="text-[10px] text-slate-400 mt-1 line-clamp-2 leading-snug">
                  {mode.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 Key Executive Performance Tiles for Selected Structure */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
        {/* Metric 1: Cash-on-Cash Return */}
        <div className="p-3.5 bg-slate-900 border border-emerald-500/40 rounded-xl space-y-1">
          <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider flex items-center justify-between">
            <span>Annual Cash-on-Cash (CoC)</span>
            <Percent className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-black text-emerald-400">
            {structureCashOnCash}%
          </div>
          <div className="text-[11px] text-slate-400 font-sans">
            ${(structureNetMonthlyCashflow * 12).toLocaleString()}/yr on ${structureEntryFee.toLocaleString()} entry
          </div>
        </div>

        {/* Metric 2: Net Monthly Cashflow */}
        <div className="p-3.5 bg-slate-900 border border-amber-500/30 rounded-xl space-y-1">
          <div className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center justify-between">
            <span>Net Monthly Cashflow</span>
            <DollarSign className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-black text-amber-400">
            {structureNetMonthlyCashflow >= 0 ? `+$${structureNetMonthlyCashflow.toLocaleString()}` : `-$${Math.abs(structureNetMonthlyCashflow).toLocaleString()}`}
            <span className="text-xs font-normal text-slate-400">/mo</span>
          </div>
          <div className="text-[11px] text-slate-400 font-sans">
            After all debt service & {opexPercent}% OpEx
          </div>
        </div>

        {/* Metric 3: Total Entry Fee Out-of-Pocket */}
        <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>Entry Capital Required</span>
            <Briefcase className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <div className="text-2xl font-black text-white">
            ${structureEntryFee.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 font-sans">
            Total out-of-pocket cash to close
          </div>
        </div>

        {/* Metric 4: Total Debt & Monthly Debt Service */}
        <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>Monthly Debt Service</span>
            <Layers className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="text-2xl font-black text-white">
            ${structureMonthlyDebtService.toLocaleString()}
            <span className="text-xs font-normal text-slate-400">/mo</span>
          </div>
          <div className="text-[11px] text-slate-400 font-sans">
            Total servicing on ${structureTotalDebt.toLocaleString()} debt
          </div>
        </div>
      </div>

      {/* Structure-Specific Dynamic Parameters & Mathematical Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column (7 cols): Structure Parameter Editor */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-amber-400" />
              <h2 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                {activeMode} Parameters
              </h2>
            </div>
            <span className="text-[10px] font-mono text-slate-400">
              Live updates calculate instantly
            </span>
          </div>

          {/* Universal Inputs: Purchase Price & Monthly Rent */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-slate-400 block mb-1 font-mono text-[11px]">Purchase Price ($)</label>
              <input
                type="number"
                step="5000"
                value={price}
                onChange={(e) => onUpdateStack({ purchasePrice: Number(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono font-bold focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1 font-mono text-[11px]">Gross Monthly Rent ($/mo)</label>
              <input
                type="number"
                step="50"
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1 font-mono text-[11px]">Operating Expense ({opexPercent}%)</label>
              <input
                type="range"
                min="20"
                max="50"
                step="1"
                value={opexPercent}
                onChange={(e) => setOpexPercent(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer mt-2"
              />
            </div>
          </div>

          {/* Conditional Parameter Grids based on Active Mode */}
          {activeMode === 'Seller Carry' && (
            <div className="space-y-3 pt-3 border-t border-slate-800 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Seller Down Payment ($)</label>
                  <input
                    type="number"
                    step="1000"
                    value={downPayment}
                    onChange={(e) => onUpdateStack({ sellerDownPayment: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    {((downPayment / price) * 100).toFixed(1)}% of price
                  </span>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Interest Rate (%)</label>
                  <input
                    type="number"
                    step="0.25"
                    value={interestRate}
                    onChange={(e) => onUpdateStack({ interestRate: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">Annual carry rate</span>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Balloon Term</label>
                  <select
                    value={balloonMonths}
                    onChange={(e) => onUpdateStack({ balloonMonths: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono"
                  >
                    <option value={36}>36 Months (3 Years)</option>
                    <option value={60}>60 Months (5 Years - Standard)</option>
                    <option value={84}>84 Months (7 Years)</option>
                    <option value={120}>120 Months (10 Years)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Monthly Payment to Seller ($/mo)</label>
                  <input
                    type="number"
                    step="50"
                    value={monthlyPayment}
                    onChange={(e) => onUpdateStack({ monthlyPayment: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Underlying Debt Payoff ($)</label>
                  <input
                    type="number"
                    value={underlyingDebt}
                    onChange={(e) => onUpdateStack({ underlyingDebtPayoff: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">Satisfied at 1st closing if refi</span>
                </div>
              </div>
            </div>
          )}

          {activeMode === 'Subject-To' && (
            <div className="space-y-3 pt-3 border-t border-slate-800 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Existing Debt Takeover (UPB $)</label>
                  <input
                    type="number"
                    value={underlyingDebt}
                    onChange={(e) => onUpdateStack({ underlyingDebtPayoff: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Existing Note Rate (%)</label>
                  <input
                    type="number"
                    step="0.125"
                    value={existingRate}
                    onChange={(e) => setExistingRate(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Existing Monthly PITI ($/mo)</label>
                  <input
                    type="number"
                    value={existingPiti}
                    onChange={(e) => setExistingPiti(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Cash to Seller at Closing ($)</label>
                  <input
                    type="number"
                    value={subtoCashSeller}
                    onChange={(e) => setSubtoCashSeller(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Reinstatement / Arrears Catchup ($)</label>
                  <input
                    type="number"
                    value={subtoArrears}
                    onChange={(e) => setSubtoArrears(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {activeMode === 'Hybrid Wrap' && (
            <div className="space-y-3 pt-3 border-t border-slate-800 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Wrap Buyer Sale Price ($)</label>
                  <input
                    type="number"
                    value={wrapSalePrice}
                    onChange={(e) => setWrapSalePrice(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono font-bold"
                  />
                  <span className="text-[10px] text-emerald-400 mt-1 block">
                    +${(wrapSalePrice - price).toLocaleString()} markup
                  </span>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Wrap Buyer Down Payment ($)</label>
                  <input
                    type="number"
                    value={wrapDown}
                    onChange={(e) => setWrapDown(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">Cash collected upfront</span>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Wrap Interest Rate (%)</label>
                  <input
                    type="number"
                    step="0.25"
                    value={wrapRate}
                    onChange={(e) => setWrapRate(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono"
                  />
                  <span className="text-[10px] text-emerald-400 mt-1 block">
                    {wrapRate > existingRate ? `+${(wrapRate - existingRate).toFixed(2)}% spread` : 'No spread'}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1 font-mono text-[11px]">
                <div className="flex justify-between text-slate-300">
                  <span>Wrap Buyer Monthly Payment (Incoming):</span>
                  <span className="text-emerald-400 font-bold">+${Math.round((wrapSalePrice - wrapDown) * (wrapRate / 100 / 12)).toLocaleString()}/mo</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Underlying Debt Service (Outgoing):</span>
                  <span className="text-rose-400">-${existingPiti.toLocaleString()}/mo</span>
                </div>
                <div className="flex justify-between text-amber-400 font-bold pt-1 border-t border-slate-850">
                  <span>Net Monthly Arbitrage Spread:</span>
                  <span>+${(Math.round((wrapSalePrice - wrapDown) * (wrapRate / 100 / 12)) - existingPiti).toLocaleString()}/mo</span>
                </div>
              </div>
            </div>
          )}

          {activeMode === 'Morby Method' && (
            <div className="space-y-3 pt-3 border-t border-slate-800 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Gap PML Funding ($)</label>
                  <input
                    type="number"
                    value={gapAmount}
                    onChange={(e) => setGapAmount(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono font-bold"
                  />
                  <span className="text-[10px] text-sky-400 mt-1 block">Funds down + closing</span>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">PML Preferred Return (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={gapRate}
                    onChange={(e) => setGapRate(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">PML Equity Share (%)</label>
                  <input
                    type="number"
                    step="5"
                    min="0"
                    max="50"
                    value={gapEquityShare}
                    onChange={(e) => setGapEquityShare(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1 font-mono text-[11px]">
                <div className="flex justify-between text-slate-300">
                  <span>Gross Entry Capital Required:</span>
                  <span>${(subtoCashSeller + subtoArrears + 3500).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sky-400">
                  <span>Gap Capital Advanced by Partner:</span>
                  <span>-${gapAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-emerald-400 font-bold pt-1 border-t border-slate-850">
                  <span>Operator Out-of-Pocket Cash:</span>
                  <span>${Math.max(0, (subtoCashSeller + subtoArrears + 3500) - gapAmount).toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}

          {activeMode === 'Novation' && (
            <div className="space-y-3 pt-3 border-t border-slate-800 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Retail ARV ($)</label>
                  <input
                    type="number"
                    value={novArv}
                    onChange={(e) => setNovArv(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Cosmetic Rehab Budget ($)</label>
                  <input
                    type="number"
                    value={novRehab}
                    onChange={(e) => setNovRehab(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-mono text-[11px]">Guaranteed Seller Net ($)</label>
                  <input
                    type="number"
                    value={novGuaranteedNet}
                    onChange={(e) => setNovGuaranteedNet(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white font-mono"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1 font-mono text-[11px]">
                <div className="flex justify-between text-slate-300">
                  <span>Gross Retail Sale Price (ARV):</span>
                  <span>${novArv.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Guaranteed Seller Walkaway Check:</span>
                  <span>-${novGuaranteedNet.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Rehab & Cleaning Escrow:</span>
                  <span>-${novRehab.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-emerald-400 font-bold pt-1 border-t border-slate-850">
                  <span>Projected Novation Assignment Fee:</span>
                  <span>+${Math.max(0, novArv - novGuaranteedNet - novRehab - (novArv * 0.06)).toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}

          {activeMode === 'Cash / DSCR' && (
            <div className="space-y-3 pt-3 border-t border-slate-800 text-xs">
              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1 text-slate-400 font-mono text-[11px]">
                <div className="flex justify-between text-slate-200">
                  <span>DSCR Loan Amount (75% LTV):</span>
                  <span>${Math.round(price * 0.75).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-rose-400">
                  <span>Commercial Bank Rate:</span>
                  <span>7.50%</span>
                </div>
                <div className="flex justify-between text-white font-bold pt-1 border-t border-slate-850">
                  <span>Required Down Payment (25%):</span>
                  <span>${Math.round(price * 0.25).toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}

          {activeMode === 'Cash Offer' && (
            <div className="space-y-3 pt-3 border-t border-slate-800 text-xs">
              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1.5 text-slate-400 font-mono text-[11px]">
                <div className="flex justify-between text-slate-200">
                  <span>100% All-Cash Purchase Offer:</span>
                  <span className="text-white font-bold">${price.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Estimated Closing Costs (2%):</span>
                  <span>+${Math.round(price * 0.02).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Debt Service:</span>
                  <span className="text-emerald-400">$0/mo (Free & Clear)</span>
                </div>
                <div className="flex justify-between text-emerald-400 font-bold pt-1.5 border-t border-slate-850">
                  <span>Unlevered NOI Net Cashflow:</span>
                  <span>+${monthlyNOI.toLocaleString()}/mo (${((monthlyNOI * 12 / (price * 1.02)) * 100).toFixed(1)}% CoC)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column (5 cols): Mathematical Underwriting Ledger */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5 mb-3">
              <Calculator className="w-4 h-4 text-emerald-400" />
              <h2 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                Mathematical Underwriting Ledger
              </h2>
            </div>

            <div className="space-y-2.5 text-xs font-mono">
              <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
                <div className="flex justify-between text-slate-400 text-[11px]">
                  <span>Formula 1: Carried Principal</span>
                  <span className="text-white font-bold">${carriedBalance.toLocaleString()}</span>
                </div>
                <p className="text-[10px] text-slate-500 font-sans">
                  Price (${(price / 1000).toFixed(0)}k) - Debt (${(underlyingDebt / 1000).toFixed(0)}k) - Down (${(downPayment / 1000).toFixed(0)}k)
                </p>
              </div>

              <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
                <div className="flex justify-between text-slate-400 text-[11px]">
                  <span>Formula 2: Upfront to Seller</span>
                  <span className="text-emerald-400 font-bold">${upfrontPayoutToSeller.toLocaleString()}</span>
                </div>
                <p className="text-[10px] text-slate-500 font-sans">
                  Down (${downPayment.toLocaleString()}) + [Monthly (${monthlyPayment.toLocaleString()}) × {balloonMonths} Mo]
                </p>
              </div>

              <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
                <div className="flex justify-between text-slate-400 text-[11px]">
                  <span>Formula 3: Net Cashflow</span>
                  <span className="text-amber-400 font-bold">${structureNetMonthlyCashflow.toLocaleString()}/mo</span>
                </div>
                <p className="text-[10px] text-slate-500 font-sans">
                  NOI (${monthlyNOI.toLocaleString()}) - Debt Service (${structureMonthlyDebtService.toLocaleString()})
                </p>
              </div>
            </div>
          </div>

          {/* Visual Capital Stack Bar */}
          <div className="space-y-1.5 pt-3 border-t border-slate-800">
            <span className="text-[10px] uppercase font-mono text-slate-400 font-bold block">
              Capital Stack Allocation
            </span>
            <div className="h-6 rounded overflow-hidden flex font-mono text-[9px] font-bold text-slate-950">
              {underlyingDebt > 0 && (
                <div
                  style={{ width: `${Math.min(100, (underlyingDebt / price) * 100)}%` }}
                  className="bg-rose-400 flex items-center justify-center truncate px-1"
                  title={`Senior Debt: $${underlyingDebt.toLocaleString()}`}
                >
                  Debt ({(underlyingDebt / 1000).toFixed(0)}k)
                </div>
              )}
              <div
                style={{ width: `${Math.min(100, (structureEntryFee / price) * 100)}%` }}
                className="bg-amber-400 flex items-center justify-center truncate px-1"
                title={`Entry Fee: $${structureEntryFee.toLocaleString()}`}
              >
                Entry ({(structureEntryFee / 1000).toFixed(0)}k)
              </div>
              <div
                style={{ width: `${Math.min(100, (carriedBalance / price) * 100)}%` }}
                className="bg-emerald-400 flex items-center justify-center truncate px-1 flex-1"
                title={`Carried Note: $${carriedBalance.toLocaleString()}`}
              >
                Carry ({(carriedBalance / 1000).toFixed(0)}k)
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recharts Interactive Visual Yield & Return Engine with Multi-Scenario Underwriting Toggle */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
        {/* Scenario Toggle Control Bar */}
        <div className="space-y-3 pb-3 border-b border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-amber-400" />
              <h2 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                Underwriting Scenarios Comparator
              </h2>
              <span className="text-[10px] text-slate-400 font-mono">
                ({selectedScenarios.length} active)
              </span>
            </div>

            {/* Quick Scenario Preset Buttons */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => setSelectedScenarios(['Cash Offer', 'Seller Carry', 'Subject-To'])}
                className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-950 border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition-colors"
              >
                Cash vs Carry vs SubTo
              </button>
              <button
                onClick={() => setSelectedScenarios(['Seller Carry', 'Subject-To', 'Hybrid Wrap', 'Morby Method'])}
                className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-950 border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition-colors"
              >
                Creative Only
              </button>
              <button
                onClick={() => setSelectedScenarios(scenariosList.map((s) => s.id))}
                className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-950 border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition-colors"
              >
                Select All 7
              </button>
            </div>
          </div>

          {/* Scenario Toggle Chips */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {scenariosList.map((sc) => {
              const isChecked = selectedScenarios.includes(sc.id);
              const isCurrentStack = activeMode === sc.id;
              return (
                <button
                  key={sc.id}
                  onClick={() => toggleScenario(sc.id)}
                  title={`${sc.name}: ${sc.desc}`}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono flex items-center gap-2 transition-all cursor-pointer border ${
                    isChecked
                      ? 'bg-slate-950 text-white border-slate-600 shadow-sm'
                      : 'bg-slate-950/40 text-slate-500 border-slate-800/80 hover:border-slate-700 hover:text-slate-400'
                  }`}
                >
                  <div
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: isChecked ? sc.color : '#475569' }}
                  />
                  <span className={`font-medium ${isChecked ? 'text-white' : 'text-slate-400'}`}>
                    {sc.name}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.2 rounded font-mono ${
                      isChecked
                        ? 'bg-slate-800 text-emerald-400'
                        : 'bg-slate-900 text-slate-600'
                    }`}
                  >
                    {sc.cashOnCash}% CoC
                  </span>
                  {isCurrentStack && (
                    <span className="text-[9px] px-1 py-0.2 rounded bg-amber-400/20 text-amber-300 font-bold">
                      ACTIVE
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Chart View Switcher Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
              {chartView === 'compare' && 'Scenario Comparison Matrix'}
              {chartView === 'wealth' && '5-Year Cumulative Wealth Curve'}
              {chartView === 'sensitivity' && 'Interest Rate Sensitivity Curve'}
              {chartView === 'waterfall' && 'Cashflow Waterfall Flow'}
            </h3>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setChartView('compare')}
              className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                chartView === 'compare'
                  ? 'bg-slate-800 text-white font-bold border border-slate-700'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Scenario Matrix
            </button>
            <button
              onClick={() => setChartView('wealth')}
              className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                chartView === 'wealth'
                  ? 'bg-slate-800 text-white font-bold border border-slate-700'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              5-Year Wealth Curve
            </button>
            <button
              onClick={() => setChartView('sensitivity')}
              className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                chartView === 'sensitivity'
                  ? 'bg-slate-800 text-white font-bold border border-slate-700'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Rate Sensitivity
            </button>
            <button
              onClick={() => setChartView('waterfall')}
              className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                chartView === 'waterfall'
                  ? 'bg-slate-800 text-white font-bold border border-slate-700'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Waterfall Flow
            </button>
          </div>
        </div>

        {/* View 1: Multi-Scenario Comparison Matrix BarChart */}
        {chartView === 'compare' && (
          <div className="space-y-4">
            {/* Metric Switcher Controls */}
            <div className="flex items-center justify-between gap-2 flex-wrap text-xs font-mono">
              <span className="text-slate-400 text-[11px]">Compare Metric:</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setCompareMetric('coc')}
                  className={`px-2.5 py-1 rounded text-xs transition-colors ${
                    compareMetric === 'coc'
                      ? 'bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/40'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  Cash-on-Cash (%)
                </button>
                <button
                  onClick={() => setCompareMetric('cashflow')}
                  className={`px-2.5 py-1 rounded text-xs transition-colors ${
                    compareMetric === 'cashflow'
                      ? 'bg-amber-500/20 text-amber-400 font-bold border border-amber-500/40'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  Annual Net Cashflow ($)
                </button>
                <button
                  onClick={() => setCompareMetric('entry')}
                  className={`px-2.5 py-1 rounded text-xs transition-colors ${
                    compareMetric === 'entry'
                      ? 'bg-blue-500/20 text-blue-400 font-bold border border-blue-500/40'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  Entry Capital Required ($)
                </button>
                <button
                  onClick={() => setCompareMetric('roi5')}
                  className={`px-2.5 py-1 rounded text-xs transition-colors ${
                    compareMetric === 'roi5'
                      ? 'bg-purple-500/20 text-purple-400 font-bold border border-purple-500/40'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  5-Yr Projected ROI (%)
                </button>
              </div>
            </div>

            {/* Recharts BarChart comparing active scenarios */}
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={activeScenariosData}
                  margin={{ top: 15, right: 15, left: 5, bottom: 25 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis
                    dataKey="shortName"
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                    interval={0}
                  />
                  <YAxis
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                    tickFormatter={(v) => {
                      if (compareMetric === 'coc' || compareMetric === 'roi5') return `${v}%`;
                      return `$${(v / 1000).toFixed(0)}k`;
                    }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-slate-950 border border-slate-700 p-3 rounded-lg shadow-2xl text-xs space-y-1.5 font-mono min-w-[220px]">
                            <div className="flex items-center justify-between border-b border-slate-800 pb-1">
                              <span className="font-bold text-white">{d.name}</span>
                              <span
                                className="px-1.5 py-0.2 rounded text-[10px] font-bold"
                                style={{ backgroundColor: `${d.color}20`, color: d.color }}
                              >
                                {d.badge}
                              </span>
                            </div>
                            <div className="flex justify-between text-slate-300">
                              <span>Entry Capital:</span>
                              <strong className="text-white">${d.entryFee.toLocaleString()}</strong>
                            </div>
                            <div className="flex justify-between text-slate-300">
                              <span>Monthly Net Cashflow:</span>
                              <strong className="text-amber-400">${d.monthlyNetCashflow.toLocaleString()}/mo</strong>
                            </div>
                            <div className="flex justify-between text-slate-300">
                              <span>Annual Net Cashflow:</span>
                              <strong className="text-emerald-400">${d.annualCashflow.toLocaleString()}/yr</strong>
                            </div>
                            <div className="flex justify-between text-slate-300 pt-1 border-t border-slate-800">
                              <span>Cash-on-Cash Return:</span>
                              <strong className="text-emerald-300 font-bold">{d.cashOnCash}%</strong>
                            </div>
                            <div className="flex justify-between text-slate-300">
                              <span>5-Yr Projected Wealth:</span>
                              <strong className="text-purple-300">${d.fiveYearWealth.toLocaleString()}</strong>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  {compareMetric === 'coc' && (
                    <>
                      <ReferenceLine
                        y={12}
                        stroke="#F59E0B"
                        strokeDasharray="3 3"
                        label={{ value: '12% CoC Hurdle', fill: '#F59E0B', fontSize: 10, position: 'insideTopLeft' }}
                      />
                      <ReferenceLine
                        y={18.5}
                        stroke="#10B981"
                        strokeDasharray="3 3"
                        label={{ value: '18.5% Benchmark', fill: '#10B981', fontSize: 10, position: 'insideTopRight' }}
                      />
                    </>
                  )}
                  <Bar
                    dataKey={
                      compareMetric === 'coc'
                        ? 'cashOnCash'
                        : compareMetric === 'cashflow'
                        ? 'annualCashflow'
                        : compareMetric === 'entry'
                        ? 'entryFee'
                        : 'fiveYearRoi'
                    }
                    radius={[6, 6, 0, 0]}
                  >
                    {activeScenariosData.map((sc) => (
                      <Cell key={sc.id} fill={sc.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Interactive Scenario Cards Grid with 1-Click Adopt Button */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2">
              {activeScenariosData.map((sc) => {
                const isActive = activeMode === sc.id;
                return (
                  <div
                    key={sc.id}
                    className={`p-3 rounded-xl border flex flex-col justify-between font-mono text-xs transition-all ${
                      isActive
                        ? 'bg-slate-950 border-amber-400/80 shadow-md ring-1 ring-amber-400/40'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 truncate">
                          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sc.color }} />
                          <span className="font-bold text-white truncate">{sc.name}</span>
                        </div>
                        <span
                          className="text-[9px] px-1.5 py-0.5 rounded font-bold shrink-0"
                          style={{ backgroundColor: `${sc.color}20`, color: sc.color }}
                        >
                          {sc.badge}
                        </span>
                      </div>

                      <div className="space-y-1 text-[11px]">
                        <div className="flex justify-between text-slate-400">
                          <span>Entry Capital:</span>
                          <span className="text-white">${sc.entryFee.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>Debt Service:</span>
                          <span className="text-rose-400">
                            {sc.monthlyDebtService > 0 ? `-$${sc.monthlyDebtService.toLocaleString()}/mo` : '$0 (Free)'}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>Net Cashflow:</span>
                          <span className="text-amber-400 font-bold">+${sc.monthlyNetCashflow.toLocaleString()}/mo</span>
                        </div>
                        <div className="flex justify-between pt-1 border-t border-slate-850">
                          <span className="text-slate-300">Cash-on-Cash:</span>
                          <span className="text-emerald-400 font-bold text-xs">{sc.cashOnCash}%</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2.5 mt-2 border-t border-slate-850">
                      {isActive ? (
                        <div className="w-full text-center py-1 rounded bg-amber-400/20 text-amber-300 font-bold text-[10px]">
                          ✓ Current Deal Stack
                        </div>
                      ) : (
                        <button
                          onClick={() => handleAdoptScenario(sc.id)}
                          className="w-full py-1 px-2 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-slate-600 text-slate-300 hover:text-white text-[10px] font-bold transition-colors flex items-center justify-center gap-1"
                        >
                          <span>Adopt Structure</span>
                          <ArrowUpRight className="w-3 h-3 text-emerald-400" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
              <strong>Underwriting Multi-Scenario Comparative Analysis:</strong> Comparing unlevered cash purchases against seller financing and debt takeover structures illustrates how creative capital stacks dramatically multiply cash-on-cash yield by minimizing upfront capital commitments.
            </p>
          </div>
        )}

        {/* View 2: Dynamic 5-Year Wealth Curve based on active toggled scenarios */}
        {chartView === 'wealth' && (
          <div className="space-y-2">
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dynamicWealthChartData} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis dataKey="year" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-slate-950 border border-slate-700 p-2.5 rounded-lg shadow-xl text-xs space-y-1 font-mono">
                            <div className="font-bold text-white">{label} Projected Wealth</div>
                            {payload.map((p, idx) => (
                              <div key={idx} className="flex justify-between gap-3 text-slate-300">
                                <span style={{ color: p.color }}>{p.name}:</span>
                                <strong>${Number(p.value).toLocaleString()}</strong>
                              </div>
                            ))}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend verticalAlign="top" height={28} />
                  {activeScenariosData.map((sc) => (
                    <Area
                      key={sc.id}
                      type="monotone"
                      dataKey={sc.id}
                      name={sc.name}
                      stroke={sc.color}
                      strokeWidth={2}
                      fillOpacity={0.15}
                      fill={sc.color}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
              <strong>Wealth Velocity:</strong> By minimizing initial entry capital and amortizing the loan creatively, capital velocity exceeds conventional banking by ~2.8x over a 5-year investment horizon.
            </p>
          </div>
        )}

        {/* View 3: Rate Sensitivity Chart */}
        {chartView === 'sensitivity' && (
          <div className="space-y-2">
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sensitivityChartData} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cocGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis dataKey="rate" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} tickFormatter={(v) => `${v}%`} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-slate-950 border border-slate-700 p-2.5 rounded-lg shadow-xl text-xs space-y-1 font-mono">
                            <div className="font-bold text-white">Interest Rate: {d.rate}</div>
                            <div className="text-emerald-400">Cash-on-Cash Return: <strong>{d.cashOnCash}%</strong></div>
                            <div className="text-amber-400">Net Annual Cashflow: <strong>${d.annualCashflow.toLocaleString()}</strong></div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <ReferenceLine
                    y={12}
                    stroke="#F59E0B"
                    strokeDasharray="3 3"
                    label={{ value: '12% CoC Hurdle', fill: '#F59E0B', fontSize: 10, position: 'insideTopLeft' }}
                  />
                  <Area type="monotone" dataKey="cashOnCash" stroke="#10B981" strokeWidth={2.5} fill="url(#cocGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
              <strong>Sensitivity Margin:</strong> Locking seller carry or debt takeover at lower interest rates compounds equity return. Current active structure generates a <strong>{structureCashOnCash}% Cash-on-Cash yield</strong>.
            </p>
          </div>
        )}

        {/* View 4: Cashflow Waterfall with Scenario Selector */}
        {chartView === 'waterfall' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">Inspecting Structure:</span>
              <select
                value={waterfallScenario}
                onChange={(e) => setWaterfallScenario(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-white text-xs font-mono"
              >
                {scenariosList.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={waterfallData} margin={{ top: 10, right: 15, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const item = payload[0].payload;
                        return (
                          <div className="bg-slate-950 border border-slate-700 p-2.5 rounded-lg shadow-xl text-xs space-y-1 font-mono">
                            <div className="font-bold text-white">{item.name}</div>
                            <div className="text-slate-200">Amount: <strong>${Math.abs(item.amount).toLocaleString()}/year</strong></div>
                            <div className="text-amber-400 text-[11px]">{item.label}</div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <ReferenceLine y={0} stroke="#475569" />
                  <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                    {waterfallData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
              <strong>Waterfall Flow for {inspectedWaterfallScenario.name}:</strong> Gross rent of ${(monthlyGrossRent * 12).toLocaleString()}/yr covers operating expenses and ${inspectedDebt * 12}/yr in debt servicing, delivering <strong>${inspectedNet * 12}/year net cashflow</strong>.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
