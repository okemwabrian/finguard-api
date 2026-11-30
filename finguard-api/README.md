# 🛡️ FinGuard AI — Enterprise Loan Origination & Automated Credit Risk Platform

[![CI Status](https://img.shields.io/badge/CI-Passing-brightgreen?logo=github-actions)]()
[![Java 21](https://img.shields.io/badge/Java-21%20LTS-orange.svg?logo=openjdk)]()
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.2.0-brightgreen.svg?logo=springboot)]()
[![React](https://img.shields.io/badge/Frontend-React%2019%20+%20Vite-61dafb.svg?logo=react)]()
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-336791.svg?logo=postgresql)]()
[![Google Gemini](https://img.shields.io/badge/AI-Gemini%203.8%20Flash-blueviolet.svg?logo=google)]()
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ed.svg?logo=docker)]()

**FinGuard AI** is a production-oriented, full-stack financial platform designed for commercial loan origination, compliance governance, and AI-accelerated credit risk underwriting. Built with **Spring Boot 4.2 (Java 21 Virtual Threads)**, **PostgreSQL 18**, and a modern **React frontend**, it bridges institutional banking controls with next-generation LLM intelligence.

---

## 🏗️ High-Level System Architecture

FinGuard AI decouples the client presentation layer, stateless backend security gateway, business domain state machine, and asynchronous external LLM evaluation:

```mermaid
flowchart TD
    subgraph ClientLayer["🖥️ Frontend Client (React + Vite)"]
        UI["React SPA Dashboard"]
        AuthUI["JWT Auth & Forced Reset"]
        LoanUI["Origination & Review Console"]
        AuditUI["Compliance Audit Explorer"]
    end

    subgraph SecurityGateway["🔒 API Gateway & Security"]
        Filter["JwtAuthenticationFilter"]
        Security["Spring Security 6 (RBAC + BCrypt 12)"]
        IDOR["IDOR & Access Control Guard"]
    end

    subgraph CoreServices["⚙️ Business Logic (Spring Boot 4.2 / Virtual Threads)"]
        FSM["Loan Finite State Machine"]
        UserService["User & Credential Service"]
        AuditSvc["AuditLogService (Atomic @Transactional)"]
        RiskEngine["CreditRiskService (Underwriting Engine)"]
    end

    subgraph Persistence["💾 Persistence Layer"]
        DB[("PostgreSQL 18 Database")]
        Hikari["HikariCP Connection Pool"]
    end

    subgraph AIService["🤖 Underwriting AI Engine"]
        Gemini["Google Gemini 3.8 Flash (Structured JSON)"]
        Fallback["Deterministic DTI Math Fallback"]
    end

    UI -->|HTTPS / JSON + Bearer Token| Filter
    Filter --> Security
    Security --> IDOR
    IDOR --> CoreServices
    CoreServices --> Hikari
    Hikari --> DB
    RiskEngine -->|Prompt Isolation| Gemini
    Gemini -.->|Timeout / Rate Limit| Fallback
    Fallback --> CoreServices
```

---

## 🔄 End-to-End Workflow & Separation of Duties

To prevent insider fraud and regulatory non-compliance, FinGuard enforces the **Four-Eyes Principle**:
1. Authenticated `USER`, `STAFF`, and `ADMIN` accounts can submit applications for themselves; staff can link a separate customer account when applying on that customer's behalf.
2. Applications are automatically scored in real time by **Google Gemini AI**.
3. `STAFF` and `ADMIN` independently review the application, score, and borrower financials.
4. A staff member **cannot review or approve loans they submitted**.

```mermaid
sequenceDiagram
    autonumber
    actor Staff as FinGuard Staff
    participant API as 🚀 Spring Boot API
    participant AI as 🧠 Google Gemini 3.8 Flash
    participant DB as 🗄️ PostgreSQL 18

    Note over Staff,API: 1. Loan Origination Phase
    Staff->>API: POST /api/loans (authenticated borrower account + loan details)
    API->>API: Verify account and sanitize input
    API->>AI: Assess Risk (XML-isolated Prompt, thinkingBudget: 0)
    alt Gemini Responds Successfully
        AI-->>API: JSON { riskScore: 25, riskLevel: "LOW", recommendation: "..." }
    else Gemini Offline or Rate-Limited (4s Timeout)
        API->>API: Trigger Deterministic DTI Mathematical Fallback
    end
    API->>DB: Save Loan (Status: PENDING, AI Scores attached)
    API->>DB: Insert LOAN_CREATED Audit Record
    API-->>Staff: 201 Created (PENDING loan response with AI evaluation)

    Note over Staff,API: 2. Review and Approval Phase
    Staff->>API: GET /api/loans (paginated list)
    API-->>Staff: Return loans for review
    Staff->>API: PATCH /api/loans/{id}/status (APPROVED or REJECTED)
    API->>API: Enforce separation of duties and validate transition
    API->>DB: Save APPROVED status and approvedAt
    API->>DB: Insert LOAN_APPROVED Audit Record
    API-->>Staff: 200 OK (approved loan; no funds disbursed)
    Staff->>API: PATCH /api/loans/{id}/disburse (approved amount)
    API->>DB: Save DISBURSED status and disbursedAt
    API-->>Staff: 200 OK (disbursed loan)
```

---

## 🚦 Strict Finite State Machine (FSM)

FinGuard records review approval separately from an explicit staff disbursement:

```mermaid
stateDiagram-v2
    [*] --> PENDING: Authenticated user submits application
    PENDING --> UNDER_REVIEW: Staff begins review (optional)
    PENDING --> APPROVED: Staff approves
    UNDER_REVIEW --> APPROVED: Staff approves
    UNDER_REVIEW --> REJECTED: Staff rejects
    APPROVED --> DISBURSED: Staff explicitly disburses full approved amount

    DISBURSED --> [*]
    REJECTED --> [*]
```

* **No Self-Approvals**: The submitter's User ID cannot equal the reviewer's User ID.
* **Separate Disbursement**: Approval records `approvedAt`; a separate staff action records the full approved amount, `DISBURSED`, and `disbursedAt`.
* **Roles**: `USER` is a borrower, `STAFF` handles loan review and disbursement, and `ADMIN` also manages users and system settings. Legacy role values map to these canonical roles.

---

## 🛡️ Enterprise Security & Hardening Features

```mermaid
flowchart LR
    subgraph DefenseDepth["🛡️ Defense in Depth Architecture"]
        direction TB
        A["1. BCrypt Cost 12 + Stateless JWT"] --> B["2. Forced First-Login Password Reset"]
        B --> C["3. IDOR Protection (Scoped Scans)"]
        C --> D["4. LLM Prompt Injection Isolation"]
        D --> E["5. Centralized RFC 7807 Exception Shield"]
    end
```

| Security Layer | Implementation Mechanism | Threat Mitigated |
|---|---|---|
| **Stateless Authentication** | JJWT (0.12.6) + `JwtAuthenticationFilter` | Session hijacking, CSRF |
| **Credential Hygiene** | `mustChangePassword=true` flag enforced on login | Default credential exploitation |
| **Separation of Duties** | `LoanService.reviewLoan()` identity validator | Internal loan fraud / collusion |
| **IDOR Protection** | `LoanService.getLoanById()` submitter ownership validation | Horizontal privilege escalation |
| **Prompt Injection Defense** | `systemInstruction` + XML boundary `<purpose>...</purpose>` | Adversarial prompt hijacking |
| **Information Leak Shield** | `GlobalExceptionHandler` returning `ApiErrorResponse` | Database schema / stack trace leaks |
| **DoS Prevention** | Spring Data `Pageable` on all list endpoints | Database memory starvation |

---

## 💻 Tech Stack

### Frontend (React SPA)
* **Framework**: React 19, TypeScript / JavaScript
* **Build Tool**: Vite (Instant HMR, optimized production chunks)
* **UI & Styling**: Tailwind CSS, Lucide React Icons
* **Data Fetching**: TanStack Query (React Query) / Axios
* **Routing**: React Router v7

### Backend (Spring Boot Core)
* **Runtime**: Java 21 LTS with **Project Loom Virtual Threads** (`spring.threads.virtual.enabled=true`)
* **Framework**: Spring Boot 4.2.0
* **Security**: Spring Security 6 (Stateless JWT, Role-Based Access Control)
* **ORM & Data**: Spring Data JPA, Hibernate 7, HikariCP (`open-in-view=false`)
* **Database**: PostgreSQL 18
* **AI Engine**: Google Gemini API (`gemini-3.8-flash` / `gemini-2.5-flash` via Spring `RestClient`)
* **Documentation**: Springdoc OpenAPI 3.2 / Swagger UI
* **Quality Assurance**: JUnit 5, Mockito, AssertJ, Spring Boot Test (14/14 automated tests passing)

---

## ⚡ Quick Start

### 1. Prerequisites
* **Java 21 JDK** installed
* **Node.js 20+** & npm installed
* **PostgreSQL 18** (or Docker)
* **Google Gemini API Key** (from [Google AI Studio](https://aistudio.google.com/))

---

### 2. Backend Setup

```bash
cd finguard-api

# Create local environment config from template
cp .env.example .env
```

Configure your `.env` file:
```env
DB_HOST=localhost
DB_NAME=finguard
DB_USER=postgres
DB_PASSWORD=your_db_password
JWT_SECRET=404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970
JWT_EXPIRATION_MS=86400000
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-3.8-flash
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:4200
MAIL_HOST=smtp.your-provider.com
MAIL_PORT=587
MAIL_USERNAME=your_smtp_username
MAIL_PASSWORD=your_smtp_password
MAIL_SMTP_AUTH=true
MAIL_SMTP_STARTTLS=true
```

SMTP credentials are required for admin email campaigns. Staff can view active borrower contact details; administrators can send a campaign to selected borrowers. Payment reminders include each borrower's total due/overdue installment amount and earliest due date.

Run tests and start the API:
```bash
# Run unit & integration test suite (14 tests)
./mvnw clean test

# Start the Spring Boot application
./mvnw spring-boot:run
```

* **API URL**: `http://localhost:8080`
* **Swagger UI (Interactive Docs & JWT Testing)**: `http://localhost:8080/swagger-ui/index.html`
* **Default Super Admin**: `admin@finguard.com` / `Admin@123`

---

### 3. Frontend Setup (React SPA)

```bash
cd ../finguard-web

# Install dependencies
npm install

# Start Vite development server
npm run dev
```

* **Frontend Dashboard**: `http://localhost:5173`
* Local API requests use `/api` and are proxied to `http://127.0.0.1:8080`.
* Verify the API and database at `http://127.0.0.1:8080/api/health`.

### Render + Neon and Vercel

Configure the Render API service with `DB_HOST`, `DB_PORT=5432`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, and `DB_SSL_MODE=require` for Neon, plus a strong `JWT_SECRET` and `JWT_EXPIRATION_MS`. Set `FRONTEND_URL` and/or `CORS_ALLOWED_ORIGINS` to the deployed Vercel site origin. Set `GEMINI_API_KEY` and optionally `GEMINI_MODEL` to enable general Gemini answers; the API can start without the Gemini key, but chat returns a clear configuration error.

In Vercel, set `VITE_API_URL` to the Render API origin (without `/api`) for Preview and Production, then redeploy so the value is included in the frontend build. The API root `/` is not public; use `/api/health` to check availability and database connectivity. Vercel's SPA fallback is not an API proxy.

---

### 4. Zero-Config Docker Deployment (Backend + PostgreSQL)

```bash
cd finguard-api
docker compose up --build -d
```

Spins up both PostgreSQL 18 and the multi-stage, non-root FinGuard API container.

---

## 📋 Complete API Reference

### 🔐 Authentication (`/api/auth`)
| Method | Endpoint | Required Role | Description |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public | Authenticates credentials and returns a signed JWT token. |
| `POST` | `/api/auth/google` | Public | Verifies the Google ID token audience and returns the standard login response. |
| `POST` | `/api/auth/change-password` | Authenticated | Mandatory first-login password reset (`mustChangePassword: true`). |

### 👥 Staff User Management (`/api/admin/users`)
| Method | Endpoint | Required Role | Description |
|---|---|---|---|
| `POST` | `/api/admin/users` | `ADMIN` | Creates a user or staff account with a canonical role. |
| `GET` | `/api/admin/users` | `ADMIN` | Returns a paginated list of users. |
| `PATCH` | `/api/admin/users/{id}/status` | `ADMIN` | Activates or suspends an account (self-suspension guarded). |

### 🌐 Public Site Settings and Assistant
| Method | Endpoint | Required Role | Description |
|---|---|---|---|
| `GET` | `/api/public/site-settings` | Public | Returns cached default-tenant contact details and up to 8 home-page image cards. |
| `PUT` | `/api/admin/site-settings` | `ADMIN` | Updates public contact details and image cards; changes are audited and the cache is evicted. |
| `GET` | `/api/ai/status` | Authenticated | Reports Gemini configuration without exposing the API key. |
| `POST` | `/api/ai/chat` | `USER`, `STAFF`, `ADMIN` | Answers general questions through the backend Gemini integration. |

### 👤 Staff Customer Care (`/api/staff/users`)
| Method | Endpoint | Required Role | Description |
|---|---|---|---|
| `GET` | `/api/staff/users` | `STAFF`, `ADMIN` | Paginated user directory with optional name/email search. |
| `GET` | `/api/staff/users/borrowers` | `STAFF`, `ADMIN` | Paginated active borrower picker with optional name/email search. |
| `POST` | `/api/staff/users` | `STAFF`, `ADMIN` | Creates a borrower account with a one-time generated password when none is provided. |
| `GET` | `/api/staff/users/{id}/overview` | `STAFF`, `ADMIN` | Customer profile, linked loans, and chronological audit activity. |
| `PATCH` | `/api/staff/users/{id}` | `STAFF`, `ADMIN` | Correct customer profile/contact fields and active status; changes are audited. |

### 📝 Loan Applications (`/api/loans`)
| Method | Endpoint | Required Role | Description |
|---|---|---|---|
| `POST` | `/api/loans` | `USER`, `STAFF`, `ADMIN` | Uses the authenticated account by default; staff may specify `borrowerId` to submit for another customer. |
| `GET` | `/api/loans` | `STAFF`, `ADMIN` | Returns paginated loans with borrower and reviewer details. |
| `GET` | `/api/loans/{id}` | `USER`, `STAFF`, `ADMIN` | Fetches a loan; borrower access is ownership-checked. |
| `PATCH` | `/api/loans/{id}/status` | `STAFF`, `ADMIN` | Reviews and approves or rejects a loan. |
| `PATCH` | `/api/loans/{id}/disburse` | `STAFF`, `ADMIN` | Explicitly disburses the approved amount and records `disbursedAt`. |

### 📜 Compliance & Audit Trail (`/api/audit-logs`)
| Method | Endpoint | Required Role | Description |
|---|---|---|---|
| `GET` | `/api/audit-logs` | `STAFF`, `ADMIN` | Paginated immutable audit trail across sensitive actions. |
| `GET` | `/api/audit-logs/loan/{loanId}` | `STAFF`, `ADMIN` | Paginated change history for a loan. |

---

## 🧪 Comprehensive Automated Test Coverage

FinGuard AI maintains an end-to-end test suite verified on every push by **GitHub Actions**:

```text
[INFO] Results:
[INFO] Tests run: 14, Failures: 0, Errors: 0, Skipped: 0
[INFO] ------------------------------------------------------------------------
[INFO] BUILD SUCCESS
```

* **`LoanServiceTest` (6 tests)**:
  * Real-time Gemini risk score integration & audit record generation.
  * Separation of duties enforcement (`IllegalStateException` on self-approval).
  * Terminal state immutability (cannot modify approved/rejected loans).
  * IDOR protection (`AccessDeniedException` when officer queries peer loans).
  * Global analyst query permissions.
* **`JwtServiceTest` (3 tests)**:
  * Token creation, claims extraction, signature verification, and expired token rejection.
* **`CreditRiskServiceTest` (2 tests)**:
  * Structured Gemini JSON candidate parsing.
  * Deterministic DTI fallback calculation on API downtime or rate-limiting.
* **`AuditLogServiceTest` (2 tests)**:
  * Atomic audit logging and paginated history filtering.
* **`FinguardApiApplicationTests` (1 test)**:
  * Full Spring Boot context startup & PostgreSQL connection health.

---

## 🤝 Contributing & License
Proprietary platform built for enterprise lending environments. Pull requests and feature suggestions are welcome.
