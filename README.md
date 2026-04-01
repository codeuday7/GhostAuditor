# GhostAuditor

**AI-Powered Enterprise OSINT HUD**

## 🎓 The "First-Year" Highlight
**Developed by a team of First-Year Students for the [Hackathon Name] 2026.**

---

## 🚀 Overview
GhostAuditor is a next-generation Open Source Intelligence (OSINT) scanner designed to give enterprises unparalleled visibility into their exposed digital footprints. By combining deeply integrated intelligence engines with cutting-edge AI, GhostAuditor identifies, triages, and proactively recommends remediations for digital risks before they can be exploited.

## 🛠️ Tech Stack
-   **Frontend Engine**: Next.js 14
-   **Backend Architecture**: FastAPI
-   **Generative AI Synthesis**: Gemini 2.0 Flash
-   **Development Environment**: Trae IDE

## ✨ Key Features
-   **Comprehensive OSINT Capabilities**: Deep scanning across multiple attack vectors including DNS configuration intelligence, SSL/TLS certificate reconnaissance, and proactive HTTP security header analysis.
-   **AI Remediation Synthesis**: Integrates advanced language models to synthesize raw vulnerability data into actionable, easy-to-understand executive remediation reports.
-   **Intelligent Risk Scoring**: Employs predictive threat modeling to dynamically score asset vulnerabilities based on context, severity, and historical exploitation trends.
-   **Enterprise PDF Reporting**: Automated generation of white-labeled, audit-ready security reports.

## ⚙️ Setup Instructions

Follow these 3 simple steps to run GhostAuditor locally:

### 1. Configure the Backend (FastAPI)
Navigate to the \`/backend\` directory, set up your Python environment, install dependencies, and start the local API server.
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows use: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env      # Add your necessary API keys & configuration
uvicorn main:app --reload
```

### 2. Configure the Frontend (Next.js)
In a new terminal, navigate to the \`/frontend\` directory to install necessary packages and spin up the development interface.
```bash
cd frontend
npm install
npm run dev
```

### 3. Access the HUD
Open your browser and navigate to \`http://localhost:3000\` to access the GhostAuditor Cyber Command Center.
