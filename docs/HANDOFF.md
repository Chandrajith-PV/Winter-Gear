# Handoff log

Each member adds a section when they finish. The lead reviews, then refreshes the prompt for the next person.

## Part 1: Member 1, `feature/customer` (DONE, awaiting lead's AWS connection)
Built:
- Vite + React frontend in MVC structure (see ARCHITECTURE.md), with mock mode so it runs without AWS.
- Cognito-based register / confirm / login (mock fallback), role-aware `ProtectedRoute`.
- Shop list + search + location filter, shop detail, product list with search/category/shop/price filters, product detail with size, quantity and date selection.
- Cart: multi-shop, per-item dates, price breakdown (rent + refundable deposit), grouped per shop. Persists in localStorage.
- Backend SAM skeleton: Cognito pool + groups, post-confirmation trigger, all 8 DynamoDB tables with GSIs, HTTP API with JWT authorizer, public read endpoints (`GET /shops`, `/shops/{id}`, `/products`, `/products/{id}`), protected `GET /me`, seed script.
- Placeholder routes for Members 2 to 4 (`/shop/dashboard`, `/shop/register`, `/bookings`, `/checkout`, `/admin`).

Not done (belongs to others): shop/product writes, image upload, availability and booking, payments, admin.

## Part 2: Member 2, `feature/shops` (TODO)
See the prompt in the project Word document.
