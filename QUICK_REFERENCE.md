# 🚀 Quick Reference Guide

## System Overview
Your Brickit Employee Management System now features:
- ✅ Automatic monthly salary addition (1st of every month at 00:01)
- ✅ PDF transaction statements
- ✅ Complete employee management with pay/receive
- ✅ Transaction history tracking

---

## 🎯 Key Features

### Automatic Monthly Salaries
- **When:** 1st of every month at 00:01 AM
- **What:** Adds base salary to all employees automatically
- **Requirements:** Backend server must be running

### Employee Management
- Add/Edit/Delete employees
- Track balance (can go negative)
- Upload supporting documents
- Record date of joining and base salary

### Transactions
- **Pay:** Give money to employee (increases balance)
- **Receive:** Receive money from employee (decreases balance)
- **Salary:** Automatic monthly addition (automated)

### Reports
- Download transaction history as PDF
- Professional formatting with employee details
- Includes all transaction types

---

## 🖥️ Starting the Application

### Backend:
```powershell
cd Backend
npm start
```
**Expected output:**
```
Server running on port 5000
MongoDB Connected
🤖 Automated monthly salary scheduler is active
📅 Salaries will be added automatically on the 1st of every month at 00:01
```

### Frontend:
```powershell
cd frontend
npm start
```
**Opens:** http://localhost:3000

---

## 📁 Project Structure

```
Brickit/
├── Backend/
│   ├── index.js                    # Main server file
│   ├── jobs/
│   │   └── salaryScheduler.js      # 🤖 Automated salary cron job
│   ├── models/
│   │   ├── User.js                 # User authentication
│   │   ├── Employee.js             # Employee data
│   │   └── Transaction.js          # Transaction records
│   └── routes/
│       ├── auth.js                 # Login/register/forgot password
│       └── employees.js            # Employee CRUD operations
│
└── frontend/
    └── src/
        ├── App.js                  # Main app component
        ├── Home.js                 # Dashboard with sidebar
        ├── Employees.js            # Employee list
        ├── EmployeeDetail.js       # Individual employee view
        ├── Login.js                # Login page
        ├── Register.js             # Registration page
        └── ForgotPassword.js       # Password reset
```

---

## 🔑 Environment Variables

### Backend/.env
```
MONGO_URI=your_mongodb_connection_string
PORT=5000
JWT_SECRET=your_secret_key
```

---

## 📊 Database Collections

### users
- name, username, password (hashed), secretPin (hashed)

### employees
- name, address, phone, type, customType
- supportingDocuments[], dateOfJoining, baseSalary
- balance (current balance)

### transactions
- employeeId, type (pay/receive/salary)
- amount, balanceBefore, balanceAfter
- description, createdBy, createdAt

---

## 🎨 UI Features

### Login Page
- Username + Password + Secret PIN authentication
- Forgot password functionality

### Home Page
- Sidebar navigation: Dashboard, Employees, Customers, Shop, Vehicle
- User greeting and logout button

### Employees Page
- Grid of employee cards (green = positive balance, red = negative)
- Add Employee button
- Click card to view details

### Employee Detail Page
- Full employee information
- Current balance display
- Pay/Receive buttons (with PIN verification)
- Transaction history table
- Download PDF statement button
- Edit employee details

---

## 🛠️ Common Tasks

### Add New Employee:
1. Go to Employees page
2. Click "+ Add Employee"
3. Fill in all required fields
4. Upload documents (optional)
5. Click "Add Employee"

### Pay Employee:
1. Open employee detail page
2. Click "💸 Pay Employee"
3. Enter amount
4. Enter your secret PIN
5. Confirm

### Download Statement:
1. Open employee detail page
2. Click "📥 Download Statement"
3. PDF downloads automatically

---

## ⚠️ Important Notes

1. **Server Uptime:** The automated salary job only works when the backend is running
2. **MongoDB Connection:** Must be active for all features to work
3. **Secret PIN:** Required for login and transactions (security)
4. **Balance:** Can go negative (allows advance payments)
5. **Timezone:** Cron job uses Asia/Kolkata timezone (configurable)

---

## 🐛 Troubleshooting

### Backend won't start:
- Check MongoDB connection string in .env
- Ensure port 5000 is available
- Run `npm install` to install dependencies

### Frontend won't start:
- Ensure port 3000 is available
- Run `npm install` in frontend directory
- Check backend is running on port 5000

### Cron job not running:
- Check backend console for scheduler message
- Verify server is running at scheduled time
- Check `Backend/jobs/salaryScheduler.js` for errors

---

## 📚 Documentation Files

- **AUTOMATED_SALARY_SYSTEM.md** - Detailed cron job documentation
- **FEATURES_UPDATE.md** - Summary of implemented features
- **QUICK_REFERENCE.md** - This file

---

## 🎉 Next Steps (Future Enhancements)

- [ ] Customers section implementation
- [ ] Shop section implementation  
- [ ] Vehicle section implementation
- [ ] User roles (Manager, Admin, etc.)
- [ ] Email notifications for salary addition
- [ ] Backup and restore functionality
- [ ] Report generation and analytics
- [ ] Mobile responsive design improvements

---

**For detailed technical information, see the respective documentation files.**
