# Part 2B handoff: shop products and stock

## Endpoints (all SHOP_OWNER only; shopId always comes from the caller's own shop)
| Method | Path | Request | Response |
|---|---|---|---|
| GET | /shops/mine/products | none | 200 `{ items: [product] }` (all statuses) |
| POST | /products | `{ name, category, description, sizes[], rentalPricePerDay, securityDeposit, images[] }` (optional `status`) | 201 product (status ACTIVE) |
| PUT | /products/{productId} | same fields as POST; `status` optional (omitted = keep current; `ACTIVE` reactivates) | 200 product |
| DELETE | /products/{productId} | none | 200 product with `status: "INACTIVE"` |
| PUT | /stock | `{ productId, size, from, to, quantity }` | 200 `{ stockKey, productId, size, from, to, days, totalQuantity }` |
| GET | /stock?productId=&size=&from=&to= | query | 200 `{ stockKey, productId, size, from, to, items: [record] }` (dates with no record are absent) |
| POST | /stock/damaged | `{ productId, size, from, to, quantity }` | 200 `{ stockKey, productId, size, from, to, days, removed }` |

Errors: 400 validation, 403 not a SHOP_OWNER, 404 no shop / product not in your shop (someone else's product looks the same as a missing one), 409 would go below reserved + rented.

Product: `productId` = "P" + 8 uppercase hex, plus the Products-table fields only (no extra attributes).

## Inventory record (one item per date)
```
stockKey          "SHOP#<shopId>#PRODUCT#<productId>#SIZE#<size>"   (partition key)
rentalDate        "YYYY-MM-DD"                                       (sort key)
totalQuantity     number
reservedQuantity  number (0 for new dates)
rentedQuantity    number (0 for new dates)
availableQuantity totalQuantity - reservedQuantity - rentedQuantity
updatedAt         ISO timestamp
```
Rules: range max 366 days, dates must be real calendar dates, from <= to. Set stock: quantity is a whole number 0..10000; total below reserved + rented on any date -> 409, nothing written. Damaged: quantity 1..10000, every date needs an existing record (else 400), total - N must stay >= reserved + rented on every date (else 409, nothing written). Writes use BatchWriteItem in chunks of 25 with retry of unprocessed items.

## Mock mode
Works with no AWS. Products in localStorage `wg_mock_products`, stock in `wg_mock_inventory`, same validation and stock rules as the backend (shared pure rules in `models/stock.js` and `models/product.js`). The mock owner is the logged-in mock user's shop from `wg_mock_shops`.

## Known gaps
- Stock writes are read-then-BatchWrite (BatchWrite cannot hold conditions). If a booking reserves stock for a date in the instant between our read and write, that reservation count could be overwritten. Part 3 (bookings) should reserve with conditional/transactional writes, and this could then move to per-item conditional updates.
- A write that fails midway through several chunks can leave a partly updated range; running the same request again fixes it.
- "Mark damaged" rejects ranges where any date has no stock record, instead of skipping those dates.
- Extra limits beyond the brief: each size 1..20 characters and sizes must be unique; quantities max 10000.
- Image URL prefix check is backend-only (images only come from ImageUploader on the frontend).
- Products created in mock mode are not shown to customers (customer pages in mock mode still read only seed data).
- No frontend test runner exists in the repo, so frontend checks were `npm run build` plus a browser run of the mock flow.
- Files use CRLF like the rest of the repo. If `git apply` complains about whitespace on Windows, add `--ignore-whitespace`.
