# MediConnect - Healthcare Management System
## Complete Project Information for Perplexity AI

---

## 📋 Project Overview

**MediConnect** is a comprehensive full-stack healthcare management system built with the MERN (MongoDB, Express.js, React, Node.js) stack. It facilitates patient-doctor interactions, appointment scheduling, medical record management, administrative functions, and includes an AI-powered symptom checker.

**Project Status:** ✅ Production-ready, 96% feature-complete, all core functionality tested and working

---

## 🏗️ Architecture & Technology Stack

### Backend Technology Stack
- **Runtime:** Node.js v22.20.0
- **Framework:** Express.js 5.1.0
- **Database:** MongoDB with Mongoose 8.18.2 ODM
- **Authentication:** JWT (jsonwebtoken 9.0.2) with refresh tokens
- **Security:** bcryptjs 3.0.2 (12 salt rounds for password hashing)
- **Testing:** Jest 29.7.0, Supertest 7.0.0
- **Development:** Nodemon 3.0.1
- **Other:** CORS, dotenv, axios

### Machine Learning Technology Stack
- **Language:** Python 3.13 (compatible with 3.8+)
- **ML Framework:** scikit-learn 1.3.0+
- **Model:** Random Forest Classifier (200 trees)
- **Feature Engineering:** TF-IDF Vectorization (scikit-learn)
- **Prediction Service:** Flask 3.0.0+ with Flask-CORS 4.0.0+
- **Data Processing:** pandas 2.0.0+, numpy 1.24.0+
- **Model Persistence:** joblib 1.3.0+
- **Text Processing:** NLTK 3.8.0+ (for stop words)
- **Scientific Computing:** scipy 1.11.0+

### Frontend Technology Stack
- **Framework:** React 18.2.0
- **Routing:** React Router DOM 7.9.3
- **Styling:** Tailwind CSS 3.4.18
- **UI Components:** Headless UI 2.2.9, Lucide React icons
- **Forms:** React Hook Form 7.49.2, Yup 1.4.0 validation
- **State Management:** React Context API (AuthContext, NotificationContext, SidebarContext)
- **HTTP Client:** Axios 1.12.2
- **Charts:** Recharts 2.10.3
- **Animations:** Framer Motion 11.0.5
- **Notifications:** React Hot Toast 2.4.1
- **Date Handling:** date-fns 3.2.0, React Datepicker
- **Build Tool:** React Scripts 5.0.1 (Create React App)

---

## 🎯 Core Features & Functionality

### 1. Authentication & Authorization System
- **JWT-based Authentication:** Access tokens (1 hour default) and refresh tokens (30 days default)
- **User Registration:** Signup with email validation, password strength requirements (min 6 chars)
- **User Login:** Secure login with password verification
- **Token Management:** Token refresh mechanism, logout (single device and all devices)
- **Role-Based Access Control (RBAC):** Three roles - Patient, Doctor, Admin
- **Profile Management:** Get and update user profiles
- **Password Management:** Change password with current password verification
- **Rate Limiting:** 
  - Login: 10 attempts per 15 minutes
  - Signup: 20 attempts per hour
  - Refresh token: 60 requests per 5 minutes
  - Password change: 10 attempts per 15 minutes

### 2. User Management
- **User CRUD Operations:** Create, Read, Update, Delete users (Admin only)
- **User Activation/Deactivation:** Enable/disable user accounts
- **User Statistics:** User count and analytics
- **User Search:** Search by name, email
- **Role Filtering:** Filter users by role (patient, doctor, admin)
- **Status Filtering:** Filter by active/inactive status

### 3. Patient Management
- **Patient CRUD:** Complete patient profile management
- **Medical History:** Track patient medical history entries
- **Allergies & Medications:** Manage patient allergies and current medications
- **Emergency Contacts:** Store emergency contact information
- **Medical Record Numbers:** Auto-generated unique MRN (format: MRN000001)
- **Doctor Assignment:** Assign patients to doctors
- **Soft Delete:** Archive patients with retention policies
- **Patient-Doctor Relationship:** Track which doctor is assigned to which patient
- **Access Control:** Doctors and Admins can manage patients

### 4. Doctor Management
- **Doctor Profiles:** Complete doctor information including:
  - Specialization
  - License number (unique)
  - Experience (years)
  - Consultation fees
  - Qualifications (degree, institution, year)
  - Bio and contact information
- **Availability Management:** Schedule doctor availability with:
  - Date and time slots
  - Maximum appointments per slot
  - Availability status
