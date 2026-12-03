# RedHope

RedHope is an AI-powered blood donation and blood supply coordination platform connecting blood donors, patients, hospitals, blood banks, NGOs, and healthcare organizations through a unified ecosystem. It consists of a NestJS API backend, a Next.js organization and admin web application, and a native Android mobile application for donors and patients, along with Jyoti AI assistance for natural-language blood discovery, request coordination, and operational insights.

## How to Run

### Database (PostgreSQL)

Start PostgreSQL using Docker Compose from the repository root:

```bash
make docker-up
```

To stop the database:

```bash
make docker-down
```

### Backend API

```bash
cd backend && npm install
make backend
```

### Web Client

```bash
cd web_client && npm install
make web
```

### Android App

Build the debug APK:

```bash
make android
```

Install on a connected device or emulator:

```bash
make android-install
```
