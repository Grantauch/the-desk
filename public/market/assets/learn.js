// The handbook students read beside the desk. Every article uses real numbers.
export function articles(cls) {
  const start = Number(cls?.startingCash || 10000).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const fee = Number(cls?.commission || 0);
  return [
    {
      id: 'game',
      title: 'How this market works',
      body: `
<p>Your account starts with ${start} in practice money. The prices are real. When Ford stock moves on the New York Stock Exchange, it moves here too. Prices come from live market data and can run up to about 15 minutes behind.</p>
<p>You can buy shares of companies, shares of funds${cls?.allowCrypto === false ? '' : ', and Bitcoin or Ether'}. Your account value is your cash plus whatever your holdings are worth right now. It goes up and down every time prices change.</p>
<h3>Your score</h3>
<p>Your return is how much your account has grown or shrunk since you started, shown as a percent. If you start with $10,000 and your account is worth $10,800, your return is 8 percent.</p>
<p>The desk also shows how the S&amp;P 500 has done since the day you joined. That number tells you what you would have earned by doing almost nothing: putting everything in one fund that holds 500 big companies. Beating it is hard. Most professional fund managers fail to beat it over 15 years.</p>
<h3>What this game leaves out</h3>
<p>Real companies sometimes pay cash to their owners. That cash is called a dividend. This game does not add dividends, so your results come only from price changes.</p>`,
    },
    {
      id: 'share',
      title: 'What a share of stock is',
      body: `
<p>A share is a tiny piece of ownership in a company. Apple has about 15 billion shares. If you own one, you own one fifteen billionth of Apple.</p>
<p>Companies sell shares to raise money. Ford sold shares to the public for the first time in 1956, when the Ford Foundation, which held most of the company, sold part of its stake. After that first sale, people trade those shares with each other on a stock exchange. When you buy Ford stock today, you are buying it from another investor, not from Ford.</p>
<div class="example"><b>Example.</b> A share of Ford costs $12. You buy 10 shares for $120. A year later the price is $15. Your shares are now worth $150. You made $30 without Ford ever sending you a check.</div>
<p>The price of a share says nothing about how big a company is. A $500 stock is not a bigger company than a $50 stock. To compare size, multiply the price by the number of shares. That total is called market value.</p>`,
    },
    {
      id: 'move',
      title: 'Why prices move',
      body: `
<p>A price is the last amount a buyer and a seller agreed on. When more people want to buy than sell, the price rises until enough owners are willing to let go. When more want to sell, it falls.</p>
<p>People buy when they expect a company to earn more money in the future. Four times a year, every public company reports how much it sold and how much it kept as profit. Those reports move prices more than anything else.</p>
<div class="example"><b>Real case.</b> On February 3, 2022, Facebook's parent company Meta reported that its number of daily users had dropped for the first time ever. The stock fell 26 percent in one day. About $230 billion in market value disappeared between one afternoon and the next.</div>
<p>Prices also move on news that has nothing to do with one company. A jump in interest rates or a bad jobs report can pull almost every stock down on the same day.</p>
<p>Sometimes prices move on excitement alone. In January 2021, GameStop went from about $19 a share to over $340 in a few weeks as online traders piled in. The company had not changed. A few months later the price had fallen most of the way back.</p>`,
    },
    {
      id: 'market',
      title: 'Market orders',
      body: `
<p>A market order says: buy or sell right now at whatever the price is. It is the simplest order and the one most people use.</p>
<p>When the market is open, a market order here fills within seconds at the latest price the desk has. When the market is closed, your order waits. It fills at the first fresh price after the market opens the next trading day.</p>
<div class="example"><b>Watch for this.</b> You place a market order on Tuesday night to buy Nike at $100. Overnight, Nike reports bad sales. Wednesday morning it opens at $88. Your order fills at $88, not $100. A market order promises the trade happens. It does not promise the price.</div>`,
    },
    {
      id: 'limit',
      title: 'Limit orders',
      body: `
<p>A limit order sets the worst price you will accept. A buy limit fills only at your price or lower. A sell limit fills only at your price or higher.</p>
<div class="example"><b>Example.</b> Disney trades at $110. You think $100 is a fair price, so you place a buy limit at $100. If Disney drops to $99.40, your order fills at $99.40. If it never drops that low, your order never fills and your cash stays yours.</div>
<p>While a buy limit waits, the desk sets aside enough cash to cover it. That cash shows as reserved, and you cannot spend it on something else until the order fills or you cancel it.</p>
<p>A limit protects your price but might miss the trade. A market order gets the trade but might miss your price.</p>`,
    },
    {
      id: 'stop',
      title: 'Stop orders',
      body: `
<p>A stop order waits until the price crosses a line you set, then becomes a market order. People mostly use a sell stop to limit a loss.</p>
<div class="example"><b>Example.</b> You bought Tesla at $400. You decide you will not lose more than 10 percent on it, so you set a sell stop at $360. If Tesla falls to $359, the desk sells your shares at the next price it sees.</div>
<p>A stop does not guarantee your price. If bad news comes out overnight and the stock opens at $320, a stop at $360 sells at $320. It still gets you out before a bigger fall, but the gap is real.</p>
<p>A buy stop works the other way. It buys once the price rises above your line. Traders use it when they only want a stock after it proves it can climb.</p>`,
    },
    {
      id: 'funds',
      title: 'Funds and the S&P 500',
      body: `
<p>A fund is one thing you can buy that holds many stocks at once. When you buy one share of SPY, you own a small slice of the 500 large American companies in the S&amp;P 500.</p>
<p>The S&amp;P 500 is a list kept by a company called S&amp;P Dow Jones Indices. It includes Apple, Microsoft, Ford, McDonald's, and nearly 500 others. When people say "the market went up today," they usually mean this list.</p>
<div class="example"><b>Real numbers.</b> Since 1957 the S&amp;P 500 has gained close to 10 percent a year on average, counting dividends. Single years have swung wildly. It lost 37 percent in 2008 and gained 32 percent in 2013.</div>
<p>Other funds on the desk: QQQ holds the 100 largest companies on the Nasdaq exchange, mostly technology. DIA follows the 30 companies in the Dow Jones Industrial Average. VTI holds nearly every public company in the country. GLD follows the price of gold.</p>`,
    },
    {
      id: 'crypto',
      title: 'Bitcoin and crypto',
      body: `
<p>Bitcoin is digital money that no government or bank controls. It was created in 2009. Only 21 million bitcoins will ever exist. Its price comes entirely from what people are willing to pay for it.</p>
<p>Unlike a company, Bitcoin earns no profit and makes nothing. Owners buy it because they expect others to value it more later, or because they want money that no government can print more of.</p>
<div class="example"><b>Real swing.</b> Bitcoin reached about $69,000 in November 2021. One year later it was under $16,000. That is a drop of more than 75 percent. People who bought at the top waited over two years to get back to even.</div>
<p>Crypto trades every hour of every day, including nights and weekends, so your crypto orders fill even when the stock market is closed. You can buy part of one coin. A $50 order for Bitcoin at $100,000 buys 0.0005 bitcoin.</p>
<p>Ether is the coin of the Ethereum network, a system for running programs on a shared ledger. It tends to move even more than Bitcoin.</p>`,
    },
    {
      id: 'spread',
      title: 'Spreading your money out',
      body: `
<p>If all your money sits in one company and that company has a terrible year, your whole account has a terrible year. Owning many different companies means one bad one hurts less. Investors call this diversification.</p>
<div class="example"><b>Real case.</b> Enron was one of the biggest companies in America in 2000, worth about $90 a share. It had hidden huge losses. By December 2001 the stock was under $1. Many Enron workers had put their retirement savings in Enron stock. They lost their jobs and their savings in the same year.</div>
<p>Owning five tech companies is not much spreading out. When technology stocks drop, they often drop together. Owning companies in different sectors, like food companies alongside health care companies, does more.</p>
<p>The desk shows the share of your account in each holding. If one holding is more than a third of your account, a single bad day for that company is a bad day for you.</p>`,
    },
    {
      id: 'risk',
      title: 'Risk and time',
      body: `
<p>Risk is how much and how fast a price can move against you. Bigger possible gains almost always come with bigger possible losses.</p>
<p>Time changes risk. In any single year, the S&amp;P 500 has lost money about one year in four. Over every 20 year stretch since 1926, counting dividends, it has ended higher than it started.</p>
<p>That is why the same stock can be a reasonable choice for someone saving for retirement and a poor choice for someone who needs the money next month.</p>
<div class="example"><b>Do the math.</b> A stock that falls 50 percent needs to gain 100 percent just to get back to where it started. $1,000 falls to $500. Then $500 has to double to reach $1,000 again.</div>`,
    },
    {
      id: 'gains',
      title: 'Gains, losses and cost basis',
      body: `
<p>Your cost basis is what you paid for a holding, including any fee. The desk compares today's value to your cost basis to show your gain or loss.</p>
<div class="example"><b>Example.</b> You buy 10 shares of Coca Cola at $60. Your cost basis is $600. Coca Cola rises to $66. Your shares are worth $660, so you have a $60 gain.</div>
<p>Until you sell, that gain is unrealized. It can shrink or grow tomorrow. When you sell, the gain becomes realized and turns into cash.</p>
<p>If you buy more of the same stock later at a different price, your cost basis becomes the total you paid for all your shares. Buy 10 at $60 and 10 at $70 and your cost basis is $1,300, an average of $65 a share.</p>`,
    },
    {
      id: 'fees',
      title: 'Fees',
      body: fee > 0 ? `
<p>Your class charges a fee of ${fee.toLocaleString('en-US', { style: 'currency', currency: 'USD' })} on every trade. Each buy and each sell pays it once.</p>
<p>Fees add up when you trade often. Twenty trades at this fee costs ${(fee * 20).toLocaleString('en-US', { style: 'currency', currency: 'USD' })} before your stocks move at all.</p>
<p>Until 2019, most American brokers charged a fee of about $5 to $10 per trade. In October 2019 the big brokers dropped stock trading fees to zero. Funds and advisers still charge yearly fees, and those quietly take a share of your money every year.</p>` : `
<p>Your class does not charge a fee to trade. Real brokers mostly stopped charging fees for stock trades in October 2019. Before that, a trade usually cost about $5 to $10.</p>
<p>Real investing still has costs. Funds charge a yearly fee called an expense ratio. SPY charges 0.09 percent a year, which is $9 for every $10,000. Some funds charge 1 percent or more, which is $100 on the same $10,000 every single year.</p>`,
    },
    {
      id: 'split',
      title: 'Stock splits',
      body: `
<p>A stock split turns each share into several cheaper shares. The value of what you own does not change.</p>
<div class="example"><b>Real case.</b> In June 2024, Nvidia split each share into 10. A shareholder with 2 shares at $1,200 woke up with 20 shares at $120. Both are $2,400.</div>
<p>Companies split when their share price gets so high that it feels expensive to buy even one. If a stock you own splits, the desk updates your shares and the price for you.</p>`,
    },
    {
      id: 'chart',
      title: 'Reading a price chart',
      body: `
<p>A price chart shows the price over time. The left edge is the start of the range you picked. The right edge is now.</p>
<p>The range changes the story. Over one day, a stock might look like it is crashing. Over five years, the same drop might be a small dip on a long climb. Check more than one range before you decide.</p>
<p>The 52 week range shows the lowest and highest prices of the past year. A stock near its 52 week low has been falling. That might mean a bargain, or it might mean investors know something bad. The chart cannot tell you which.</p>`,
    },
    {
      id: 'hours',
      title: 'When the market is open',
      body: `
<p>The New York Stock Exchange and the Nasdaq are open Monday through Friday from 9:30 AM to 4:00 PM Eastern time. Michigan uses Eastern time, so that is the same clock on your wall.</p>
<p>The exchanges close for ten holidays a year, including Thanksgiving and Christmas. On a few days, such as the day after Thanksgiving, they close early at 1:00 PM.</p>
<p>Orders you place while the market is closed wait for the next open. Crypto never closes.</p>`,
    },
  ];
}

