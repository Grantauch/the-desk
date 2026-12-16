// The curated list of companies, funds and coins students can trade.
// Every line here is shown to students. Keep it plain, durable and free of
// figures that go stale (no revenue numbers, no prices, no rankings).

export const SECTORS = {
  tech: 'Technology',
  games: 'Games and entertainment',
  food: 'Food and drink',
  retail: 'Stores and brands',
  autos: 'Cars and travel',
  money: 'Banks and payments',
  health: 'Health',
  industry: 'Energy and industry',
  fund: 'Funds',
  crypto: 'Crypto',
};

export const UNIVERSE = [
  // Technology
  { symbol: 'AAPL', name: 'Apple', kind: 'stock', sector: 'tech', about: 'Designs the iPhone, Mac, iPad, AirPods and Apple Watch.', money: 'Most of its money comes from selling iPhones. A growing share comes from services like the App Store, iCloud and Apple Music.' },
  { symbol: 'MSFT', name: 'Microsoft', kind: 'stock', sector: 'tech', about: 'Makes Windows, Office, the Xbox and the Azure cloud.', money: 'Businesses pay Microsoft every year for Office, Teams and cloud computing. Xbox and games add more on top.' },
  { symbol: 'GOOGL', name: 'Alphabet', kind: 'stock', sector: 'tech', about: 'The parent company of Google, YouTube and Android.', money: 'Advertisers pay to show ads beside Google searches and YouTube videos. That ad money is most of what Alphabet earns.' },
  { symbol: 'AMZN', name: 'Amazon', kind: 'stock', sector: 'tech', about: 'Runs the Amazon store, Prime and Amazon Web Services.', money: 'The store brings in the most sales. Renting computer power to other companies through Amazon Web Services brings in the most profit.' },
  { symbol: 'META', name: 'Meta Platforms', kind: 'stock', sector: 'tech', about: 'Owns Instagram, Facebook, WhatsApp and Quest headsets.', money: 'Almost all of its money comes from ads shown in Instagram and Facebook feeds.' },
  { symbol: 'NVDA', name: 'Nvidia', kind: 'stock', sector: 'tech', about: 'Designs graphics chips for gaming PCs and the chips that train AI models.', money: 'Data centers buy its chips by the thousands to run artificial intelligence. Gaming graphics cards are a smaller part.' },
  { symbol: 'AMD', name: 'AMD', kind: 'stock', sector: 'tech', about: 'Designs computer processors and graphics chips, including the chips inside PlayStation and Xbox consoles.', money: 'Sells chips to PC makers, game console makers and data centers.' },
  { symbol: 'INTC', name: 'Intel', kind: 'stock', sector: 'tech', about: 'Designs and builds processors that run most Windows laptops and desktops.', money: 'Sells processors to computer makers and data centers, and is trying to build chips for other companies in its own factories.' },
  { symbol: 'NFLX', name: 'Netflix', kind: 'stock', sector: 'games', about: 'The streaming service behind shows and movies made for Netflix.', money: 'Members pay a monthly subscription. A cheaper plan with ads adds advertising money.' },
  { symbol: 'SPOT', name: 'Spotify', kind: 'stock', sector: 'games', about: 'The music and podcast streaming app.', money: 'Premium members pay monthly. Free listeners hear ads, and advertisers pay for those spots.' },
  { symbol: 'SNAP', name: 'Snap', kind: 'stock', sector: 'tech', about: 'Makes Snapchat.', money: 'Advertisers pay to put ads between Stories and in Spotlight. Snapchat+ subscriptions add a little more.' },
  { symbol: 'PINS', name: 'Pinterest', kind: 'stock', sector: 'tech', about: 'Runs Pinterest, where people save ideas for outfits, rooms and recipes.', money: 'Brands pay to place ads among the pins people scroll through.' },
  { symbol: 'UBER', name: 'Uber', kind: 'stock', sector: 'tech', about: 'The app for rides and Uber Eats food delivery.', money: 'Keeps a cut of every ride and every delivery booked through the app.' },
  { symbol: 'ABNB', name: 'Airbnb', kind: 'stock', sector: 'tech', about: 'The app where people rent out homes and rooms to travelers.', money: 'Charges a service fee on every stay booked.' },
  { symbol: 'PYPL', name: 'PayPal', kind: 'stock', sector: 'money', about: 'Owns PayPal and Venmo.', money: 'Earns a small fee when stores accept payments through PayPal and when people move money quickly in Venmo.' },

  // Games and entertainment
  { symbol: 'RBLX', name: 'Roblox', kind: 'stock', sector: 'games', about: 'Runs the Roblox platform where players build and play each other\'s games.', money: 'Players buy Robux. Roblox keeps part of that money and shares the rest with the creators who make the games.' },
  { symbol: 'EA', name: 'Electronic Arts', kind: 'stock', sector: 'games', about: 'Publishes Madden NFL, EA Sports FC, The Sims and Apex Legends.', money: 'Sells games, then earns much more from players buying packs and items inside them, like Ultimate Team.' },
  { symbol: 'TTWO', name: 'Take Two Interactive', kind: 'stock', sector: 'games', about: 'Publishes Grand Theft Auto, NBA 2K and Red Dead Redemption.', money: 'Sells games and in game currency like VC in NBA 2K and Shark Cards in GTA Online.' },
  { symbol: 'SONY', name: 'Sony', kind: 'stock', sector: 'games', about: 'Makes the PlayStation, cameras and TVs, and owns Sony Pictures and Sony Music.', money: 'PlayStation games and the PlayStation Plus subscription are its biggest business. Movies and music add more.' },
  { symbol: 'NTDOY', name: 'Nintendo', kind: 'stock', sector: 'games', about: 'Makes the Nintendo Switch and owns Mario, Zelda and Pokemon games.', money: 'Sells consoles and the games that only play on them. Theme parks and movies add licensing money.' },
  { symbol: 'DIS', name: 'Disney', kind: 'stock', sector: 'games', about: 'Owns Disney, Pixar, Marvel, Star Wars, ESPN, Disney+ and the theme parks.', money: 'Theme parks and cruises earn the most. Streaming, ESPN and movie tickets add the rest.' },
  { symbol: 'LYV', name: 'Live Nation', kind: 'stock', sector: 'games', about: 'Puts on concerts around the world and owns Ticketmaster.', money: 'Sells concert tickets, collects ticket fees and earns from sponsors at its shows.' },
  { symbol: 'TKO', name: 'TKO Group', kind: 'stock', sector: 'games', about: 'Owns the UFC and WWE.', money: 'Television networks and streaming services pay large fees to show its fights and matches. Tickets and merchandise add more.' },
  { symbol: 'GME', name: 'GameStop', kind: 'stock', sector: 'retail', about: 'The video game store chain.', money: 'Sells games, consoles and collectibles in its stores and online. Its stock is famous for wild swings.' },

  // Food and drink
  { symbol: 'MCD', name: 'McDonald\'s', kind: 'stock', sector: 'food', about: 'The fast food chain with restaurants in more than 100 countries.', money: 'Most restaurants are owned by franchise owners who pay McDonald\'s rent and a share of their sales.' },
  { symbol: 'SBUX', name: 'Starbucks', kind: 'stock', sector: 'food', about: 'The coffee chain.', money: 'Sells drinks and food in its stores. Orders through the app are a big part of its business.' },
  { symbol: 'CMG', name: 'Chipotle', kind: 'stock', sector: 'food', about: 'The burrito and bowl restaurant chain.', money: 'Owns and runs its restaurants itself, so it keeps the whole sale from every bowl.' },
  { symbol: 'YUM', name: 'Yum Brands', kind: 'stock', sector: 'food', about: 'Owns Taco Bell, KFC and Pizza Hut.', money: 'Franchise owners run most of the restaurants and pay Yum a share of their sales.' },
  { symbol: 'KO', name: 'Coca Cola', kind: 'stock', sector: 'food', about: 'Makes Coke, Sprite, Powerade, Dasani and many more drinks.', money: 'Sells drink concentrate to bottling companies, which make and deliver the drinks to stores.' },
  { symbol: 'PEP', name: 'PepsiCo', kind: 'stock', sector: 'food', about: 'Makes Pepsi, Gatorade, Doritos, Lay\'s and Cheetos.', money: 'Snacks from its Frito Lay side earn more than its drinks do.' },
  { symbol: 'MNST', name: 'Monster Beverage', kind: 'stock', sector: 'food', about: 'Makes Monster Energy drinks.', money: 'Sells energy drinks through bottlers in stores and gas stations around the world.' },
  { symbol: 'HSY', name: 'Hershey', kind: 'stock', sector: 'food', about: 'Makes Hershey\'s, Reese\'s, Kit Kat in the United States, and many other candies.', money: 'Sells candy and snacks to grocery stores, gas stations and big retailers.' },

  // Stores and brands
  { symbol: 'NKE', name: 'Nike', kind: 'stock', sector: 'retail', about: 'Designs Nike and Jordan shoes and clothing.', money: 'Sells to stores like Foot Locker and directly to customers through its own stores and app.' },
  { symbol: 'LULU', name: 'Lululemon', kind: 'stock', sector: 'retail', about: 'Designs athletic clothing like leggings and joggers.', money: 'Sells mostly through its own stores and website, so it keeps more of each sale.' },
  { symbol: 'WMT', name: 'Walmart', kind: 'stock', sector: 'retail', about: 'The largest store chain in the United States, plus Sam\'s Club.', money: 'Earns a small profit on a huge number of sales, mostly groceries.' },
  { symbol: 'TGT', name: 'Target', kind: 'stock', sector: 'retail', about: 'The store chain known for home goods, clothes and groceries.', money: 'Sells through its stores and pickup service. Its own brands earn more per sale than name brands.' },
  { symbol: 'COST', name: 'Costco', kind: 'stock', sector: 'retail', about: 'The warehouse store where shoppers pay a yearly membership.', money: 'Keeps prices low, so a large part of its profit comes from membership fees.' },
  { symbol: 'HD', name: 'Home Depot', kind: 'stock', sector: 'retail', about: 'The home improvement store chain.', money: 'Sells tools, lumber and supplies to homeowners and to contractors who buy in bulk.' },

  // Cars and travel
  { symbol: 'F', name: 'Ford', kind: 'stock', sector: 'autos', michigan: 'Dearborn', about: 'Makes the F 150, Mustang, Bronco and Explorer.', money: 'Sells trucks and SUVs through dealers. Pickup trucks earn far more per vehicle than small cars.' },
  { symbol: 'GM', name: 'General Motors', kind: 'stock', sector: 'autos', michigan: 'Detroit', about: 'Makes Chevrolet, GMC, Buick and Cadillac vehicles.', money: 'Sells vehicles through dealers and lends money to buyers through GM Financial.' },
  { symbol: 'STLA', name: 'Stellantis', kind: 'stock', sector: 'autos', michigan: 'Auburn Hills', about: 'Makes Jeep, Ram, Dodge and Chrysler, plus European brands like Fiat and Peugeot. Its North American headquarters is in Auburn Hills.', money: 'Ram trucks and Jeeps sold in North America earn a large share of its profit.' },
  { symbol: 'TSLA', name: 'Tesla', kind: 'stock', sector: 'autos', about: 'Makes electric cars and batteries that store energy for homes and power companies.', money: 'Most money comes from selling cars. Investors also price in hopes for self driving cars and robots.' },
  { symbol: 'DAL', name: 'Delta Air Lines', kind: 'stock', sector: 'autos', about: 'The airline with one of its biggest hubs at Detroit Metro Airport.', money: 'Sells plane tickets, and earns a lot from its credit card deal with American Express.' },

  // Banks and payments
  { symbol: 'JPM', name: 'JPMorgan Chase', kind: 'stock', sector: 'money', about: 'The largest bank in the United States, including Chase checking accounts and credit cards.', money: 'Lends money at a higher interest rate than it pays savers, and charges fees for banking services.' },
  { symbol: 'V', name: 'Visa', kind: 'stock', sector: 'money', about: 'Runs the network that moves money when someone taps or swipes a Visa card.', money: 'Collects a tiny fee on each purchase. It does not lend money itself.' },
  { symbol: 'MA', name: 'Mastercard', kind: 'stock', sector: 'money', about: 'Runs the network behind Mastercard credit and debit cards.', money: 'Collects a tiny fee every time a Mastercard is used.' },
  { symbol: 'BRK-B', name: 'Berkshire Hathaway', kind: 'stock', sector: 'money', about: 'Warren Buffett built it. It owns GEICO, Dairy Queen, Duracell and a railroad, plus large shares of other companies.', money: 'Insurance, railroads and energy companies it owns send their profits back to Berkshire.' },
  { symbol: 'RKT', name: 'Rocket Companies', kind: 'stock', sector: 'money', michigan: 'Detroit', about: 'Runs Rocket Mortgage, one of the biggest home loan lenders in the country.', money: 'Earns fees when people take out or refinance home loans. Business rises when interest rates fall.' },

  // Health
  { symbol: 'JNJ', name: 'Johnson & Johnson', kind: 'stock', sector: 'health', about: 'Makes prescription medicines and medical devices used in surgery.', money: 'Sells medicines to pharmacies and hospitals. Its patents protect each medicine for a limited number of years.' },
  { symbol: 'PFE', name: 'Pfizer', kind: 'stock', sector: 'health', about: 'Makes prescription medicines and vaccines.', money: 'Sells medicines while their patents last, then has to replace them with new ones.' },
  { symbol: 'LLY', name: 'Eli Lilly', kind: 'stock', sector: 'health', about: 'Makes insulin and the weight loss and diabetes drugs Mounjaro and Zepbound.', money: 'Sells prescription medicines. Demand for its weight loss drugs drove much of its recent growth.' },
  { symbol: 'SYK', name: 'Stryker', kind: 'stock', sector: 'health', michigan: 'Portage', about: 'Makes hip and knee replacements, surgical tools and hospital beds.', money: 'Sells equipment and implants to hospitals.' },

  // Energy and industry
  { symbol: 'XOM', name: 'Exxon Mobil', kind: 'stock', sector: 'industry', about: 'One of the largest oil and gas companies in the world.', money: 'Pumps oil and gas and refines it into gasoline. Its profits rise and fall with the price of oil.' },
  { symbol: 'BA', name: 'Boeing', kind: 'stock', sector: 'industry', about: 'Builds passenger jets like the 737 and 787, plus military aircraft.', money: 'Airlines pay for planes as they are delivered, years after ordering them.' },
  { symbol: 'CAT', name: 'Caterpillar', kind: 'stock', sector: 'industry', about: 'Makes bulldozers, excavators and mining trucks.', money: 'Sells heavy machines and parts. Sales rise when construction and mining are busy.' },
  { symbol: 'UPS', name: 'UPS', kind: 'stock', sector: 'industry', about: 'Delivers packages with its brown trucks and cargo jets.', money: 'Charges by the package. Online shopping keeps its trucks full.' },
  { symbol: 'DOW', name: 'Dow', kind: 'stock', sector: 'industry', michigan: 'Midland', about: 'Makes plastics and chemicals that go into packaging, paint and car parts.', money: 'Sells materials to other manufacturers. Its profits follow the price of oil and gas, which it uses as raw material.' },
  { symbol: 'WHR', name: 'Whirlpool', kind: 'stock', sector: 'industry', michigan: 'Benton Harbor', about: 'Makes Whirlpool, Maytag and KitchenAid appliances.', money: 'Sells washers, refrigerators and stoves through stores like Home Depot and Lowe\'s.' },
  { symbol: 'DTE', name: 'DTE Energy', kind: 'stock', sector: 'industry', michigan: 'Detroit', about: 'Supplies electricity and natural gas to homes across southeast Michigan.', money: 'Customers pay monthly bills. The state of Michigan approves the rates it may charge.' },
  { symbol: 'DPZ', name: 'Domino\'s', kind: 'stock', sector: 'food', michigan: 'Ann Arbor', about: 'The pizza delivery chain.', money: 'Franchise owners run most stores and pay Domino\'s a share of sales, plus they buy their dough and supplies from Domino\'s.' },

  // Funds
  { symbol: 'SPY', name: 'S&P 500 fund', kind: 'etf', sector: 'fund', about: 'One share holds a small slice of 500 of the largest American companies.', money: 'It does not earn money itself. Its price rises and falls with those 500 companies together.' },
  { symbol: 'QQQ', name: 'Nasdaq 100 fund', kind: 'etf', sector: 'fund', about: 'One share holds slices of the 100 largest companies on the Nasdaq exchange, heavy in technology.', money: 'Moves with big tech names like Apple, Microsoft and Nvidia.' },
  { symbol: 'DIA', name: 'Dow Jones fund', kind: 'etf', sector: 'fund', about: 'One share follows the 30 companies in the Dow Jones Industrial Average.', money: 'Moves with those 30 companies. Higher priced stocks count for more in the Dow.' },
  { symbol: 'VTI', name: 'Total stock market fund', kind: 'etf', sector: 'fund', about: 'One share holds slices of nearly every public company in the United States, thousands of them.', money: 'Moves with the whole American stock market.' },
  { symbol: 'GLD', name: 'Gold fund', kind: 'etf', sector: 'fund', about: 'Each share is backed by real gold stored in a vault.', money: 'Moves with the price of gold. Gold pays no dividend, so the price is the whole return.' },

  // Crypto
  { symbol: 'BTC-USD', name: 'Bitcoin', kind: 'crypto', sector: 'crypto', about: 'A digital currency with no bank or government behind it. Only 21 million bitcoins can ever exist.', money: 'Bitcoin earns nothing. Its price is whatever buyers will pay, so it can rise or fall a lot in a single day. It trades all day, every day, including weekends.' },
  { symbol: 'ETH-USD', name: 'Ethereum', kind: 'crypto', sector: 'crypto', about: 'A digital currency whose network also runs programs and apps.', money: 'Ether earns nothing by itself. Its price comes from demand to use the network and from people betting it will rise. It trades all day, every day.' },
];

export const BENCHMARK = 'SPY';

export const bySymbol = new Map(UNIVERSE.map((item) => [item.symbol, item]));

export function isCrypto(symbol) {
  return /-USD$/.test(symbol);
}

export function normalizeSymbol(raw) {
  const s = String(raw || '').trim().toUpperCase().replace(/\./g, '-');
  return /^[A-Z][A-Z0-9-]{0,9}$/.test(s) ? s : '';
}
