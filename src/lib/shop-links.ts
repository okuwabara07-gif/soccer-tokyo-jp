// 各ショップの検索ページへの広告リンク。画面側・サーバー側の両方から使う（秘密の値は置かない）。
export const RAKUTEN_AFFILIATE_ID = process.env.RAKUTEN_AFFILIATE_ID || "5253b9ed.08f9d938.5253b9ee.e71aefe8";
export const AMAZON_TAG = "haircolorab22-22";

export const amazonSearch = (q: string) => `https://www.amazon.co.jp/s?k=${encodeURIComponent(q)}&tag=${AMAZON_TAG}`;

export const rakutenSearch = (q: string) =>
  `https://hb.afl.rakuten.co.jp/hgc/${RAKUTEN_AFFILIATE_ID}/?pc=${encodeURIComponent(`https://search.rakuten.co.jp/search/mall/${encodeURIComponent(q)}/`)}`;

// 素のURL。広告リンクへの変換はサイト共通の LinkSwitch に任せる。
export const yahooSearch = (q: string) => `https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(q)}`;

// サイト内の価格比較。shoe=true でスパイク・トレシューだけに絞る。
export const hikakuUrl = (q: string, shoe = false) => `/hikaku?q=${encodeURIComponent(q)}${shoe ? "&shoe=1" : ""}`;