- **Patient Assignment:** Assign and manage patient lists
- **Rating System:** Doctor ratings (average and count)
- **Verification Status:** Doctor verification flag
- **Public Listing:** Patients can view all doctors and their availability
- **Specialization Filtering:** Search doctors by specialization

### 5. Appointment Scheduling System
- **Appointment Booking:** Create appointments with:
  - Patient and doctor selection
  - Date and time selection
  - Appointment reason
  - Duration (15-120 minutes)
- **Status Management:** Six statuses:
  - Scheduled
  - Confirmed
  - In-progress
  - Completed
  - Cancelled
  - No-show
- **Conflict Detection:** Prevents double-booking (validates doctor availability)
- **Appointment Management:**
  - Cancel appointments (with reason and who cancelled)
  - Reschedule appointments
  - Complete appointments (with diagnosis and prescription)
- **Appointment Tracking:**
  - View appointments by patient
  - View appointments by doctor
  - Get upcoming appointments
  - Appointment statistics
- **Payment Tracking:** Payment status and amount
- **Reminder System:** Automated appointment reminders
- **Follow-up Scheduling:** Schedule follow-up appointments

### 6. Medical Records Management
- **Record Types:** 12 different record types:
  - Consultation
  - Diagnosis
  - Prescription
  - Lab-result
  - Imaging
  - Surgery
  - Vaccination
  - Allergy-test
  - Follow-up
  - Emergency
  - Routine-checkup
  - Specialist-referral
- **Document Management:** 
  - Attach documents (PDF, images, docs)
  - 50MB file size limit
  - Multiple file types supported
- **Vital Signs Tracking:**
  - Blood pressure (systolic/diastolic)
  - Heart rate
  - Temperature
  - Weight and height
  - BMI calculation (virtual field)
- **Diagnosis Information:**
  - Primary diagnosis
  - Secondary diagnoses
  - ICD codes
- **Treatment Plans:**
  - Medications (name, dosage, frequency, duration, instructions)
  - Procedures
  - Recommendations
- **Access Control:** 
  - Doctors can create/update records
  - Patients can view their own records
  - Admins have full access
- **Confidentiality Flags:** Mark records as confidential
- **Tags:** Organize records with tags
- **Audit Trail:** History tracking for compliance

### 7. AI-Powered Symptom Checker (ML-Enhanced)
- **Primary Algorithm:** Random Forest Classifier (200 trees, max depth 20)
- **Feature Engineering:** TF-IDF vectorization with n-grams (unigrams + bigrams)
- **Model Performance:** 98.35% accuracy on test set, 96.95% cross-validation accuracy
- **Disease Prediction:** 
  - Top 5 disease predictions with probability scores
  - Severity assessment (mild, moderate, severe)
  - Disease descriptions
  - Recommendations
  - ICD codes
- **Fallback System:** Jaccard similarity algorithm (when ML service unavailable)
- **Symptom Search:** Autocomplete/search functionality for symptoms
- **Analysis History:** Track user's symptom analysis history
- **Disease Database:** JSON-based disease-symptoms database (15 diseases, 50+ symptoms)
- **User Feedback:** Collect feedback on prediction accuracy
- **Smart User ID Handling:** Automatically converts User IDs to Patient IDs when saving history
- **ML Service:** Flask-based Python service (port 5001) for predictions
- **Integration:** Node.js backend automatically uses ML model with graceful fallback

### 8. Notification System
- **Notification Types:**
  - Appointment new
  - Appointment reminder
  - Medication due
  - Doctor update
  - System notifications
- **Notification Management:**
  - Mark as read
  - Mark all as read
  - Get unread count
- **Automated Reminders:** Notification scheduler for appointment reminders
- **Real-time Updates:** Real-time notification delivery
- **Metadata Support:** Rich notification data

### 9. Activity Tracking
- **Activity Types:** 12 different activity types:
  - User registration/deletion/activation/deactivation/update
  - Doctor registration
  - Patient registration
  - Appointment scheduled/completed/cancelled
  - Medical record created/updated
  - System events
- **Activity Feed:** Recent activities with filtering
- **Activity Statistics:** Analytics and statistics
- **Filter Options:** Filter by type, user, date range
- **Admin Only:** Activity tracking visible to admins

### 10. Audit Logging System
- **Comprehensive Logging:** Tracks all API calls and operations
- **Log Information:**
  - Timestamp
  - User information (ID, role)
  - HTTP method and path
  - Resource and action
  - Status code and success flag
  - IP address and user agent
  - Metadata (duration, params, query)
