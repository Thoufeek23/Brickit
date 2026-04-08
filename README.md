# Brickit

## What it is
Brickit is a comprehensive, full-stack business management system engineered specifically for brick manufacturing companies. It serves as a centralized digital hub to streamline and manage all operational aspects of the business. The platform provides dedicated modules to oversee companies, customers, employees, inventory/shops, vehicle logistics, financial transactions, and daily orders. It also features robust role-based access control (including Super Admin functionalities) to ensure data security and operational hierarchy.

## Tech Stack
This project is built using the **MERN** stack (MongoDB, Express.js, React, Node.js).

**Backend (Server)**
* **Runtime & Framework:** Node.js with Express.js
* **Database:** MongoDB with Mongoose (ODM)
* **Authentication:** JSON Web Tokens (JWT) for secure, stateless sessions
* **Task Scheduling:** Custom chron jobs (e.g., salary schedulers)

**Frontend (Client)**
* **Framework:** React
* **Styling:** Vanilla CSS
* **Routing:** React Router (Implicit for SPAs)
* **API Integration:** Fetch/Axios for RESTful communication

## How it is Built
Brickit is structured around a decoupled Client-Server architecture, separating the user interface from the business logic and data layer.

**1. RESTful Node.js Backend:**
The backend operates as an Express.js API server. It utilizes Mongoose to define strict data schemas for complex business entities (`Company`, `Customer`, `Employee`, `Order`, `Purchase`, `Shop`, `Transaction`, `User`, and `Vehicle`). Security is enforced via custom middleware (`auth.js`) that verifies JWTs before granting access to specific endpoints. The backend also includes automated scripts and scheduled jobs to handle recurring tasks like employee salary calculations. 

**2. Component-Driven React Frontend:**
The frontend is a Single Page Application (SPA) built with React. It is organized into modular directories corresponding to business functions (e.g., `/components/orders`, `/components/vehicles`, `/components/auth`). This modularity allows the application to dynamically render data-heavy dashboards, tables, and forms without reloading the page. It connects to the backend API to fetch real-time data and process user actions securely.

**3. Data Isolation and Access Control:**
The system is designed with a multi-tenant or multi-role mindset. Custom logic ensures that users only interact with the data they are authorized to see (e.g., specific company data or pending administrative requests), controlled by the backend's user modeling and authentication flow.
