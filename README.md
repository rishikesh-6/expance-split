# SplitMate – Shared Expense Splitter
> Production-Ready MERN Stack Full-Stack Financial Web Application

SplitMate is a modern, fintech SaaS shared expense splitter designed for university academic evaluation and production-grade usage. It implements real database integration, JWT authentication, automated split calculation engines, graph-based debt simplification, and a responsive Tailwind CSS dashboard.

---

## 🌟 Key Features

1. **Fintech UI/UX Interface**
   - Professional clean color palette (Professional Blue `#2563eb`, Emerald `#10b981`, Rose `#f43f5e`, Slate `#0f172a`).
   - Dynamic dark / light mode toggle with state persistence.
   - Recharts visual spending analytics (Monthly trends bar chart & Category breakdown donut chart).
   - Fully responsive design engineered for mobile devices, tablets, and desktop viewports.

2. **Authentication & Authorization**
   - User Registration & Login with JWT session tokens and `bcrypt` 10-round salted password hashing.
   - Protected client and API routes with bearer token interception.
   - Profile management, custom default currencies (USD, EUR, GBP, INR, etc.), and password security update.
   - In-memory embedded MongoDB server fallback for zero-configuration instant evaluation on any laptop.

3. **Advanced Expense Splitting Engine**
   - **Equal Split (÷)**: Automatically divides total amount equally and adjusts 1-cent rounding remainders.
   - **Exact Amount Split ($)**: Allows custom monetary amounts per participant with strict balance validation.
   - **Percentage Split (%)**: Allows custom percentages verifying 100% total distribution.
   - **Unequal Split**: Granular custom allocations per member.

4. **Greedy Debt Simplification Engine**
   - Calculates real-time net balances for all members ($+\text{owed to user}, -\text{user owes}$).
   - Computes minimum transaction settlement graph to eliminate circular debts ($A \to B \to C$).
   - Full settlement audit trail (Cash, Venmo, UPI, Bank Wire, PayPal).

5. **Group Collaboration & Roles**
   - Group administration roles (`admin` and `member`).
   - Unique 8-character invite codes and direct invitation links.
   - Direct member search and adding.
   - Real-time group activity stream and audit log.

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js (v18+ recommended, built & verified on v24)
- npm

### 1. Start the Backend API Server
```bash
cd server
npm install
npm start
```
The server will automatically:
- Connect to MongoDB or bootstrap an embedded MongoDB memory instance.
- Seed demo fintech accounts, groups, and expenses.
- Listen on `http://localhost:5000`.

### 2. Start the Frontend Vite Client
In a new terminal window:
```bash
cd client
npm install
npm run dev
```
Open your browser to `http://localhost:5173`.

---

## 🔑 Demo Academic Evaluation Accounts

You can click any demo account directly on the login page or use these credentials:

| Name | Email | Password | Role in Demo |
| :--- | :--- | :--- | :--- |
| **Alex Rivera** | `alex@splitmate.io` | `password123` | Main Demo User (Admin of Lake Tahoe Trip) |
| **Sarah Chen** | `sarah@splitmate.io` | `password123` | Group Member (Admin of Flatmates Apt) |
| **Marcus Brody** | `marcus@splitmate.io` | `password123` | Group Member |
| **Priya Patel** | `priya@splitmate.io` | `password123` | Group Member |

---

## 🧪 Testing

Run backend unit and integration test suites:
```bash
cd server
npm test
```
All tests verify password hashing, split calculations, remainder allocations, and the greedy debt simplification engine.
