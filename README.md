<div align="center">

# AVERON.
### Editorial Luxury Fashion & Modern E-Commerce Platform

[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white)](https://www.framer.com/motion/)
[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)

*Considered pieces for the way you move through the day.*

</div>

---

## ✨ Overview

**AVERON** is a full-stack, editorial-inspired fashion e-commerce application crafted with a refined luxury aesthetic. Built on the MERN stack with **Framer Motion** and interactive **3D UI showcases**, it combines minimalist visual storytelling with a complete shopping, map-assisted checkout, payment, and admin management experience.

---

## 🚀 Key Features

### 🎨 Storefront & Editorial Experience (`Frontend`)
- **Dual Theme Architecture:** Seamless **Light & Dark Mode** switching with balanced editorial typography, contrast, and adaptive map styling.
- **Interactive 3D & Motion UI:**
  - Auto-sliding 3D-tilt **Hero Showcase** with smooth text transitions.
  - Interactive **3D Coverflow** product gallery on the home page.
  - Parallax 3D tilt & subtle glare effects on product cards.
- **Map & Geolocation Integration:**
  - **Contact Page:** Embedded studio location map with automatic dark-mode theme adaptation.
  - **Smart Checkout Location Picker (`Leaflet` + `OpenStreetMap`):** One-click GPS auto-fill or interactive map pin selection that automatically populates street, city, state, postal code, and country fields.
- **Complete Shopping & Checkout Flow:**
  - Collection filtering, search, product size selection, and persistent cart management.
  - Multiple payment methods (**Razorpay**, **Stripe**, and **Cash on Delivery**) with idempotent order processing and order tracking.

### 🛠️ Admin Dashboard & Backend (`admin` & `Backend`)
- **Product Management:** Add, list, and manage apparel collections and inventory.
- **Order Administration:** View customer orders and update delivery statuses in real time.
- **Secure REST API:** JWT authentication for users and admins, structured controllers, middleware validation, and modular routes.

---

## 🧱 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS, Framer Motion, React Router, Axios, React-Parallax-Tilt, Leaflet & React-Leaflet |
| **Admin Panel** | React, Vite, Tailwind CSS, Axios |
| **Backend** | Node.js, Express.js, MongoDB, Mongoose, JWT, Multer / Cloudinary |
| **Payments** | Razorpay, Stripe, Cash on Delivery (COD) |

---

## 📂 Repository Structure

```text
AVERON/
├── Frontend/          # Customer-facing editorial storefront (React + Vite)
├── Backend/           # REST API, database models, auth & payment controllers
├── admin/             # Admin dashboard for catalog & order management
├── .gitignore         # Ignored environment files, dependencies & build artifacts
└── README.md          # Project documentation


⚙️ Getting Started Locally
Prerequisites
Node.js (v18+ recommended)

MongoDB (Local instance or MongoDB Atlas URI)

1. Clone the Repository
Bash
git clone [https://github.com/Aranyadev100/AVERON.git](https://github.com/Aranyadev100/AVERON.git)
cd AVERON
2. Configure Environment Variables
Create .env files inside Backend/, Frontend/, and admin/ using their respective .env.example templates:

Backend/.env: Database connection string, JWT secret, Cloudinary credentials, Stripe/Razorpay secret keys, and admin credentials.

Frontend/.env: VITE_BACKEND_URL and VITE_RAZORPAY_KEY_ID.

admin/.env: VITE_BACKEND_URL.

Note: Never commit .env files or private API keys to version control.

3. Install Dependencies & Run
Start Backend Server:

Bash
cd Backend
npm install
npm start
Start Storefront (Frontend):

Bash
cd Frontend
npm install
npm run dev
Start Admin Panel (admin):

Bash
cd admin
npm install
npm run dev
🤝 Author
Aranya Dev Karak

GitHub: @Aranyadev100
