# Point Portal - KTU Activity Points Management System

A comprehensive web application for managing and tracking student activity points at Kerala Technological University (KTU) colleges. This project was developed as a mini-project to streamline the certificate approval process and activity points tracking system.

## 🎯 Project Overview

Point Portal is a dual-role web application that serves both students and teachers in managing academic and extracurricular certificates for KTU Activity Points. The system provides a centralized platform for certificate submission, verification, and points tracking.

## ✨ Key Features

### For Students:

- **Certificate Upload**: Easy upload of academic and extracurricular certificates
- **Activity Points Tracking**: Real-time tracking of earned and remaining activity points
- **Status Monitoring**: View certificate approval status (Pending, Approved, Rejected, On-Hold)
- **Profile Management**: Update personal and academic information
- **Semester-wise Organization**: View certificates organized by semester
- **Certificate Editing**: Edit pending certificates before approval

### For Teachers/Staff Advisors:

- **Certificate Review**: Review and approve/reject student certificates
- **Student Management**: View and manage students under their supervision
- **Points Verification**: Verify and adjust activity points for certificates
- **Dashboard Analytics**: Overview of pending and completed tasks
- **Branch-wise Organization**: Manage students by academic branches (CSE, EC, EEE, CC)

## 🏗️ Technology Stack

- **Backend**: Node.js with Express.js
- **Database**: MongoDB with Mongoose ODM
- **Template Engine**: Handlebars (HBS)
- **Authentication**: Session-based with bcrypt password hashing
- **File Upload**: Multer for certificate file handling
- **Frontend**: HTML, CSS, JavaScript with Bootstrap
- **Development**: Nodemon for development server

## 📋 Prerequisites

Before running this application, make sure you have the following installed:

- Node.js (v14 or higher)
- MongoDB (running locally on port 27017)
- npm or yarn package manager

## 🚀 Installation & Setup

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd Mini-Project
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Database Setup**

   - Ensure MongoDB is running on `localhost:27017`
   - The application will automatically create the database `PointPortalTestConnectionNew`

4. **Start the application**

   ```bash
   npm run dev
   ```

5. **Access the application**
   - Open your browser and navigate to `http://localhost:3000`
   - The application will be available on port 3000

## 📁 Project Structure

```
Mini Project/
├── src/
│   ├── index.js          # Main application server
│   ├── mongo.js          # Database models and connection
│   └── vapidKeyGen.js    # Push notification keys
├── templates/
│   ├── Admin/            # Teacher/Admin interface templates
│   ├── Client/           # Student interface templates
│   └── error/            # Error page templates
├── public/               # Static assets (CSS, JS, images)
├── uploads/              # Certificate file storage
└── package.json          # Project dependencies
```

## 🔐 User Roles & Authentication

### Teacher/Staff Advisor

- **Registration**: Requires teacher KTUID, email, and academic details
- **Access**: Dashboard with student management, certificate approval, and analytics
- **Permissions**: Can approve, reject, or put certificates on hold

### Student

- **Registration**: Requires student KTUID, teacher KTUID, and academic details
- **Access**: Certificate upload, status tracking, and profile management
- **Permissions**: Can upload, edit (pending), and delete certificates

## 📊 Activity Points System

The application automatically calculates activity points based on:

- **Certificate Category**: NCC, NSS, Sports, Technical Events, etc.
- **Event Level**: College, Zonal, State, National, International
- **Achievement Type**: Participation, First Prize, Second Prize, Third Prize

### Points Categories:

- **NCC/NSS**: 60 points
- **Sports & Games**: 8-80 points (based on level and achievement)
- **Technical Events**: 10-50 points
- **Professional Societies**: 10-40 points
- **Patents & Innovations**: 30-80 points
- **And many more categories...**

## 🔧 Configuration

### Environment Variables

The application uses environment variables for sensitive configuration. Create a `.env` file in the root directory with the following variables:

```bash
# Session Configuration
SESSION_SECRET=your_very_long_random_session_secret_here

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/PointPortalTestConnectionNew

# VAPID Keys for Push Notifications (if using)
VAPID_PUBLIC_KEY=your_vapid_public_key_here
VAPID_PRIVATE_KEY=your_vapid_private_key_here

# Server Configuration
PORT=3000

# Support Email
SUPPORT_EMAIL=support@pointportal.com
```

**Important**: Never commit your actual `.env` file to version control. The application will use default values if environment variables are not set, but for production use, always set proper environment variables.

### File Upload

- **Storage**: Local file system in `uploads/` directory
- **Supported Formats**: PDF, images, documents
- **File Naming**: Unique IDs generated for security

## 🛠️ Development

### Running in Development Mode

```bash
npm run dev
```

### Project TODOs (from source code):

- MongoDB Atlas integration
- Moderator account functionality
- Storage optimization for deployment
- Code simplification and optimization

## 📱 Features in Detail

### Student Dashboard

- Activity points progress visualization
- Recent certificate submissions
- Pending approvals count
- Semester-wise certificate organization
- Profile settings and management

### Teacher Dashboard

- Student count and management
- Pending certificate reviews
- Completed task tracking
- Branch and semester-wise organization
- Certificate approval workflow

### Certificate Management

- **Upload Process**: File upload with metadata
- **Verification Workflow**: Teacher review and approval
- **Status Tracking**: Real-time status updates
- **Points Calculation**: Automatic point assignment
- **File Management**: Secure storage and retrieval

## 🤝 Contributing

This is a student project developed for academic purposes. For educational institutions looking to implement similar systems, please ensure proper security measures and data protection compliance.

## 📄 License

This project is developed for educational purposes at IHRD Kallooppara.

## 📞 Contact

For more information about this project:

- **Institution**: IHRD Kallooppara
- **Location**: Kadamankulam, Puthussery, Madathumbhagom North, Thiruvalla, Kerala

---

## 🔒 Security Considerations

### Sensitive Information Redacted

The following sensitive information has been redacted from the codebase:

- ✅ Session secrets (now use environment variables)
- ✅ Database connection strings (now use environment variables)
- ✅ VAPID keys for push notifications (now use environment variables)
- ✅ Personal email addresses (replaced with generic support email)

### Security Best Practices

- Use environment variables for all sensitive configuration
- Never commit `.env` files to version control
- Use strong, unique session secrets in production
- Implement proper input validation and sanitization
- Use HTTPS in production environments
- Regularly update dependencies for security patches

**Note**: This is a basic web application developed as a learning project. For production use, additional security measures, error handling, and scalability considerations should be implemented.
