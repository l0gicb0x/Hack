# NGO Emergency Relief Portal — Production Deployment Guide

This guide details the step-by-step deployment instructions for hosting the full-stack NGO Emergency Relief Portal on **Vercel** (Frontend), **Render** (Backend API & WebSockets), and **MongoDB Atlas** (Database).

---

## 1. MongoDB Atlas Database Setup (M0 Free Tier)

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a new project named `NGO Relief Portal` and launch an **M0 Free Cluster**.
3. Under **Database Access**, create a database user:
   - **Username**: `ngo_admin`
   - **Password**: `<secure_password>`
   - **Privileges**: `Read and write to any database`
4. Under **Network Access**, click **Add IP Address**:
   - Select **Allow Access from Anywhere** (`0.0.0.0/0`) for cloud deployment compatibility.
5. Under **Database Clusters**, click **Connect** -> **Drivers**:
   - Copy the MongoDB connection URI string:
     ```text
     mongodb+srv://ngo_admin:<password>@cluster0.mongodb.net/ngo_relief_db?retryWrites=true&w=majority
     ```

---

## 2. Backend Deployment on Render

1. Push your repository to GitHub / GitLab.
2. Sign in to [Render.com](https://render.com) and click **New +** -> **Web Service**.
3. Connect your repository and select the `server/` directory as the root folder (or use `render.yaml`).
4. Configure the Web Service:
   - **Name**: `ngo-relief-backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
5. Configure Environment Variables under **Environment**:
   | Variable | Value | Description |
   |---|---|---|
   | `NODE_ENV` | `production` | Production mode flag |
   | `PORT` | `5000` | Server listening port |
   | `MONGO_URI` | `mongodb+srv://ngo_admin:...` | MongoDB Atlas URI |
   | `JWT_SECRET` | `<generate-random-secret>` | Secret key for signing auth cookies |
   | `CLIENT_URL` | `https://ngo-relief-portal.vercel.app` | Vercel production URL for CORS |

6. Deploy the service and record your backend URL:
   `https://ngo-relief-backend.onrender.com`

---

## 3. Frontend Deployment on Vercel

1. Sign in to [Vercel](https://vercel.com) and click **Add New...** -> **Project**.
2. Import your GitHub repository.
3. Set **Root Directory** to `client`.
4. Build & Output Settings:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Configure Environment Variables:
   | Variable | Value |
   |---|---|
   | `VITE_API_URL` | `https://ngo-relief-backend.onrender.com/api` |
   | `VITE_SOCKET_URL` | `https://ngo-relief-backend.onrender.com` |

6. Click **Deploy**. Vercel will build the React single-page application (SPA) and apply SPA routing rewrite rules from `client/vercel.json`.

---

## 4. Verification Checklist

- [x] Access `https://ngo-relief-backend.onrender.com/api/health` — confirm HTTP 200 OK health response.
- [x] Access `https://ngo-relief-portal.vercel.app/` — verify React UI loads with dark-mode aesthetic.
- [x] Test public transparency page (`/public/donations`) without authentication.
- [x] Log in as `coordinator` or `admin` — test real-time Socket.IO notification badge updates.
- [x] Test CSV streaming export (`/api/analytics/export`).
