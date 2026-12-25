/**
 * MongoDB aggregation expressions for the active-sale predicate and the
 * effective selling price (sale price while a promotion is active, otherwise
 * the retail price).
 *
 * These are the aggregation-language equivalent of computeSaleState() in
 * Server/utils/serializers.js — the single source of truth for what the API
 * reports as a live promotion. Keeping the DB-side expressions in one module
 * lets the onSale filter, the min/max price filters, price sorting and the
 * aggregate pipeline all agree with the serialized response: a promotion is
 * active only when a sale price below retail is set and the current time
 * falls inside the optional start/end window.
 *
 * The same `now` instant must be threaded through a request so the count
 * query, the filter and the pipeline all evaluate the window consistently.
 */

function buildSaleActiveCondition(now = new Date()) {
  return {
    $and: [
      { $ne: ["$salePrice", null] },
      { $gt: ["$salePrice", 0] },
      { $lt: ["$salePrice", "$retailPrice"] },
      { $gt: ["$retailPrice", 0] },
      {
        $or: [
          { $eq: ["$saleStartDate", null] },
          { $lte: ["$saleStartDate", now] },
        ],
      },
      {
        $or: [
          { $eq: ["$saleEndDate", null] },
          { $gte: ["$saleEndDate", now] },
        ],
      },
    ],
  };
}

function buildEffectivePriceExpression(now = new Date()) {
  return {
    $cond: [buildSaleActiveCondition(now), "$salePrice", "$retailPrice"],
  };
}

module.exports = {
  buildEffectivePriceExpression,
  buildSaleActiveCondition,
};
