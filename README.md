# DepEd School CMS - UMINGAN DISTRICT II Education Portal

Official DepEd School & District Content Management System (Pangasinan II - UMINGAN DISTRICT II).

## 🚀 Quick Start (1-Click Run)

Simply double-click **`run-system.bat`** in this folder! It will:
1. Start the ASP.NET Core API at `http://localhost:5109`
2. Start the React + Vite Web Portal at `http://localhost:5173`
3. Automatically launch your default web browser to the portal.

---

## 🔑 Default Sign-In Credentials

| Role | Email | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **Superintendent (Admin)** | `admin@deped.gov.ph` | `admin123` | District Schools CRUD, PSDS Profile Manager, Achievements, Hub Audit |
| **School Head (Don Montano Central IS)** | `principal.donmontano@deped.gov.ph` | `school123` | School Profile, Faculty Roster, School Monitoring, Document Submissions |
| **School Head (Umingan Central NHS)** | `principal.umingan@deped.gov.ph` | `school123` | School Profile, Faculty Roster, School Monitoring, Document Submissions |

*(Quick demo buttons are also built directly into the login screen).*

---

## 📦 System Architecture & Features

- **Backend API (`DepEdSchoolCMS.Api`)**:
  - ASP.NET Core 9.0 Web API with EF Core SQLite database (`schoolcms.db`).
  - Automatically initializes and seeds realistic UMINGAN DISTRICT II schools on startup.
  - Interactive Swagger API Explorer at `http://localhost:5109/swagger`.
  - Full CRUD REST endpoints for:
    - `/api/auth` (User authentication and roles)
    - `/api/schools` (District schools management)
    - `/api/posts` (News, announcements, events, feeds)
    - `/api/teachers` (School faculty and staff directory)
    - `/api/documents` (PSDS compliance and submission hub)
    - `/api/monitoring` (Student demographics and performance analytics)
    - `/api/psds` (Supervisor bio, honors, and credentials)

- **Frontend Portal (`DepEdSchoolCMS.Web`)**:
  - React 19 + Vite + Tailwind CSS.
  - Interactive District Schools Directory with 15 School Parameters (Learner Enrollees, Faculty Counts, Facilities, Special Curricular Programs).
  - Uniform DepEd School Organizational Chart & Faculty Roster.
  - Real-time School Monitoring & Demographics Charts.
  - PSDS Supervisor Honors & Achievements Showcase.
  - Multi-category Document & Report Submission Hub.
  - Fully integrated with the ASP.NET Core SQLite API with resilient offline fallbacks.

---

## 🛠️ Manual Execution

If you prefer running via terminal:

### Run Backend API:
```powershell
cd DepEdSchoolCMS.Api
dotnet run
```
API runs at: `http://localhost:5109`  
Swagger UI: `http://localhost:5109/swagger`

### Run Frontend Web:
```powershell
cd DepEdSchoolCMS.Web
npm run dev
```
Web Portal runs at: `http://localhost:5173`
