# TrackMySpend – The Wisdom of Athena

TrackMySpend is a personal finance management application developed as a group project. It helps users record income and expenses, manage budgets, track savings goals, and understand their financial habits.

Inspired by Athena, the Greek goddess of wisdom and strategic thinking, TrackMySpend aims to turn everyday financial records into useful information for better financial decisions.

## Features

### Basic

- **User registration and login:** Users can create accounts and securely access their personal financial records.
- **Income and expense management:** Record transactions with amount, date, description, and transaction type.
- **Transaction categorisation:** Organise transactions into categories such as Food, Travel, Shopping, Education, and Entertainment.
- **Transaction history:** View recorded transactions in a structured list with filtering.
- **Financial overview:** Display total income, total expenses, and remaining balance.
- **Monthly budget:** Set a monthly spending limit and monitor spending against it.

### Advanced

- **Interactive expense visualisation:** View spending patterns through charts and category-wise expense summaries.
- **Category-wise budgets:** Set individual spending limits for categories and monitor budget usage.
- **Recurring transactions:** Manage repeated payments such as rent, subscriptions, and monthly bills.
- **Monthly comparisons:** Compare income, expenses, cash flow, and category spending across different months.
- **Budget notifications:** Receive notifications when spending approaches or exceeds budget limits.
- **Financial report export:** Export financial records and summaries for review.

### Financial Intelligence

- **Expense prediction:** Estimate upcoming expenses using available transaction patterns.
- **Unusual spending detection:** Identify transactions or spending changes that differ from typical activity.
- **Personalised saving recommendations:** Provide suggestions based on recorded financial activity.
- **Financial goal tracking:** Set savings goals and monitor progress.
- **Natural-language financial insights:** Ask questions about financial activity and receive understandable answers based on available financial data.

## Technology Stack

### Frontend

- React
- Vite
- JavaScript
- React Router
- Lucide React

### Backend

- Node.js
- Express
- Prisma ORM
- PostgreSQL
- JWT-based authentication
- Zod for validation

## Project Structure

The project contains a frontend application and a backend API. The directory names below are illustrative; adjust them to match the repository.

```text
TrackMySpend/
├── frontend/        # React and Vite application
├── server/          # Express API and Prisma
└── README.md
```

## Getting Started

### Prerequisites

Install the following:

- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Viiiishakhaaa/TrackMySpend.git
cd TrackMySpend
```

### 2. Configure the backend

Navigate to the backend directory and install its dependencies:

```bash
cd server
npm install
```

Create a `.env` file in the backend directory and add the environment variables required by the application. For example:

```env
DATABASE_URL="your_postgresql_connection_string"
JWT_SECRET="your_jwt_secret"
PORT=5001
```

Use the variable names expected by the backend configuration. Do not commit real credentials or secrets.

### 3. Set up the database

Make sure PostgreSQL is running and that the database specified in `DATABASE_URL` exists.

Generate the Prisma client and apply the project's database migrations using the commands supported by its Prisma configuration. For a standard Prisma setup, these may be:

```bash
npx prisma generate
npx prisma migrate dev
```

If the repository uses a custom Prisma configuration or migration workflow, follow that configuration instead.

### 4. Start the backend

Run the development script defined in the backend `package.json`. For example:

```bash
npm run dev
```

### 5. Start the frontend

Open a second terminal and navigate to the frontend directory:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite in your browser.

> **Note:** Confirm the actual frontend/backend folder names and available npm scripts in the repository before using these commands.

## Environment Variables

The backend may require environment variables for database access, authentication, and server configuration.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used for authentication tokens |
| `PORT` | Backend server port |

Keep environment files private. Never upload database passwords, authentication secrets, or other credentials to GitHub.

## Usage

1. Register an account or log in.
2. Add income and expense transactions.
3. Assign categories to transactions.
4. Review the dashboard and transaction history.
5. Set monthly and category-wise budgets.
6. Create savings goals and monitor progress.
7. Manage recurring transactions.
8. Compare monthly financial activity and review available financial insights.
9. Export financial reports when needed.

## Security and Financial Disclaimer

TrackMySpend is designed to associate financial records with individual user accounts. Authentication and server-side access controls are used to protect user data.

The application provides financial tracking and informational insights. It is not a substitute for professional financial advice.

## Future Improvements

Potential future enhancements include:

- More advanced forecasting and spending-pattern analysis.
- Additional report formats and custom date ranges.
- Further accessibility and responsive-design improvements.
- Expanded testing and deployment options.

## Team

Developed as a group project.

## License

A license may be added to this repository if the project is intended to be distributed under specific reuse terms.
