# Classly — Student Academic Management System

**Classly** is a full-stack mobile application developed to simplify and centralize academic activity management for students. It provides a single platform for managing subjects, assignments, attendance records, and personal academic information.

The application aims to reduce the need for maintaining academic information across multiple disconnected tools by bringing essential student management functionalities into one integrated system.

## Problem Statement

Students regularly manage multiple academic responsibilities, including keeping track of subjects, monitoring assignment deadlines, maintaining attendance records, and organizing personal information.

Managing these activities separately can make it difficult to maintain an organized overview of academic responsibilities.

Classly addresses this problem by providing a centralized mobile application where students can record, access, and manage their academic information efficiently.

## Project Objectives

- Develop a centralized platform for student academic management.
- Implement CRUD operations for academic records.
- Provide an integrated attendance tracking system.
- Enable assignment and deadline management.
- Implement secure user authentication and authorization.
- Establish communication between a mobile frontend and a backend REST API.
- Store and manage user-specific information using a database.
- Integrate device capabilities to support relevant application features.

## Core Modules

### 1. User Authentication and Authorization

Handles user registration, login, and authenticated access to application resources.

- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected backend routes.
- Secure authentication token storage.
- User-specific data access.

### 2. Academic Dashboard

Provides a centralized overview of the student's academic information and access to the application's primary modules.

### 3. Subject Management

Allows users to maintain their academic subjects.

- Create new subject records.
- Retrieve and view subject information.
- Update existing subject details.
- Delete subject records.

### 4. Assignment Management

Provides functionality for organizing and tracking academic assignments.

- Create and manage assignments.
- Store assignment details and deadlines.
- Update assignment information.
- Delete assignments.
- Support deadline reminders and notifications.

### 5. Attendance Management

Enables students to maintain and monitor attendance information.

- Record attendance.
- View attendance records.
- Track attendance information.
- Integrate location-based functionality.

### 6. Profile Management

Manages individual user information and account-related settings.

- View and update profile details.
- Profile picture management.
- Biometric authentication support.

## System Architecture

Classly follows a client-server architecture consisting of a React Native mobile application, a Node.js and Express backend, and a MongoDB database.

```text
             Mobile Application
             React Native + Expo
                     |
                     |
               Axios Requests
                     |
                     v
                REST API
              Node.js + Express
                     |
          -----------------------
          |          |          |
          v          v          v
      Routes    Middleware  Controllers
          |          |          |
          -----------------------
                     |
                     v
                Mongoose
                     |
                     v
                MongoDB Atlas
```

## Technology Stack

| Layer | Technologies |
|---|---|
| Mobile Development | React Native, Expo |
| Programming Language | JavaScript |
| Navigation | React Navigation |
| State Management | React Context API |
| API Communication | Axios |
| Backend Runtime | Node.js |
| Backend Framework | Express.js |
| Database | MongoDB Atlas |
| Data Modeling | Mongoose |
| Authentication | JWT, bcrypt |
| Secure Storage | Expo SecureStore, AsyncStorage |
| Device Integration | Expo Image Picker, Notifications, Location, Local Authentication |

## Application Workflow

1. A user registers or logs into the application.
2. The backend validates the credentials and manages authentication.
3. The application accesses protected resources using the authentication token.
4. The user interacts with the subject, assignment, attendance, and profile modules.
5. The frontend sends the corresponding requests to the backend REST APIs.
6. The backend processes the requests and performs the required database operations.
7. The resulting data is returned to the frontend and displayed to the user.

## Security and Data Management

The application incorporates security mechanisms to protect user accounts and academic information.

- Passwords are hashed before storage using bcrypt.
- JWT is used to authenticate requests.
- Protected routes restrict access to authenticated resources.
- Secure storage is used for authentication tokens.
- User-specific data access is maintained through backend authorization and database operations.

## Project Setup

### Prerequisites

- Node.js and npm
- MongoDB Atlas account
- Expo development environment
- Android device or emulator

### Repository Setup

```bash
git clone <YOUR_REPOSITORY_URL>
cd Classly
```

### Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file with the required configuration:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Start the backend using the start script defined in `package.json`.

### Frontend Setup

Open a separate terminal:

```bash
cd frontend
npm install
```

Configure the backend API base URL in the frontend configuration.

Start the Expo development server:

```bash
npx expo start
```

Follow the Expo instructions to run the application on an Android device or emulator.

## Project Scope

Classly is designed as an academic management application with a focus on essential student workflows. Its current scope includes authentication, subject management, assignment management, attendance tracking, profile management, backend API integration, and device-level feature integration.

The application is developed using a modular frontend-backend structure to keep responsibilities separated and make future maintenance and feature development easier.

## Future Scope

Potential enhancements include:

- Academic calendar integration.
- Advanced attendance analytics and reporting.
- Improved assignment scheduling.
- Academic progress tracking.
- Additional dashboard insights.

## Author

**Hetavi Panchotia**

