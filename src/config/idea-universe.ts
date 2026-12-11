/** Explicit coverage, not an exhaustive exchange listing. Ambiguous US tickers require an exchange/$ prefix. */
export const IDEA_UNIVERSE = [
  ...['FPT','HPG','VCB','BID','CTG','MBB','TCB','HDB','SSI','VND','VNM','MWG','PNJ','REE','GAS','PLX','VIC','VHM','VRE','MSN'].map(symbol=>({market:'VN' as const,symbol,names:[] as string[]})),
  ...Object.entries({AAPL:['Apple'],MSFT:['Microsoft'],NVDA:['Nvidia'],AMZN:['Amazon'],GOOGL:['Alphabet','Google'],META:['Meta Platforms'],TSLA:['Tesla'],AMD:['Advanced Micro Devices'],AVGO:['Broadcom'],JPM:['JPMorgan'],BAC:['Bank of America'],XOM:['Exxon Mobil','ExxonMobil']}).map(([symbol,names])=>({market:'US' as const,symbol,names}))
];
