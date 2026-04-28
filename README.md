# Fact Check Application

A full-stack application built with React, Vite, Express, and Firebase. This app uses Gemini AI to verify claims and classify sources.

## How to Run This Application Locally

Follow these steps to set up and run the project on your local machine.

### 1. Prerequisites

Ensure you have the following installed:
- **Node.js** (version 18 or higher)
- **npm** (Node Package Manager, comes with Node.js)

### 2. Download the Project

- If you downloaded as a **ZIP**: Extract the files into a new folder.
- If you cloned via **GitHub**: Open your terminal and run `git clone <your-repo-link>`.

### 3. Install Dependencies

Open your terminal or command prompt, navigate to the project folder, and run:

```bash
npm install
```

This will download all the necessary libraries required for the app to function.

### 4. Configuration (Environment Variables)

Create a file named `.env` in the root directory (the same folder as `package.json`). You will need at least one key for the AI to work:

```env
GEMINI_API_KEY=your_api_key_here
```

> **Note:** The Firebase configuration is stored in `firebase-applet-config.json`. This is usually handled by the system, but you may need to ensure your Firebase project allows your local development URL (typically `http://localhost:3000`).

### 5. Running the Application

You can start the app in development mode by running:

```bash
npm run dev
```

The application will be accessible at **http://localhost:3000**.

### 6. Building for Production

To create a production-ready version of the app:

1. **Build the project:**
   ```bash
   npm run build
   ```
2. **Start the production server:**
   ```bash
   npm start
   ```

---

## Project Structure

- `src/`: Contains the React frontend code.
- `server.ts`: The Express backend server that handles API requests and Vite middleware.
- `firebase.rules`: Security rules for your Firestore database.
- `firebase-applet-config.json`: Firebase project credentials.
