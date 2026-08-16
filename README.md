# 🚨 NGO Emergency Relief Portal

A full-stack emergency-response management platform designed to help NGOs coordinate disaster-relief operations from a single dashboard.

Built as a hackathon project around a localized flash-flood scenario, the platform brings campaigns, inventory, volunteers, donations, dispatches, notifications, analytics, and public transparency into one system.

## ✨ Core Features

- 📢 **Campaign management** for organizing relief efforts
- 📦 **Inventory tracking** and allocation
- 🚚 **Dispatch management** for relief resources
- 🤝 **Volunteer management** and shift assignments
- 💰 **Donation and donor tracking**
- 📊 **Analytics and dashboard views**
- 🔔 **Real-time notifications** with Socket.IO
- 🔐 **Authentication and role-based access control**
- 📄 **CSV/PDF reporting and exports**
- 🌐 **Public transparency pages**

## 🏗️ Architecture

```text
Hack/
├── client/          # React + Vite frontend
│   └── src/
├── server/          # Node.js + Express backend
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   └── utils/
├── DEPLOYMENT.md
└── README.md
```

## 🛠️ Tech Stack

- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Node.js, Express
- **Database:** MongoDB
- **Real-time:** Socket.IO
- **Authentication:** JWT-based authentication and role middleware
- **Testing:** Jest
- **Deployment:** Vercel + Render + MongoDB Atlas

## 🚀 Local Development

Install dependencies in both applications:

```bash
cd client
npm install

cd ../server
npm install
```

Start the frontend and backend using the development scripts defined in their respective `package.json` files.

> Check the environment-variable requirements before starting the production deployment.

## ☁️ Deployment

The repository includes a dedicated [`DEPLOYMENT.md`](./DEPLOYMENT.md) guide covering deployment with Vercel, Render, and MongoDB Atlas.

## 🧪 Testing

The backend includes tests covering areas such as role middleware, volunteer shift conflicts, and concurrent inventory allocation.

## 🎯 Project Goal

The goal is to demonstrate how a full-stack system can turn fragmented emergency-relief workflows into a coordinated digital platform that gives different users the tools and information they need during a crisis.

## 👨‍💻 Author

**Shriyan Nandy** — [@l0gicb0x](https://github.com/l0gicb0x)
