# WinterGear

**WinterGear** is a multi-shop online rental marketplace for winter
accessories in Kashmir, India. It connects tourists with local rental
shops so customers can discover products, compare rental options, check
date-based availability and manage reservations from one platform.

The project is built as a React frontend with an AWS serverless backend.
It is designed to support multiple independent shops: one customer order
can contain items from different shops, while each shop receives and
manages its own booking.

## Project goals

-   Make winter accessories easier for tourists to find and rent.
-   Help customers compare products and rental prices across shops.
-   Give rental shops a digital way to list products and manage stock.
-   Support date-based reservations and reduce the risk of overlapping
    bookings.
-   Keep customer orders separate from the individual shop bookings they
    contain.

## Main features

### Customer

-   Register and sign in.
-   Browse winter accessories and product details.
-   Discover rental shops and their products.
-   Add products to a cart.
-   Select rental dates, sizes and quantities.
-   Check availability for the selected rental period.
-   Create an order containing bookings from one or more shops.
-   View booking history and individual order details.
-   Cancel eligible pending reservations.

### Shop owner

-   Register and manage a shop profile.
-   Upload shop and product images.
-   Add and manage rental products.
-   Manage product stock and inventory.
-   View shop-related product and booking information supported by the
    current implementation.

### Platform and booking workflow

-   A customer can select products from multiple shops in one cart.
-   The system creates one customer order with separate shop bookings.
-   Inventory is checked for the selected rental dates before a
    reservation is created.
-   Reservation logic is designed to prevent bookings from exceeding
    available stock.
-   Mock mode is available for local development without connecting to
    AWS.

> **Implementation note:** The proposal also describes payment gateway
> verification, QR-code pickup, invoices, returns, security-deposit
> settlement, shop payouts and reviews. These are planned project
> capabilities; do not assume they are fully implemented unless the
> corresponding code and AWS services have been completed and tested.

## Technology stack

  Layer            Technologies
  ---------------- --------------------------------------------
  Frontend         React 19, Vite, React Router
  Backend          Node.js, AWS Lambda
  API              Amazon API Gateway HTTP API
  Authentication   Amazon Cognito
  Database         Amazon DynamoDB
  File storage     Amazon S3
  Infrastructure   AWS Serverless Application Model (AWS SAM)
  AWS SDK          AWS SDK for JavaScript

## Repository structure

``` text
WinterGear/
├── frontend/                 # React + Vite application
│   └── src/
│       ├── app/               # App setup and routes
│       ├── controllers/       # UI actions and feature controllers
│       ├── models/            # Constants and business rules
│       ├── services/          # API services
│       │   └── mock/          # Local mock-data services
│       ├── styles/            # Application styles
│       └── views/             # Pages and reusable components
├── backend/                  # AWS SAM serverless application
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── handlers/
│   │   ├── middleware/
│   │   ├── models/
│   │   └── services/
│   ├── scripts/              # Database seed script
│   ├── tests/                # Backend tests
│   └── template.yaml         # AWS SAM infrastructure definition
├── shared/                   # Shared seed data
├── docs/                     # Setup, architecture and team workflow docs
└── README.md
```

## Requirements

For frontend development:

-   Node.js 22 or newer
-   npm
-   Git
-   A code editor such as Visual Studio Code

For backend deployment to AWS:

-   AWS CLI v2
-   AWS SAM CLI
-   An AWS account with permissions to create the required resources
-   Docker Desktop (optional; useful for local SAM workflows)

## Run locally (mock mode)

You can run the frontend without an AWS account by using the built-in
mock services.

``` bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd Winter-Gear-main

cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

Mock mode is intended for local demonstration and development. It does
not create real AWS resources or perform real payment processing.

## Run the backend tests

From the repository root:

``` bash
cd backend
npm install
npm test
```

Other backend commands:

``` bash
npm run validate   # Validate the SAM template
npm run build      # Build the SAM application
npm run seed       # Insert the sample data into the configured DynamoDB tables
```

## Configure and deploy AWS backend

1.  Install and configure AWS CLI v2.
2.  Choose an AWS region and use the same region consistently for
    deployment and frontend configuration. The project setup guide uses
    `ap-south-1` (Mumbai).
3.  From the repository root, install backend dependencies and validate
    the template.
4.  Build and deploy the SAM application.

``` bash
cd backend
npm install
sam validate --lint
sam build
sam deploy --guided
```

Follow the prompts and choose a stack name (for example,
`wintergear-dev`) and your selected AWS region.

After deployment, note the stack outputs for the API URL, Cognito User
Pool ID and Cognito User Pool Client ID.

### Connect the frontend to AWS

Create a local environment file:

``` bash
cd ../frontend
cp .env.example .env.local
```

On Windows PowerShell:

``` powershell
Copy-Item .env.example .env.local
```

Update `.env.local` with the values from your AWS SAM deployment:

``` dotenv
VITE_API_URL=
VITE_COGNITO_USER_POOL_ID=
VITE_COGNITO_CLIENT_ID=
VITE_AWS_REGION=ap-south-1
VITE_USE_MOCK=false
```

Use the actual values from your deployed stack. Restart the Vite
development server after changing environment variables.

**Security:** Never commit `.env.local`, AWS access keys, secret keys or
other credentials to GitHub. Keep local environment files private.

## Seed sample data

After deploying the backend and configuring AWS credentials, run the
seed script from the `backend` directory:

``` bash
STAGE=dev AWS_REGION=ap-south-1 npm run seed
```

For Windows PowerShell:

``` powershell
$env:STAGE="dev"
$env:AWS_REGION="ap-south-1"
npm run seed
```

Make sure the stage and region match the resources created by your SAM
deployment.

## Development workflow

-   Create a separate Git branch for each feature.
-   Keep frontend UI code in `views`, feature logic in `controllers`,
    network calls in `services`, and pure business rules in `models`.
-   Keep AWS Lambda handlers thin and place application logic in backend
    controllers and services.
-   Add or update tests when changing backend behaviour.
-   Do not commit generated folders such as `node_modules/`, `dist/` or
    local environment files.

Example:

``` bash
git switch -c feature/your-feature
git add .
git commit -m "Add your feature"
git push -u origin feature/your-feature
```

## Documentation

Additional project documentation is available in the `docs/` directory:

-   `docs/SETUP.md` --- development environment and AWS setup.
-   `docs/ARCHITECTURE.md` --- application architecture.
-   `docs/GIT_WORKFLOW.md` --- team Git workflow.
-   `docs/HANDOFF.md` --- project handoff information.

## Project status

WinterGear is an academic/team project under development. Features and
deployment readiness may vary by branch. Verify the current code, run
the tests and confirm AWS configuration before presenting the
application as production-ready.

## Team

Add your team members, roles and contact details here.

## License

Add the license selected by your project team. If no license has been
selected, all rights remain with the respective copyright holders.
