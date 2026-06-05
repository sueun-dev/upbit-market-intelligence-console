/**
 * Pure helpers for turning raw Upbit candle records (as stored in
 * saved_data/*.json) into the per-day series the market-data API serves.
 *
 * Upbit KRW-* candles are already denominated in KRW, so no currency
 * conversion is applied. The saved files contain intraday (4-hour, unit:240)
 * candles in newest-first order; this module collapses them into one point per
 * calendar day: trade value and volume are summed across the day, while the
 * price is the close of the latest candle of that day.
 */

export type DailyMarketDataPoint = {
  date: string;
  tradingValue: number;
  volume: number;
  price: number;
};

/** Shape of a single raw candle record from saved_data/*.json. */
export type RawUpbitCandle = {
  candle_date_time_kst: string;
  trade_price: number;
  candle_acc_trade_price: number;
  candle_acc_trade_volume: number;
  timestamp: number;
};

/**
 * Aggregate raw intraday candles into per-day points.
 *
 * - `tradingValue` and `volume` are summed across every candle of the day.
 * - `price` is taken from the candle with the greatest `timestamp` for the
 *   day (i.e. the daily close), regardless of the order rows appear in the
 *   source file.
 *
 * Input order is irrelevant; output is sorted ascending by date.
 */
export function aggregateDailyMarketData(candles: RawUpbitCandle[]): DailyMarketDataPoint[] {
  const dailyTimestamp = new Map<string, number>();
  const dailyData = new Map<string, DailyMarketDataPoint>();

  for (const item of candles) {
    const date = item.candle_date_time_kst.substring(0, 10);
    const existing = dailyData.get(date);

    if (!existing) {
      dailyData.set(date, {
        date,
        tradingValue: item.candle_acc_trade_price,
        volume: item.candle_acc_trade_volume,
        price: item.trade_price
      });
      dailyTimestamp.set(date, item.timestamp);
    } else {
      existing.tradingValue += item.candle_acc_trade_price;
      existing.volume += item.candle_acc_trade_volume;
      // Use the latest candle of the day as the daily close price.
      if (item.timestamp >= dailyTimestamp.get(date)!) {
        existing.price = item.trade_price;
        dailyTimestamp.set(date, item.timestamp);
      }
    }
  }

  return Array.from(dailyData.values()).sort((a, b) => a.date.localeCompare(b.date));
}