export const GLOSSARY = [
  ['Account value', 'Your cash plus the current value of everything you own.'],
  ['Available cash', 'Cash you can spend now. It leaves out cash set aside for limit and stop buys that are still waiting.'],
  ['Bear market', 'A drop of 20 percent or more from a recent high. The S&P 500 entered one in March 2020 and again in June 2022.'],
  ['Bull market', 'A long stretch of rising prices. The run from March 2009 to February 2020 lasted almost 11 years.'],
  ['Cost basis', 'What you paid for a holding, including fees.'],
  ['Crypto', 'Digital money such as Bitcoin and Ether. It trades every hour of every day.'],
  ['Dividend', 'Cash a company pays to its owners out of profit. Coca Cola has raised its dividend every year since 1963. This game does not pay dividends.'],
  ['Diversification', 'Owning many different investments so one bad one cannot sink your whole account.'],
  ['Earnings', 'A company\'s profit. Public companies report it four times a year, and prices often jump or fall that day.'],
  ['Fund', 'One investment that holds many stocks at once. SPY holds the 500 companies in the S&P 500.'],
  ['Limit order', 'An order that fills only at your price or better.'],
  ['Market order', 'An order that fills right away at the current price.'],
  ['Market value', 'Share price times the number of shares. It measures how big a company is.'],
  ['Realized gain', 'Profit you locked in by selling.'],
  ['Return', 'How much your account grew or shrank, as a percent of what you started with.'],
  ['S&P 500', 'A list of about 500 large American companies. When people say the market went up, they usually mean this list.'],
  ['Sector', 'A group of companies in the same kind of business, like health care or energy.'],
  ['Share', 'One small unit of ownership in a company.'],
  ['Stock split', 'One share becomes several cheaper shares. The total value stays the same.'],
  ['Stop order', 'An order that waits until the price crosses your line, then trades at the next price.'],
  ['Symbol', 'The short code for a stock. F is Ford. KO is Coca Cola.'],
  ['Unrealized gain', 'Profit on paper. It can still change until you sell.'],
  ['Volatility', 'How much and how fast a price swings. Bitcoin is far more volatile than Coca Cola.'],
];