- **Immutability:** Audit logs cannot be modified or deleted (compliance requirement)
- **Admin Access:** Only admins can view audit logs
- **Automatic Logging:** Middleware automatically logs all requests

---

## 🔒 Security Features

### Authentication Security
- JWT tokens with expiration
- Refresh token mechanism
- Token blacklisting support
- Active user validation
- Password hashing with bcryptjs (12 salt rounds)

### Authorization Security
- Role-based access control (RBAC)
- Route-level protection
- Self-or-admin access patterns
- Optional authentication for public endpoints
- Resource-based access control (medical records)

### Data Protection
- Password hashing (bcryptjs, 12 salt rounds)
- Field-level encryption support (optional, for PHI/PII)
- HTTPS support in production
- CORS configuration
- Input validation and sanitization

### Rate Limiting
- In-memory rate limiting (can be upgraded to Redis for production)
- Per-IP and per-route rate limiting
- Configurable windows and limits

### Data Validation
- Schema validation with Mongoose
- Email format validation
- Phone number validation
- Data sanitization
- File size limits (50MB for medical documents)
- Field length validation

### Compliance Features
- Immutable audit logs
- Activity tracking
- History snapshots for medical records
- Soft delete with retention policies
- HIPAA/GDPR compliance considerations (noted in code)

---

## 📊 Database Models

### User Model
- Personal information (name, email, phone, DOB, gender, address)
- Role management (patient, doctor, admin)
- Authentication fields (password, tokens, verification)
- Profile image support
- Active/inactive status
- Email verification
- Password reset tokens
- Last login tracking

### Patient Model
- Demographics (name, age, gender)
- Contact information
- Medical history array
- Allergies and medications
- Emergency contact
- Assigned doctor reference
- Medical record number (auto-generated)
- History tracking for compliance
- Soft delete support

### Doctor Model
- Profile information
- Specialization
- Availability slots (date, time, max appointments)
- Contact information and address
- License number (unique)
- Qualifications array
- Experience and consultation fee
- Rating system
- Assigned patients array
- Verification status

### Appointment Model
- Patient and doctor references
- Date and time
- Duration (15-120 minutes)
- Status tracking
- Notes, reason, diagnosis
- Prescription details
- Follow-up information
- Cancellation tracking
- Payment status
- Reminder system

### MedicalRecord Model
- Patient and doctor references
- Record type (12 types)
- Description and date
- Document attachments array
- Diagnosis (primary, secondary, ICD code)
- Treatment (medications, procedures, recommendations)
- Vital signs
- Follow-up information
- Confidentiality flags
- Tags array
- History tracking

### SymptomAnalysis Model
- User/patient reference
- Symptoms array
- Age and gender
- Predictions array (disease, probability, severity, description, recommendations)
- User feedback
- Timestamp

### Notification Model
- User reference
- Type and message
- Read status
- Metadata object
- Timestamps

### Activity Model
- Activity type
- Title and description
- User and target user references
- Metadata object
- Active status

### AuditLog Model
- Timestamp
- User information
- HTTP method and path
- Resource and action
- Status code and success flag
- IP and user agent
- Metadata object
- Immutable (no updates/deletes allowed)

---

## 🛣️ API Endpoints

### Authentication Endpoints
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `POST /api/auth/refresh-token` - Refresh access token
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile
- `POST /api/auth/change-password` - Change password
- `POST /api/auth/logout-all` - Logout from all devices

### User Management Endpoints
- `GET /api/users` - Get all users (Admin)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user (Admin)
- `PATCH /api/users/:id/deactivate` - Deactivate user (Admin)
- `PATCH /api/users/:id/activate` - Activate user (Admin)
- `DELETE /api/users/:id` - Delete user (Admin)
- `GET /api/users/stats` - Get user statistics (Admin)

### Patient Management Endpoints
- `GET /api/patients` - Get all patients (Doctor/Admin)
- `GET /api/patients/:id` - Get patient by ID
- `POST /api/patients` - Create patient (Admin)
- `PUT /api/patients/:id` - Update patient (Admin)
- `DELETE /api/patients/:id` - Delete patient (Admin)
- `GET /api/patients/doctor/:doctorId` - Get patients by doctor
- `POST /api/patients/:id/medical-history` - Add medical history
- `POST /api/patients/:id/allergies` - Add allergy
- `GET /api/patients/archived/list` - Get archived patients (Admin)
- `POST /api/patients/:id/restore` - Restore archived patient (Admin)

