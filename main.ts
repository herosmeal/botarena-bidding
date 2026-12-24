// Deterministic BotArena bidding strategy.
// (Comment-only revision: behavior unchanged.)
//
// How it chooses a bid:
// Capacity (24 units for 30 orders) is the scarce resource, so an order is
// only worth contesting when the margin room above cost, per capacity unit
// it would consume, beats a shadow price for capacity. That shadow price
// starts high and falls as the capacity left grows relative to the orders
// remaining: late in a duel, or with plenty of capacity left, almost any
// profitable order is taken; early, only high room-per-unit orders (typically
// small orders with high ceilings) are contested, preserving capacity for
// better ones. When it bids, it bids 45% of the way from the lowest valid
// bid (cost + 1) to the ceiling: low enough to undercut midpoint/ceiling
// style opponents and win the orders it cherry-picks, high enough to keep
// most of the margin on orders nobody else contests. From seat 2 it bids
// one point lower, since seat 1 wins equal bids. It passes whenever no
// valid bid exists (ceiling not above cost, or size above capacity left)
// and whenever the room per unit is below the shadow price.
//
// The strategy is a pure function of each input line: no randomness, no
// clock, no network, no state between lines, so two runs on the same input
// write identical bytes.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const COST_PER_UNIT = 3;
const TOTAL_ORDERS = 30;

function decide(
  order: number,
  size: number,
  ceiling: number,
  capacity: number,
  seat: number,
): string {
  const lowestValid = COST_PER_UNIT * size + 1;
  // No valid bid exists: must pass.
  if (size > capacity || ceiling < lowestValid) return "pass";

  const ordersLeft = TOTAL_ORDERS + 1 - order; // including this order
  const roomPerUnit = (ceiling - COST_PER_UNIT * size) / size;

  // Shadow price of one capacity unit, in points of margin room. It falls
  // as capacity per remaining order rises, and vanishes when the capacity
  // left could cover a typical share of every remaining order.
  let shadowPrice = 5.5 - 2 * (capacity / ordersLeft);
  if (capacity >= 3 * ordersLeft) shadowPrice = 0;
  if (roomPerUnit < shadowPrice) return "pass";

  let bid = lowestValid + Math.floor(0.45 * (ceiling - lowestValid));
  if (seat === 2) bid -= 1; // seat 1 wins ties, so undercut by one
  if (bid < lowestValid) bid = lowestValid;
  if (bid > ceiling) bid = ceiling;
  return String(bid);
}

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const inputName = readdirSync(inputDir).find((name) => name.endsWith(".in"));
if (!inputName) throw new Error("no input file in /input");
const id = inputName.slice(0, -".in".length);

const lines = readFileSync(`${inputDir}/${inputName}`, "utf8").split("\n");
const n = Number(lines[0]);
const answers: string[] = [];
for (let i = 1; i <= n; i++) {
  const [order, size, ceiling, capacity, seat] = lines[i].split(" ").map(Number);
  answers.push(decide(order, size, ceiling, capacity, seat));
}
writeFileSync(`${outputDir}/${id}.out`, answers.join("\n") + "\n");
