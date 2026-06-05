import { describe, expect, it } from 'vitest';
import {
  aggregateDailyMarketData,
  type RawUpbitCandle
} from '../src/utils/marketDataAggregation';

/**
 * Two intraday (4-hour) KRW-1INCH candles for the same KST day, in the
 * newest-first order that saved_data/*.json files use. trade_price /
 * candle_acc_trade_price are already in KRW.
 */
const sameDayNewestFirst: RawUpbitCandle[] = [
  {
    // newest candle of the day (its close is the daily close)
    candle_date_time_kst: '2025-08-31T21:00:00',
    trade_price: 350.0,
    candle_acc_trade_price: 69_353_000,
    candle_acc_trade_volume: 200_000,
    timestamp: 1756670400000
  },
  {
    // earlier candle of the same day
    candle_date_time_kst: '2025-08-31T01:00:00',
    trade_price: 342.0,
    candle_acc_trade_price: 81_428_155,
    candle_acc_trade_volume: 240_000,
    timestamp: 1756598400000
  }
];

describe('aggregateDailyMarketData', () => {
  it('keeps KRW prices as-is (no 1330x USD->KRW inflation)', () => {
    const [day] = aggregateDailyMarketData(sameDayNewestFirst);

    // Price stays at the candle value, not value * 1330.
    expect(day.price).toBe(350.0);
    expect(day.price).toBeLessThan(1000); // 342*1330 would be ~454,860
    // Trade value is the plain sum of the day's candle values (no conversion).
    expect(day.tradingValue).toBe(69_353_000 + 81_428_155);
  });

  it('uses the latest candle of the day as the daily close price', () => {
    const [day] = aggregateDailyMarketData(sameDayNewestFirst);

    // Despite the earlier (01:00) candle appearing later in file order, the
    // close must come from the newest (21:00) candle.
    expect(day.date).toBe('2025-08-31');
    expect(day.price).toBe(350.0);
    // Volume is summed across the day.
    expect(day.volume).toBe(200_000 + 240_000);
  });

  it('produces one ascending-by-date point per day', () => {
    const multiDay: RawUpbitCandle[] = [
      {
        candle_date_time_kst: '2025-09-01T05:00:00',
        trade_price: 360.0,
        candle_acc_trade_price: 10_000_000,
        candle_acc_trade_volume: 30_000,
        timestamp: 1756702800000
      },
      ...sameDayNewestFirst
    ];

    const result = aggregateDailyMarketData(multiDay);

    expect(result.map(d => d.date)).toEqual(['2025-08-31', '2025-09-01']);
    expect(result[1].price).toBe(360.0);
  });
});
