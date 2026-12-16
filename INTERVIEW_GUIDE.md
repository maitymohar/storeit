# StoreIt - Project Documentation for Interview

## 1. Project Overview
**StoreIt** is a modern, full-stack storage management solution (similar to Google Drive or Dropbox) that allows users to securely upload, organize, and share files. It is built with **Next.js 15**, **TypeScript**, and **Appwrite**.

### Key Features
*   **Authentication:** Secure Sign-up and Sign-in functionality using Appwrite Auth.
*   **Dashboard:** Real-time overview of storage usage, categorized by file type (Images, Documents, Media, etc.), with visual charts.
*   **File Management:**
    *   **Upload:** Drag-and-drop file uploading.
    *   **Organization:** Categorization, sorting (Date, Name, Size), and search functionality.
    *   **Actions:** Rename, Delete, and Share files with other users (via email).
    *   **Preview:** Thumbnail generation for various file formats.
*   **Responsive Design:** Fully responsive UI with a dedicated mobile navigation drawer and desktop sidebar.

---

## 2. Tech Stack

### Frontend
*   **Framework:** Next.js 15 (App Router)
*   **Language:** TypeScript
*   **Styling:** Tailwind CSS, `clsx`, `tailwind-merge`
*   **UI Library:** Shadcn/UI (Radix UI primitives), Lucide React (Icons)
*   **State/Form:** React Hook Form, Zod (Validation)
*   **Visualization:** Recharts (Storage usage charts)
*   **File Handling:** React Dropzone

### Backend & Infrastructure
*   **BaaS (Backend-as-a-Service):** Appwrite
    *   **Auth:** User authentication and session management.
    *   **Database:** Stores file metadata (Name, Size, Type, Owner, Shared Users).
    *   **Storage:** Stores the actual file blobs.
*   **Server Actions:** Next.js Server Actions for secure, server-side logic execution.

---

## 3. Architecture & Key Concepts

### A. Next.js App Router Structure
The project follows the modern Next.js 15 App Router architecture:
*   `app/(auth)`: Route group for authentication pages (keeps them separate from the main app layout).
*   `app/(root)`: The main application layout containing the Sidebar and Header.
*   `components/`: Reusable UI components (both presentational and logic-heavy).
*   `lib/actions`: **Server Actions** responsible for all data mutations and fetching.

### B. Server Actions (`lib/actions`)
Instead of traditional API routes, StoreIt uses Server Actions for better type safety and reduced client-side bundle size.
*   **`file.actions.ts`**: Handles file operations.
    *   `uploadFile`: Uploads binary to Appwrite Storage -> Creates Metadata Record in Appwrite Database -> Revalidates Path.
    *   `getFiles`: Fetches files with server-side filtering (Search, Sort, Type) using Appwrite Queries.
    *   `getTotalSpaceUsed`: Aggregates storage usage statistics.

### C. Appwrite Integration (`lib/appwrite`)
The project uses two types of Appwrite clients:
1.  **Session Client:** For operations requiring the current user's specific permissions (e.g., "My Files").
2.  **Admin Client:** For elevated operations if necessary (managed via API keys).

### D. Performance & UX Patterns
*   **Parallel Data Fetching:** The Dashboard uses `Promise.all` to fetch file lists and storage usage stats concurrently, reducing initial load time.
    ```typescript
    // Example from app/(root)/page.tsx
    const [files, totalSpace] = await Promise.all([
      getFiles(...),
      getTotalSpaceUsed(),
    ]);
    ```
*   **Optimistic Updates:** Uses `revalidatePath` (Next.js Cache) to instantly refresh UI after file operations (Upload, Rename, Delete) without a full page reload.

---

## 4. Database Schema (Appwrite)
The application relies on a `Files` collection with the following attributes:
*   `name`: String (File name)
*   `url`: String (Public URL)
*   `type`: String (document, image, video, audio, other)
*   `extension`: String (jpg, pdf, etc.)
*   `size`: Integer (Bytes)
*   `owner`: Relationship/String (User ID)
*   `users`: String[] (List of emails the file is shared with)
*   `bucketFileId`: String (Link to the storage bucket blob)

---

## 5. Running the Project Locally

### Prerequisites
*   Node.js & npm
*   Appwrite Account (Cloud or Self-hosted)

### Steps
1.  **Clone the repository:**
    ```bash
    git clone <repo_url>
    cd storedrive
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Environment Setup:**
    Create a `.env.local` file with the following keys:
    ```env
    NEXT_PUBLIC_APPWRITE_ENDPOINT="https://cloud.appwrite.io/v1"
    NEXT_PUBLIC_APPWRITE_PROJECT=""
    NEXT_PUBLIC_APPWRITE_DATABASE=""
    NEXT_PUBLIC_APPWRITE_USERS_COLLECTION=""
    NEXT_PUBLIC_APPWRITE_FILES_COLLECTION=""
    NEXT_PUBLIC_APPWRITE_BUCKET=""
    NEXT_APPWRITE_KEY=""
    ```

4.  **Run the development server:**
    ```bash
    npm run dev
    ```
    Open [http://localhost:3000](http://localhost:3000) with your browser.

---

## 6. Interview Talking Points
*   **Why Server Actions?** "I chose Server Actions to simplify the data flow. It allows us to call backend logic directly from components without manually setting up API endpoints, handling serialization, or managing extra `useEffect` hooks."
*   **Why Appwrite?** "It provides a robust, all-in-one backend solution (Auth, DB, Storage) which drastically reduced development time, allowing me to focus on the frontend UX and complex features like file handling."
*   **Challenge Solved:** "Handling file uploads efficiently. We used `react-dropzone` for the UI and streamed the file buffer directly to Appwrite Storage via the Admin Client to ensure secure and reliable uploads."
