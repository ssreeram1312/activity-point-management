const mongoose = require("mongoose");
mongoose.set("strictQuery", false);

mongoose
  .connect(
    process.env.MONGODB_URI ||
      "mongodb://localhost:27017/PointPortalTestConnectionNew"
  )
  .then(() => {
    console.log("Mongoose connected");
  })
  .catch((e) => {
    console.log("Failed");
  });

const adminSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  phoneNumber: {
    type: String,
    required: true,
  },
  teacherKTUID: {
    type: String,
    required: true,
    unique: true,
  },
  email: {
    type: String,
    required: true,
  },
  password: {
    type: String,
    required: true,
  },
  dateOfBirth: {
    type: Date,
    default: Date.now(),
  },
  gender: {
    type: String,
    default: "N/A",
  },
  academics_DateofAdmission: {
    type: Date,
    default: Date.now(),
  },
  academics_Staff_Adivsor_of_Branch: {
    type: String,
    default: "N/A",
  },
  academics_Staff_Adivsor_of_Semester: {
    type: Number,
    default: "1",
  },
});

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  phoneNumber: {
    type: String,
    required: true,
  },
  teacherKTUID: {
    type: String,
    required: true,
  },
  studentKTUID: {
    type: String,
    required: true,
    unique: true,
  },
  email: {
    type: String,
    required: true,
  },
  password: {
    type: String,
    required: true,
  },
  rollNo: {
    type: Number,
    default: 0,
  },
  dateOfBirth: {
    type: Date,
    default: Date.now(),
  },
  gender: {
    type: String,
    default: "Preferred Not to say",
  },
  academics_DateofAdmission: {
    type: Date,
    default: Date.now(),
  },
  academics_AdmissionQuota: {
    type: String,
    default: "N/A",
  },
  academics_AdmissionType: {
    type: String,
    default: "N/A",
  },
  academics_AdmissionNumber: {
    type: String,
    default: "0",
  },
  currentSemester: {
    type: Number,
    default: 1,
  },
  statusForCurrentSem: {
    type: String,
    default: "Not Uploaded",
  },
});

const certificateInfoSchema = new mongoose.Schema({
  certificateID: {
    type: String,
    required: true,
  },
  certificateStudentName: {
    type: String,
    required: true,
  },
  certificateStudentKTUID: {
    type: String,
    required: true,
  },
  certificateTeacherKTUID: {
    type: String,
    required: true,
  },
  certificateName: {
    type: String,
    required: true,
  },
  certificateLevel: {
    type: String,
    required: true,
  },
  certificateCategory: {
    type: String,
    required: true,
  },
  certificateAdditionalNotes: {
    type: String,
    required: true,
  },
  certificateUploadPath: {
    type: String,
    required: true,
  },
  certificateActivityPoints: {
    type: Number,
    required: true,
    default: 0,
  },
  certificateDateOfUpload: {
    type: Date,
    required: true,
    default: Date.now(),
  },
  certificateSemester: {
    type: Number,
    required: true,
  },
  certificateStatus: {
    type: String,
    required: true,
    default: "Pending",
  },
  certificateRejectReason: {
    type: String,
    required: true,
    default: "Not Specified",
  },
});
const cookie = new mongoose.Schema({
  sessionID: {
    type: String,
  },
  teacherKTUID_inAdmin: {
    type: String,
  },
  teacherKTUID_inStudent: {
    type: String,
  },
  studentKTUID_inStudent: {
    type: String,
  },
});

const Admin = new mongoose.model("Admin", adminSchema);

const User = new mongoose.model("User", userSchema);

const Certificate = new mongoose.model("Certificate", certificateInfoSchema);

const Cookie = new mongoose.model("cookie", cookie);

module.exports = {
  Admin,
  User,
  Certificate,
  Cookie,
};