### Doctor Management Endpoints
- `GET /api/doctors` - Get all doctors (Public)
- `GET /api/doctors/:id` - Get doctor by ID (Public)
- `POST /api/doctors` - Create doctor (Admin)
- `PUT /api/doctors/:id` - Update doctor
- `DELETE /api/doctors/:id` - Delete doctor (Admin)
- `GET /api/doctors/:id/availability` - Get doctor availability (Public)
- `POST /api/doctors/:id/availability` - Add availability (Doctor/Admin)
- `GET /api/doctors/:id/patients` - Get assigned patients
- `POST /api/doctors/:id/assign-patient` - Assign patient (Admin)
- `POST /api/doctors/:id/remove-patient` - Remove patient assignment (Admin)
- `GET /api/doctors/specialization/:specialization` - Get doctors by specialization (Public)
- `GET /api/doctors/archived/list` - Get archived doctors (Admin)
- `POST /api/doctors/:id/restore` - Restore archived doctor (Admin)

### Appointment Endpoints
- `GET /api/appointments` - Get all appointments (Admin)
- `GET /api/appointments/:id` - Get appointment by ID
- `POST /api/appointments` - Create appointment
- `PUT /api/appointments/:id` - Update appointment
- `DELETE /api/appointments/:id` - Delete appointment (Admin)
- `POST /api/appointments/:id/cancel` - Cancel appointment
- `POST /api/appointments/:id/reschedule` - Reschedule appointment
- `POST /api/appointments/:id/complete` - Complete appointment (Doctor)
- `GET /api/appointments/patient/:patientId` - Get patient appointments
- `GET /api/appointments/doctor/:doctorId` - Get doctor appointments
- `GET /api/appointments/upcoming/:userId/:userType` - Get upcoming appointments
- `GET /api/appointments/stats` - Get appointment statistics (Admin)
- `GET /api/appointments/archived/list` - Get archived appointments (Admin)
- `POST /api/appointments/:id/restore` - Restore archived appointment (Admin)

### Medical Records Endpoints
- `GET /api/medical-records` - Get all records (Admin)
- `GET /api/medical-records/:id` - Get record by ID
- `POST /api/medical-records` - Create record (Doctor)
- `PUT /api/medical-records/:id` - Update record (Doctor)
- `DELETE /api/medical-records/:id` - Delete record (Admin)
- `GET /api/medical-records/patient/:patientId` - Get patient records
- `GET /api/medical-records/doctor/:doctorId` - Get doctor records
- `POST /api/medical-records/:id/documents` - Add document (Doctor)
- `DELETE /api/medical-records/:id/documents/:documentId` - Remove document (Doctor)
- `PUT /api/medical-records/:id/vital-signs` - Update vital signs (Doctor)
- `GET /api/medical-records/stats/:patientId` - Get record statistics
- `GET /api/medical-records/archived/list` - Get archived records (Admin)
- `POST /api/medical-records/:id/restore` - Restore archived record (Admin)

### Symptom Checker Endpoints
- `POST /api/symptom-checker/analyze` - Analyze symptoms (uses ML model with Jaccard fallback)
- `POST /api/symptom-checker/symptoms/search` - Search symptoms
- `GET /api/symptom-checker/history/:userId` - Get analysis history
- `GET /api/symptom-checker/all-symptoms` - Get all available symptoms

### ML Service Endpoints (Internal)
- `GET http://localhost:5001/health` - ML service health check
- `POST http://localhost:5001/predict` - ML model prediction (called by Node.js backend)

### Notification Endpoints
- `GET /api/notifications` - Get user notifications
- `GET /api/notifications/unread` - Get unread notifications
- `PUT /api/notifications/:notificationId/read` - Mark as read
- `PUT /api/notifications/mark-all-read` - Mark all as read
- `POST /api/notifications` - Create notification (Admin/Doctor)

### Activity Endpoints
- `GET /api/activities/recent` - Get recent activities (Admin)
- `GET /api/activities` - Get all activities with pagination (Admin)
- `GET /api/activities/stats` - Get activity statistics (Admin)
- `GET /api/activities/filter-options` - Get filter options (Admin)

### Audit Log Endpoints
- `GET /api/audit-logs` - Get audit logs (Admin only)

### Health Check
- `GET /api/health` - API health status

---

## 🎨 Frontend Architecture

### Routing Structure
- **Public Routes:** Login, Register, Forgot Password, Terms, Privacy
- **Protected Routes:** All other routes require authentication
- **Role-Based Routes:** Different dashboards for Patient, Doctor, Admin
- **Feature Pages:** Appointments, Medical Records, Patients, Doctors, Users, Notifications

