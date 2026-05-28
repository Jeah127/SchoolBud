SchoolBud

A Modern Academic Tracker and Class Schedule Management Application

---

Short Description

SchoolBud is a cross-platform mobile application developed using React Native (Expo) and Firebase Firestore. The application is designed to help students efficiently manage class schedules, organize academic tasks, and improve productivity through a modern, responsive, and user-friendly interface.

---

Problem Statement

Students often experience difficulty managing changing schedules, classroom locations, instructor assignments, and academic responsibilities, especially in hybrid learning environments. Traditional scheduling methods can lead to missed classes, poor time management, and scheduling conflicts.

SchoolBud addresses these challenges by providing a centralized and cloud-synchronized academic tracker accessible anytime through mobile devices.

---

Target Users

High School and College Students

Students managing multiple academic subjects and varying class schedules.

Working Students

Students balancing academic responsibilities alongside work schedules who require accurate time management tools.

---

System Features

User Authentication

Secure user registration and login powered by Firebase Authentication.

Schedule Management (CRUD)

Users can:

Create schedules
Read schedules
Update schedules
Delete schedules

Interactive Calendar

Integrated monthly calendar using react-native-calendars for schedule tracking and academic planning.

Real-Time Synchronization

Firestore onSnapshot listeners provide automatic real-time updates without requiring manual refresh.

Custom Modals

Modern custom modal interfaces replace default system alerts for better user interaction and validation feedback.

Dark Mode Support

The application supports both Light Mode and Dark Mode themes to improve accessibility, reduce eye strain, and enhance visual experience.

Analytics Dashboard

The system includes an Analytics Dashboard that provides:

Total classes overview
Weekly schedule summary
Subject statistics
Upcoming schedule monitoring
Academic activity insights

---

Technologies Used

React Native
Expo
TypeScript
Firebase Authentication
Firebase Firestore
Expo Router
react-native-calendars

---

Midterm vs Final Features Comparison

Midterm Version

Mock authentication
Temporary local storage
Basic schedule display
Light mode only
Native system alerts

Final Version

Firebase Authentication integration
Firestore real-time database
Full CRUD functionality
Interactive calendar integration
Custom modal system
Dark Mode support
Analytics Dashboard
Modern responsive UI

---

Architecture / Folder Structure

src/

services/
screens/
components/
hooks/
models/

app/

Expo Router navigation structure

assets/

fonts
icons
images

README.md

project documentation

package.json

dependency manifest

---

Firebase/Firestore Collections Overview

schedules Collection

Each schedule document contains:

id (String)
userId (String)
day (String)
subject (String)
time (String)
room (String)
prof (String)
createdAt (Timestamp)

---

Security Rules Summary

rules_version = '2';

service cloud.firestore {
match /databases/{database}/documents {

match /schedules/{scheduleId} {

allow read, delete:
if request.auth != null &&
request.auth.uid == resource.data.userId;

allow create:
if request.auth != null &&
request.auth.uid ==
request.resource.data.userId;

}
}
}

The application ensures that users can only access and manage their own schedule records.

---

Setup & Installation Instructions

Clone Repository

git clone <repository_url>
cd schoolbud

Install Dependencies

npm install

Run Development Server

npx expo start

---

Build & Deployment Process

Android APK Build

eas build --platform android --profile preview

iOS Build

eas build --platform ios
---

Testing and Evaluation

The application was manually tested to validate:

Authentication flow
CRUD operations
Real-time synchronization
Navigation
Form validation
Error handling
Dark Mode switching
Dashboard functionality

The system successfully passed major functional testing requirements.

---

Future Improvements

Future versions may include:

Push notifications
Offline support
AI-assisted recommendations
Schedule sharing
Faculty-side management
Cloud messaging
Advanced analytics

---

Conclusion

SchoolBud successfully provides students with a modern academic scheduling platform that improves productivity, organization, and time management. Through React Native and Firebase integration, the project demonstrates cloud-based mobile application development, real-time database synchronization, secure authentication, and responsive user-centered design.
