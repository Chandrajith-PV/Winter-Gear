# Setup guide

## 1. Install these tools (everyone)

| Tool | Why | Check |
|---|---|---|
| **Git** (git-scm.com) | version control | `git --version` |
| **Node.js 22 LTS or newer** (nodejs.org) | runs Vite/React and the backend tests; includes `npm` | `node -v` and `npm -v` |
| **VS Code** (code.visualstudio.com) | editor | |
| **GitHub account** | repo + pull requests | |

You do **not** install Vite globally. `npm install` inside `frontend/` installs it.
(Only if you ever start a brand new React app from scratch: `npm create vite@latest my-app -- --template react`.)

### Only for people who touch the backend / AWS (lead, and members 2 to 4 when they add endpoints)

| Tool | Why | Check |
|---|---|---|
| **AWS CLI v2** | talk to AWS from the terminal | `aws --version` |
| **AWS SAM CLI** | build and deploy the Lambda + DynamoDB + Cognito stack | `sam --version` |
| **Docker Desktop** (optional) | only for `sam local` testing | `docker --version` |

Install commands:
- **Windows:** download the MSI installers for AWS CLI v2 and SAM CLI from the AWS docs ("Install AWS CLI", "Install the AWS SAM CLI"). Or with winget: `winget install Amazon.AWSCLI` and `winget install Amazon.SAM-CLI`.
- **macOS:** `brew install awscli aws-sam-cli`
- **Linux:** follow the zip installers in the AWS docs for both tools.

Open a **new terminal** after installing so the commands are found.

## 2. Run the frontend (no AWS needed)
```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
```
It runs on mock data from `shared/seed-data.json`. Register a demo user and everything in Part 1 works.
Other commands: `npm run build` (production build), `npm run preview`.

## 3. Create the AWS account (lead, once)
1. Sign up at aws.amazon.com. Add a payment card (new accounts get free credits/free tier).
2. Sign in as root, turn on **MFA** for the root user.
3. Billing > **Budgets**: create a small monthly budget alert (e.g. 10 USD) so nothing surprises you.
4. IAM > Users > create `wintergear-admin`, attach `AdministratorAccess` (fine for a class project), create an **access key** (use case: CLI). Do not share it or commit it.
5. Create one IAM user per teammate the same way (or give them each their own).
6. Pick a region and stay on it. We use **ap-south-1 (Mumbai)**.

Connect the terminal:
```bash
aws configure
# AWS Access Key ID:     <from step 4>
# AWS Secret Access Key: <from step 4>
# Default region name:   ap-south-1
# Default output format: json
aws sts get-caller-identity     # should print your account id
```

## 4. Deploy the backend (lead)
```bash
cd backend
npm install
npm test                         # 5 tests, no AWS needed
sam validate --lint
sam build
sam deploy --guided              # stack name: wintergear-dev, region: ap-south-1, Stage: dev, accept the rest
```
`sam deploy` prints **Outputs**: `ApiUrl`, `UserPoolId`, `UserPoolClientId`.

Load the sample shops and products:
```bash
AWS_REGION=ap-south-1 STAGE=dev npm run seed       # Windows PowerShell: $env:STAGE="dev"; $env:AWS_REGION="ap-south-1"; npm run seed
```

## 5. Connect the frontend to AWS
```bash
cd frontend
cp .env.example .env.local        # Windows: copy .env.example .env.local
```
Fill in `.env.local` using the stack outputs:
```
VITE_API_URL=https://xxxx.execute-api.ap-south-1.amazonaws.com/dev
VITE_COGNITO_USER_POOL_ID=ap-south-1_xxxxxxxxx
VITE_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
VITE_AWS_REGION=ap-south-1
```
Restart `npm run dev`. The "Demo mode" notice on the login page disappears and real Cognito emails are sent for verification.

## 6. Make an admin or shop owner (lead)
New sign-ups are `CUSTOMER`. To promote someone (they must log out and in again):
```bash
aws cognito-idp admin-add-user-to-group --user-pool-id <UserPoolId> --username <email> --group-name ADMIN
aws cognito-idp admin-add-user-to-group --user-pool-id <UserPoolId> --username <email> --group-name SHOP_OWNER
```

## 7. Host the frontend on Amplify (later, after the first merge to main)
Amplify console > New app > GitHub > pick the repo > it detects a monorepo: set app root to `frontend`.
Add the four `VITE_*` variables under Environment variables. Then redeploy the backend with
`sam deploy --parameter-overrides Stage=dev FrontendOrigin=https://<your-amplify-domain>` so CORS allows it.

## Each teammate deploying their own copy (optional)
`sam deploy --guided` with Stage `dev-<yourname>` and stack name `wintergear-dev-<yourname>` creates a private copy of everything, so nobody breaks the shared one. Remember to `sam delete` it when finished.

## Troubleshooting
- `sam: command not found`: reopen the terminal, or the installer did not add itself to PATH.
- `AccessDenied` on deploy: your IAM user lacks permissions, or `aws configure` has the wrong keys.
- Login works but API returns 401/403: wrong `VITE_COGNITO_CLIENT_ID`, or token expired (log in again).
- CORS error in browser: add your frontend URL in `FrontendOrigin` and redeploy.