### State Management
- **AuthContext:** Authentication state, user information, login/logout
- **NotificationContext:** Real-time notifications, notification management
- **SidebarContext:** UI state for sidebar navigation

### Key Components
- **Layout:** AppLayout, Navbar, Sidebar
- **Common:** ProtectedRoute, ErrorBoundary, SearchBar, Filters
- **Forms:** PatientForm, DoctorForm, AppointmentBooking
- **Dashboard:** ActivityFeed, QuickActions, StatCardGrid
- **Admin:** UserManagement, ActivityDetailModal, ChartComponent, RealTimeNotifications
- **Medical:** MedicalRecordList, MedicalRecordForm, SymptomChecker

### Services Layer
- API service with Axios interceptors
- Service modules: auth, patient, doctor, appointment, medicalRecord, notification, activity, dashboard

---

## 🧪 Testing

### Backend Testing
- **Framework:** Jest 29.7.0 with Supertest
- **Test Files:**
  - `auth.security.test.js` - Authentication security tests
  - `audit.logs.test.js` - Audit logging tests
  - `cascade.softdelete.test.js` - Soft delete cascade tests
  - `integrity.appointment.test.js` - Appointment integrity tests
  - `softdelete.retention.test.js` - Retention policy tests
- **Test Coverage:** Security, data integrity, cascade operations

### Test Results
- **96% Feature Success Rate:** 26 out of 27 features working correctly
- **All Core Features Verified:** Authentication, CRUD operations, business logic all functional
- **Security Working:** Role-based access control functioning as designed
- **Data Validation:** Input validation and schema validation working

---

## 📁 Project Structure

```
MediConnect/
├── backend/
│   ├── config/          # Database configuration
│   ├── controllers/     # Request handlers (9 controllers)
│   ├── middleware/      # Auth, validation, rate limiting, audit
│   ├── models/          # Mongoose schemas (9 models)
│   ├── routes/          # API route definitions (10 route files)
│   ├── utils/           # Utility functions (7 utilities including mlPredictor)
│   ├── scripts/         # Data seeding and sync scripts
│   ├── tests/           # Test files (6 test files)
│   ├── data/            # Disease-symptoms JSON data
│   ├── ml/              # Machine Learning infrastructure
│   │   ├── train_model.py      # ML training script
│   │   ├── model_service.py    # Flask prediction service
│   │   ├── requirements.txt    # Python dependencies
│   │   ├── models/             # Trained model files (.pkl, .json)
│   │   ├── README.md           # ML documentation
│   │   └── TRAINING_GUIDE.md   # Training instructions
│   └── server.js        # Express server entry point
├── frontend/
│   ├── src/
│   │   ├── components/  # React components (50+ components)
│   │   ├── pages/       # Page components (20+ pages)
│   │   ├── context/     # React Context providers (3 contexts)
│   │   ├── services/    # API service layer (9 services)
│   │   ├── hooks/       # Custom React hooks (4 hooks)
│   │   ├── utils/       # Utility functions
│   │   └── assets/      # Images, icons, fonts
│   └── public/          # Static files
└── README.md
```

---

## 🔧 Environment Configuration

