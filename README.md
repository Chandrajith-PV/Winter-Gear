# WinterGear

Multi-shop winter accessories rental marketplace for Kashmir.
React (Vite) frontend + AWS serverless backend (Cognito, API Gateway, Lambda, DynamoDB, S3).

```
wintergear/
├── frontend/   React app (MVC: views, controllers, services, models)
├── backend/    AWS SAM app (Lambda controllers -> services -> models, DynamoDB, Cognito)
└── shared/     seed-data.json for the mock API and the DB seed script
```

## Run the frontend (no AWS needed)
```bash
cd frontend
npm install
npm run dev        # http://localhost:5173, runs on mock data
```

## Backend
```bash
cd backend
npm install
npm test
sam build && sam deploy --guided
STAGE=dev AWS_REGION=ap-south-1 npm run seed
```
Copy the stack outputs into `frontend/.env.local` (see `frontend/.env.example`).

Requires Node.js 22+, AWS CLI v2 and AWS SAM CLI (backend only).
