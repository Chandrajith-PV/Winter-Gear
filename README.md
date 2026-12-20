# WinterGear – AWS-Powered Winter Gear Rental Marketplace

WinterGear is a cloud-based winter gear rental marketplace designed to make renting winter essentials easier for tourists visiting destinations such as Kashmir.

Instead of purchasing expensive winter equipment for a short trip, customers can discover local rental shops, browse products, check availability for their travel dates, and manage their bookings through one platform.

The platform also provides dedicated dashboards for rental shop owners and administrators.

## Problem Statement

Tourists visiting cold destinations often need winter essentials such as snow boots, jackets, gloves, and other accessories. Purchasing these items for a short trip can be expensive and inconvenient.

Finding reliable rental shops and checking whether the required products are available for specific dates can also be difficult.

WinterGear addresses this problem by connecting tourists with local rental shops through a centralized online marketplace.

## Key Features

### Customer

- Register and log in securely.
- Browse available rental shops.
- Explore winter gear products and product details.
- Select product sizes, quantities, and rental dates.
- Check product availability for selected dates.
- Add products to the cart and proceed to checkout.
- View booking and order details.
- Access booking QR codes.
- View or download invoices.
- Manage bookings and submit reviews.

### Shop Owner

- Register a rental shop.
- Manage shop information.
- Add, update, and manage rental products.
- Manage product sizes and inventory.
- Update stock availability for rental dates.
- View incoming bookings.
- Accept or reject booking requests.
- Manage pickup and return operations.
- Track rental inventory and damaged items.

### Administrator

- View platform statistics.
- Manage shop registrations and approvals.
- Manage customers.
- Moderate product listings.
- Monitor bookings and payment records.
- Manage administrative booking and refund operations.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js, JavaScript, CSS |
| Backend | Node.js |
| API | Amazon API Gateway |
| Serverless Compute | AWS Lambda |
| Database | Amazon DynamoDB |
| Authentication | Amazon Cognito |
| File Storage | Amazon S3 |
| Notifications | Amazon SNS |
| Infrastructure as Code | AWS SAM |
| Cloud Monitoring | Amazon CloudWatch |
| Version Control | Git and GitHub |

## AWS Architecture

WinterGear follows a serverless architecture using AWS services.

### Application Flow

1. Customers, shop owners, and administrators access the React web application.
2. Amazon Cognito handles user authentication.
3. The frontend communicates with the backend through Amazon API Gateway.
4. AWS Lambda executes backend application logic.
5. Amazon DynamoDB stores application data.
6. Amazon S3 provides object storage for uploaded files and invoice documents.
7. Amazon SNS provides the infrastructure for booking-related notifications.
8. AWS SAM defines and deploys the serverless backend infrastructure.
9. Amazon CloudWatch provides logs and monitoring for AWS services.

### AWS Services Used

**Amazon API Gateway**

Receives API requests from the frontend and routes them to the appropriate backend functions.

**AWS Lambda**

Runs backend operations such as retrieving products, checking availability, managing inventory, and processing bookings without requiring traditional server management.

**Amazon DynamoDB**

Stores application records, including users, shops, products, inventory, orders, bookings, payments, and reviews.

**Amazon Cognito**

Handles user registration, authentication, and role-based access for customers, shop owners, and administrators.

**Amazon S3**

Provides object storage for application files, including product images and invoice documents.

**Amazon SNS**

Provides a messaging topic that supports booking-related notification workflows. Actual message delivery depends on subscription configuration.

**AWS SAM**

Defines the serverless infrastructure and helps build, validate, package, and deploy the backend application.

## Project Structure

The repository is organized into frontend and backend components.

```text
Winter-Gear/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── config/
│   ├── .env.example
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── handlers/
│   │   ├── models/
│   │   ├── services/
│   │   └── utils/
│   ├── template.yaml
│   └── samconfig.toml.example
│
├── shared/
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

Install the following tools before running the project:

- Node.js and npm
- Git
- AWS CLI
- AWS SAM CLI

An AWS account with the required permissions is needed for deployment and live AWS integration.

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd Winter-Gear
```

### 2. Set Up the Frontend

Navigate to the frontend directory:

```bash
cd frontend
npm install
```

Create a local environment file by copying the example:

```bash
copy .env.example .env.local
```

Configure the required environment variables in `.env.local`:

```env
VITE_API_URL=
VITE_AWS_REGION=
VITE_COGNITO_USER_POOL_ID=
VITE_COGNITO_CLIENT_ID=
VITE_USE_MOCK=true
```

For local mock mode, keep `VITE_USE_MOCK=true`.

For live AWS integration, configure the API URL and Cognito settings supplied by your own deployment, and set `VITE_USE_MOCK=false`.

Start the frontend development server:

```bash
npm run dev
```

### 3. Set Up the Backend

Open another terminal and navigate to the backend source directory:

```bash
cd backend/src
npm install
```

### 4. Build and Validate the AWS Backend

Navigate back to the backend directory:

```bash
cd ..
```

Build the serverless application:

```bash
sam build
```

Validate the SAM template:

```bash
sam validate --lint
```

### 5. Deploy to AWS

Configure your own AWS CLI authentication and select your deployment region.

Package and deploy the application using AWS SAM:

```bash
sam deploy --guided
```

Follow the prompts to configure the deployment stack, region, and required deployment options.

After deployment, configure the frontend environment variables using the outputs generated by your own deployment.

**Important:** Never commit real environment files, AWS credentials, access keys, private configuration, or generated deployment files to GitHub.

## Demo Payment Mode

The current application uses a demo payment mode for the checkout workflow.

A live payment gateway integration is not included in the current implementation. Payment-related application flows should therefore be treated as demonstration functionality rather than real payment processing.

## Testing

The backend includes automated tests for application functionality.

Run the backend tests from the backend source directory:

```bash
cd backend/src
npm test
```

Build and validate the backend using AWS SAM before deployment.

## Security

The project follows basic security practices:

- Authentication through Amazon Cognito.
- Role-based authorization for protected operations.
- Environment variables for local configuration.
- Password management handled by Cognito.
- Sensitive configuration files excluded through `.gitignore`.
- AWS resources accessed through configured permissions.

Do not publish AWS credentials, private keys, access tokens, account-specific configuration, or real customer information.

## Current Scope and Limitations

- Payment processing currently uses demo mode; no live payment gateway is integrated.
- SNS provides notification infrastructure, but actual delivery requires configured and tested subscriptions.
- Scheduled reminder workflows using EventBridge are not included in the current implementation.
- Some AWS integrations and workflows may require additional configuration before use in another AWS environment.

## Future Improvements

- Integrate a real payment gateway.
- Complete and test notification delivery.
- Add scheduled rental reminders and reservation cleanup.
- Improve analytics and reporting for shop owners.
- Expand monitoring and operational logging.
- Improve deployment automation.

## AI Assistance

ChatGPT , claude  was used for development guidance, debugging assistance, and documentation support.

## Project Goal

WinterGear aims to simplify winter gear rentals for tourists while helping local rental shops manage their products, inventory, and bookings through a centralized cloud-based platform.

**Built with React, Node.js, and AWS serverless services.**