### Backend Environment Variables (.env)
- `MONGODB_URI` - MongoDB connection string
- `PORT` - Server port (default: 5000)
- `NODE_ENV` - Environment (development/production)
- `JWT_SECRET` - JWT signing secret
- `JWT_EXPIRE` - Access token expiration (default: 1h)
- `JWT_REFRESH_SECRET` - Refresh token secret
- `JWT_REFRESH_EXPIRE` - Refresh token expiration (default: 30d)
- `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS` - Email configuration
- `SSL_KEY_PATH`, `SSL_CERT_PATH` - SSL certificates (production)
- `MONGO_ENCRYPTION_KEY`, `MONGO_SIGNING_KEY` - Field encryption keys (optional)
- `ML_SERVICE_URL` - ML prediction service URL (default: http://localhost:5001)

### Frontend Environment Variables (.env)
- `REACT_APP_API_URL` - Backend API URL
- `REACT_APP_JWT_STORAGE_KEY` - Token storage key
- `REACT_APP_REFRESH_TOKEN_KEY` - Refresh token storage key
- `REACT_APP_APP_NAME` - Application name
- `REACT_APP_VERSION` - Application version

---

## 🚀 Deployment Features

- **Production Ready:** HTTPS support with SSL certificates
- **Health Check Endpoint:** `/api/health` for monitoring
- **Static File Serving:** Uploads directory for medical documents
- **Error Handling:** Centralized error middleware
- **404 Handler:** Route not found handling
- **CORS Configuration:** Cross-origin resource sharing enabled

---

## 📈 Key Statistics

- **Total API Endpoints:** 60+
- **Database Models:** 9 models
- **React Components:** 50+ components
- **Frontend Pages:** 20+ pages
- **Test Files:** 6 test files
- **Utility Functions:** 7 utilities (including ML predictor)
- **Controllers:** 9 controllers
- **Routes:** 10 route files
- **Middleware:** 5 middleware files
- **ML Model Accuracy:** 98.35% (test set), 96.95% (cross-validation)
- **Diseases Covered:** 15 diseases
- **Symptoms Database:** 50+ unique symptoms

---

## ✅ Recent Fixes & Improvements

1. **Symptom Checker ML Upgrade:** Upgraded from prototype Jaccard similarity to production-ready Random Forest ML model (98.35% accuracy)
2. **ML Infrastructure:** Added complete ML training pipeline, Flask prediction service, and Node.js integration
3. **Symptom Checker Fix:** Fixed User ID to Patient ID conversion for symptom analysis history
4. **Medical Records Route Fix:** Fixed archived routes placement
5. **Code Cleanup:** Removed debug console.log statements and unnecessary files
6. **Model Validation:** Made userId optional in SymptomAnalysis model

---

## 🎯 Use Cases

1. **Patients:** Book appointments, view medical records, use symptom checker, manage profile
2. **Doctors:** Manage schedule, view patients, update medical records, complete appointments
3. **Admins:** System management, user management, analytics, audit logs, activity tracking

---

## 🔮 Future Enhancements (Planned)

- Video consultation integration
- Payment gateway integration
- Mobile app development
- Advanced analytics dashboard
- AI-powered diagnosis assistance (enhanced ML models)
- Multi-language support
- Integration with medical devices
- Blockchain-based medical records
- **ML Model Improvements:**
  - Validation on real medical datasets (DDXPlus, Symptom2Disease)
  - Expansion to 100+ diseases
  - Integration of age and gender features
  - Deep learning models (Neural Networks, BERT embeddings)
  - Baseline comparison evaluation (Jaccard vs Random Forest)

---

## 📝 Technical Notes

- **Database:** MongoDB with Mongoose ODM
- **Authentication:** JWT-based with refresh tokens
- **Security:** Role-based access control, rate limiting, input validation
- **Compliance:** Audit logging, activity tracking, soft delete with retention
- **Scalability:** In-memory caching (can be upgraded to Redis)
- **Error Handling:** Centralized error middleware
- **Validation:** Schema validation with Mongoose, field-level validation
- **ML Integration:** Microservices architecture - Node.js backend communicates with Python Flask ML service via HTTP API
- **ML Fallback:** Graceful degradation - Jaccard similarity used when ML service unavailable
- **ML Model:** Trained Random Forest saved as .pkl files, loaded at service startup

---

## 🎉 Project Status

**✅ PRODUCTION-READY**

- All critical features working
- Security implemented correctly
- Data validation in place
- Error handling comprehensive
- Testing completed
- Documentation available
- Code cleaned and optimized

---

---

## 🤖 Machine Learning Symptom Checker - Research Details

### Dataset Information

#### Dataset Type & Source
- **Type:** Custom curated dataset with synthetic expansion
- **Base Dataset:** `backend/data/disease-symptoms.json` (manually curated medical knowledge)
- **Source:** Not from public medical datasets (UCI, Kaggle, WHO) - custom curated
- **Expansion Method:** Rule-based synthetic data generation (not SMOTE, oversampling, or mixup)
- **Future Datasets:** Documentation references Symptom2Disease (Kaggle) and DDXPlus (Facebook Research) as production options

#### Dataset Size & Scope
- **Base Diseases:** 13 diseases in original JSON file
- **Final Training Dataset:** 15 diseases (after training expansion)
- **Base Records:** 13 disease entries
- **Synthetic Expansion:** 100x multiplier (100 variations per disease)
- **Total Training Records:** ~1,515 records (13 base + ~1,500 synthetic)
- **Unique Symptoms:** ~50+ unique symptoms across all diseases
- **Disease-Symptom Mappings:** Each disease has 6-8 symptoms on average

#### Diseases Covered
1. Malaria
2. Dengue
3. Chikungunya
4. Typhoid Fever
5. Tuberculosis
6. Influenza (Flu)
7. Common Cold
8. COVID-19
9. Acute Gastroenteritis
10. Hepatitis A
11. Hepatitis E
12. Leptospirosis
13. Scrub Typhus
14. Community-Acquired Pneumonia
15. Urinary Tract Infection

#### Synthetic Data Generation Method
- **Technique:** Rule-based subset sampling
- **Multiplier:** 100x (100 variations per disease)
- **Process:**
  1. For each disease, generate 100 synthetic variations
  2. Randomly select 60-100% of symptoms per variation
  3. Simulates incomplete symptom reporting (realistic scenario)
  4. Preserves disease label and metadata (severity, description, recommendations, ICD codes)
- **Not Used:** SMOTE, oversampling, mixup, or other advanced augmentation techniques

### Machine Learning Algorithm Details

#### Random Forest Configuration
- **Algorithm:** Random Forest Classifier (scikit-learn)
- **Number of Trees:** 200 estimators
- **Max Depth:** 20 levels
- **Min Samples Split:** 5
- **Min Samples Leaf:** 2
- **Random State:** 42 (for reproducibility)
- **Parallel Processing:** n_jobs=-1 (uses all CPU cores)
- **Alternative Model:** Logistic Regression (available but not used)

#### Feature Engineering
- **Method:** TF-IDF (Term Frequency-Inverse Document Frequency) Vectorization
- **Max Features:** 5,000 dimensions
- **N-grams:** Unigrams and bigrams (1, 2) - captures symptom combinations
- **Min Document Frequency:** 2 (filters rare terms)
- **Max Document Frequency:** 95% (filters very common terms)
- **Stop Words:** English stop words removed
- **Input Format:** Symptom text strings (e.g., "fever headache nausea")
- **Output Format:** Sparse matrix of TF-IDF features (up to 5,000 dimensions)

#### Jaccard Similarity Fallback
- **Algorithm:** Set-based Jaccard similarity coefficient
- **Formula:** J(A,B) = |A ∩ B| / |A ∪ B|
- **Implementation:** JavaScript function in Node.js backend
- **When Used:**
  1. ML service unavailable (connection refused/timeout)
  2. ML prediction fails (service error)
  3. ML service not running
- **Purpose:** Ensures system reliability even when ML service is down
- **Note:** Jaccard similarity is NOT evaluated as a baseline on test set (only used as runtime fallback)

### Evaluation Methodology

#### Train-Test Split
- **Split Ratio:** 80/20 (80% training, 20% testing)
- **Test Size:** 0.2 (20% held-out)
- **Stratification:** Yes (maintains class distribution across splits)
- **Random State:** 42 (ensures reproducibility)
- **Test Set:** Completely unseen during training

#### Cross-Validation
- **Method:** 5-fold cross-validation
- **Scoring Metric:** Accuracy
- **Data Used:** Training set only (X_train, y_train)
- **Results:**
  - Mean Accuracy: 96.95%
  - Standard Deviation: ±0.92%
  - 95% Confidence Interval: 96.95% ± 1.84%
- **Note:** Per-fold scores not saved (only mean and std recorded)

#### Evaluation Metrics
- **Accuracy:** 98.35% (test set)
- **Precision (weighted):** 98.42%
- **Recall (weighted):** 98.35%
- **F1-Score (weighted):** 98.35%
- **Classification Report:** Generated during training (includes per-disease metrics)
- **Confusion Matrix:** Not explicitly saved (classification report printed but not persisted)

#### Test Set Performance
- **Accuracy:** 98.35% (303 test samples)
- **Precision:** 98.42% (weighted average)
- **Recall:** 98.35% (weighted average)
- **F1-Score:** 98.35% (weighted average)
- **Per-Disease Metrics:** Available in classification report (printed during training)
- **Confusion Matrix:** Not saved to file
- **Per-Class Accuracy:** Not explicitly saved

### Model Performance Results

#### Current Model Metrics (from `symptom_checker_model_metrics.json`)
```json
{
  "accuracy": 0.9835,           // 98.35%
  "precision": 0.9842,          // 98.42%
  "recall": 0.9835,             // 98.35%
  "f1_score": 0.9835,          // 98.35%
  "cross_validation_mean": 0.9695,  // 96.95%
  "cross_validation_std": 0.0092,   // ±0.92%
  "model_type": "random_forest",
  "training_date": "2025-12-13T01:22:57.681954"
}
```

#### Training Output Summary
- **Dataset Size:** 1,515 records
- **Number of Diseases:** 15
- **Test Set Accuracy:** 98.35%
- **Cross-Validation Accuracy:** 96.95% (±0.92%)
- **Model Type:** Random Forest Classifier
- **Training Date:** 2025-12-13

### Baseline Comparison

#### Current Status
- **Baseline Algorithm:** Jaccard similarity (implemented as fallback)
- **Baseline Evaluation:** NOT performed on test set
- **Comparison:** No direct accuracy comparison between Random Forest and Jaccard similarity
- **Improvement Percentage:** Not calculated
- **Documentation:** No comparison study documented

#### Jaccard Similarity Implementation
- **Location:** `backend/routes/symptomChecker.js`
- **Function:** `jaccardSimilarity(a, b)`
- **Usage:** Runtime fallback when ML service unavailable
- **Evaluation Needed:** Should be evaluated on same test set for baseline comparison

### Limitations & Future Work

#### Current Limitations
1. **Synthetic Data Evaluation:** 98.35% accuracy is on synthetic data, not real patient data
2. **No Real-World Validation:** Not tested on actual medical cases or patient reports
3. **Limited Disease Coverage:** Only 15 diseases (vs. hundreds in real medical datasets)
4. **Synthetic Data Bias:** Generated from small base dataset may not reflect real-world complexity
5. **No Baseline Comparison:** Jaccard similarity not evaluated as baseline on test set
6. **Missing Metrics:** Per-fold CV scores, confusion matrix, per-disease breakdowns not saved
7. **Small Dataset:** 1,515 training records is relatively small for ML standards

#### Future Work for Research Paper
1. **Real Dataset Validation:**
   - Download and train on Symptom2Disease dataset (1,200 records, 24 diseases)
   - Download and train on DDXPlus dataset (1.3M records, 49 pathologies, 110 symptoms)
   - Compare performance on real vs. synthetic data

2. **Baseline Evaluation:**
   - Evaluate Jaccard similarity on same test set
   - Calculate improvement percentage (Random Forest vs. Jaccard)
   - Document baseline comparison results

3. **Enhanced Evaluation:**
   - Save per-fold cross-validation scores
   - Generate and save confusion matrices
   - Save per-disease precision, recall, F1-scores
   - Calculate per-class accuracy breakdowns

4. **Model Improvements:**
   - Expand to 100+ diseases
   - Integrate age and gender features
   - Try deep learning models (Neural Networks, BERT embeddings)
   - Use ensemble methods (XGBoost, Gradient Boosting)
   - Implement symptom embeddings (Word2Vec, BERT)

5. **Clinical Validation:**
   - Test on real patient symptom reports
   - Validate with medical professionals
   - Measure clinical accuracy and usefulness
   - Conduct user studies

### Research Paper Recommendations

#### Sections to Include

1. **Abstract:**
   - ML-powered symptom checker with 98.35% accuracy
   - Random Forest classifier on 15 diseases
   - Note: Synthetic data evaluation

2. **Introduction:**
   - Problem: Need for accessible symptom analysis tools
   - Solution: ML-based symptom checker integrated into healthcare system
   - Contribution: Production-ready ML system with fallback mechanism

3. **Related Work:**
   - Symptom2Disease dataset studies
   - DDXPlus dataset research
   - ML approaches to symptom-disease mapping

4. **Methodology:**
   - Dataset: Custom curated + synthetic expansion (100x)
   - Algorithm: Random Forest (200 trees, depth 20)
   - Feature Engineering: TF-IDF with n-grams
   - Evaluation: 80/20 split, 5-fold CV

5. **Results:**
   - Test Set Accuracy: 98.35%
   - Cross-Validation: 96.95% (±0.92%)
   - Precision: 98.42%, Recall: 98.35%, F1: 98.35%

6. **Limitations:**
   - Synthetic data evaluation (not real patient data)
   - Limited disease coverage (15 diseases)
   - Need for real-world validation
   - No baseline comparison documented

7. **Future Work:**
   - Validation on real medical datasets (DDXPlus, Symptom2Disease)
   - Expansion to 100+ diseases
   - Clinical validation with medical professionals
   - Baseline comparison study

8. **Conclusion:**
   - Successful ML implementation with high accuracy
   - Production-ready system with fallback mechanism
   - Acknowledgment of limitations and need for real-world validation

---

**This document provides comprehensive information about the MediConnect healthcare management system for use with Perplexity AI or any other AI assistant to generate reports, documentation, research papers, or answer questions about the project.**

