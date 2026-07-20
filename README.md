# 💼 ExpenseFlow – Employee Expense Portal

A modern, full-featured employee expense management portal with **Gmail** and **Google Drive** integration.

## 🚀 Live Site
👉 [https://jok3ropinchatguys-tech.github.io/Expenses/](https://jok3ropinchatguys-tech.github.io/Expenses/)

## ✨ Features
- Employee expense submission with receipt upload
- Admin approval / rejection workflow
- **Google Drive** – auto-upload receipts to Drive folders
- **Gmail** – automated email notifications on approval/rejection
- Charts, analytics, audit logs
- Credit card management

## 🔗 Google Integration Setup
1. Open the app → go to **Settings** (admin login)
2. Click **Connect Gmail** → sign in with your Google account
3. Click **Connect Drive** → sign in with your Google account
4. Both will show ● Connected when authorized

## 📁 Drive Folder Structure
Receipts are automatically organized:
```
My Drive / ExpenseFlow Receipts / EXP-2026-0001_Employee_receipt.pdf
```

## 👤 Demo Login
- **Admin:** admin / admin123
- **Employee:** Any employee account

## 🛠 Tech Stack
- Vanilla HTML/CSS/JS (single file, zero build step)
- Google OAuth 2.0 (implicit flow)
- Gmail API v1
- Google Drive API v3
- Chart.js
