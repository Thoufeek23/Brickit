# Company Management System

## Overview

The Brickit application now includes a comprehensive company management system with role-based access control and user approval workflows.

## User Roles

### 1. Super Admin (Thoufeek23)

- **Username:** Thoufeek23
- **Capabilities:**
  - Create new companies
  - Assign company administrators
  - View all companies and their employees
  - Promote users to company admins
  - Full system access

### 2. Company Admin

- Manages a specific company
- **Capabilities:**
  - Approve/reject join requests from users
  - Access all company features (employees, customers, orders, shops, vehicles)
  - View pending join requests
  - Manage company data

### 3. Regular User

- Belongs to a specific company after approval
- **Capabilities:**
  - Access all company features
  - Cannot approve new users

### 4. Pending User

- Newly registered users waiting for company assignment
- **Capabilities:**
  - View list of available companies
  - Submit request to join a company
  - Wait for approval from company admin

## User Flow

### New User Registration

1. User creates an account via the register page
2. After registration, user is automatically redirected to company selection page
3. User browses available companies and submits a join request
4. User sees a waiting screen until approved

### Company Admin Workflow

1. Login to account
2. Navigate to "Pending Requests" in the sidebar menu
3. View all pending join requests
4. Approve or reject users

### Super Admin (Thoufeek23) Workflow

1. Login as Thoufeek23
2. Access the Super Admin Dashboard
3. View "Companies" tab to see all companies
4. Create new companies and assign first admin
5. View "Employees" tab for any company
6. Promote users to company admin role

## Key Features

### Company Selection

- New users see a grid of all available companies
- Each card shows:
  - Company name
  - Current admin
  - Creation date
- Users can request to join any company

### Pending Requests Management

- Company admins see a dedicated "Pending Requests" menu item
- Shows count of pending requests
- Displays user information (name, username, request date)
- One-click approve/reject buttons

### Super Admin Dashboard

- Two tabs: Companies and Employees
- Create companies with custom names
- Assign any registered user as company admin
- View all employees within any company
- Promote users to admin role

## Database Schema

### User Model

```javascript
{
  name: String,
  username: String (unique),
  password: String (hashed),
  secretPin: String (hashed),
  companyId: String (optional),
  role: Enum ['super_admin', 'company_admin', 'user', 'pending'],
  approvalStatus: Enum ['pending', 'approved', 'rejected'],
  requestedCompanyId: String,
  approvedBy: ObjectId,
  approvedAt: Date
}
```

### Company Model

```javascript
{
  name: String (unique),
  companyId: String (unique),
  adminUserId: ObjectId,
  createdBy: String,
  isActive: Boolean
}
```

## API Endpoints

### Company Management

- `GET /api/companies` - Get all active companies
- `POST /api/companies` - Create new company (super admin only)
- `POST /api/companies/request-join` - Request to join a company
- `GET /api/companies/pending-requests` - Get pending requests for company admin
- `POST /api/companies/approve-user` - Approve/reject user (admin only)
- `GET /api/companies/:companyId/employees` - Get company employees (super admin)
- `POST /api/companies/make-admin` - Promote user to admin (super admin)
- `GET /api/companies/all-details` - Get all companies (super admin)

## Security Features

1. **Role-Based Access Control:** Different capabilities based on user role
2. **Approval Workflow:** Users must be approved before accessing company data
3. **Super Admin Restriction:** Thoufeek23 username is hardcoded as super admin
4. **Company Isolation:** Users can only access data from their approved company

## Migration

Existing users have been automatically migrated:

- **Thoufeek23** → Super Admin
- **Users with companyId** → Company Admin (first company created)
- **Other users** → Regular Users in their existing companies

## Frontend Components

- `CompanySelection.js` - Company browsing and join requests
- `SuperAdmin.js` - Super admin dashboard
- `PendingRequests.js` - Admin approval interface
- Updated `App.js` - Routing based on user role and status
- Updated `Home.js` - Added Pending Requests menu for admins

## Usage Instructions

### For New Users

1. Register an account
2. Select a company from the list
3. Click "Request to Join"
4. Wait for approval (check back later or contact admin)

### For Company Admins

1. Login to your account
2. Click "Pending Requests" in the sidebar
3. Review user requests
4. Click "Approve" or "Reject"

### For Super Admin (Thoufeek23)

1. Login as Thoufeek23
2. Click "Add Company" to create new companies
3. Enter company name and admin username
4. View any company's employees
5. Promote users to admin as needed

## Notes

- Phone numbers must be at least 10 digits
- Employee, customer, and shop names must be unique per company
- Validation errors are displayed in the UI, not as server errors
