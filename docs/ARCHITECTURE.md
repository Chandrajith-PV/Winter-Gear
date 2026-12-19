# Architecture and folder structure

We use **MVC**, adapted to each side of the app. The rule everywhere is the same:
**views never talk to the network; data access never contains UI or business rules.**

## Frontend (`frontend/src`): React MVC

```
src/
├── main.jsx                 entry point (providers + router)
├── app/                     APP SHELL
│   ├── App.jsx              layout + merges the route files below
│   └── routes/
│       ├── customer.routes.jsx       Member 1
│       ├── shops.routes.jsx          Member 2
│       ├── booking.routes.jsx        Member 3
│       ├── paymentsAdmin.routes.jsx  Member 4
│       └── ProtectedRoute.jsx        login / role guard
├── config/                  env config (API url, Cognito ids, mock switch)
├── models/                  MODEL: constants + pure business rules (no React, no fetch)
│   ├── constants.js
│   └── cart.js              rental days, price maths, group by shop
├── services/                MODEL (data access): the only code that calls the network
│   ├── http.js              fetch wrapper (adds Cognito token)
│   ├── auth.service.js      Cognito sign up / in / out (mock when not configured)
│   ├── shop.service.js, product.service.js
│   └── mock/mockDb.js       fake backend driven by shared/seed-data.json
├── controllers/             CONTROLLER: hooks + context, connect views to services
│   ├── AuthContext.jsx, CartContext.jsx
│   ├── shop.controller.js, product.controller.js   (useShops, useProducts, ...)
│   └── useAsync.js
├── views/                   VIEW: only rendering
│   ├── layouts/             Navbar, Footer
│   ├── components/          reusable UI (cards, search bar, states)
│   └── pages/
│       ├── customer/        Member 1
│       ├── shops/           Member 2
│       ├── booking/         Member 3
│       └── payments-admin/  Member 4
└── styles/index.css
```

Data flow: `View -> Controller (hook) -> Service -> API` and business rules live in `models/`.
Imports use the alias `@/` (= `src/`), e.g. `import { useCart } from '@/controllers/CartContext'`.

### Adding a new feature (example: a "shop products" page)
1. `models/`: any rules or constants (e.g. stock validation).
2. `services/shop.service.js` or a new `services/<thing>.service.js`: API calls via `api()` from `http.js`.
3. `controllers/<thing>.controller.js`: hooks that call the service (`useAsync`).
4. `views/pages/<your-feature>/YourPage.jsx`: render only.
5. Register the route in **your own** `app/routes/*.routes.jsx` file.

## Backend (`backend/src`): serverless MVC

```
src/
├── controllers/   Lambda entry points: parse request, call a service, return response
├── services/      business rules (filtering, availability, payment checks)
├── models/        DynamoDB access only (one file per table)
├── middleware/    wrap.js (error handling), auth.js (Cognito claims, role checks)
├── utils/         db.js (DynamoDB client), response.js, errors.js
└── config/        table names from environment variables
```

Request flow: `API Gateway -> controller -> service -> model -> DynamoDB`.
To add an endpoint: model function, service function, controller export, then a function entry in `backend/template.yaml`.

## AWS pieces
Frontend (Amplify Hosting) -> Cognito login -> API Gateway (HTTP API, JWT authorizer) -> Lambda -> DynamoDB.
S3 for images and invoices, SNS and EventBridge for notifications and schedules, CloudWatch for logs.
