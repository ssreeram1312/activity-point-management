/**
 * TO DO list
 *
 * ----------------------------------------------------------------
 *
 *  -> MongoDB Atlas
 *
 *  -> Moderator Account
 *
 *  -> Storage option if deploying the project
 *
 *  -> If possible simplify the code
 *
 * ----------------------------------------------------------------
 */

const express = require("express");

const path = require("path");

const app = express();

const multer = require("multer");

const fs = require("fs");

const cookieParser = require("cookie-parser");

const session = require("express-session");

const bcrypt = require("bcrypt");

const cookieOptions = { maxAge: 3600000, httpOnly: true };

const { Admin, User, Certificate, Cookie } = require("./mongo");

const port = process.env.PORT || 3000;

const templatePath = path.join(__dirname, "../templates");

const publicPath = path.join(__dirname, "../public");

const upload = multer({ dest: "uploads/" });

let uploadedFilePath = undefined;

var emailRegex =
  /^[-!#$%&'*+\/0-9=?A-Z^_a-z{|}~](\.?[-!#$%&'*+\/0-9=?A-Z^_a-z`{|}~])*@[a-zA-Z0-9](-*\.?[a-zA-Z0-9])*\.[a-zA-Z](-?[a-zA-Z0-9])+$/;

app.use(cookieParser());

app.use(
  session({
    secret: process.env.SESSION_SECRET || "YOUR_SESSION_SECRET_HERE",
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 3600000,
      httpOnly: true,
    },
  })
);

app.use(express.json());

app.use(express.urlencoded({ extended: false }));

app.set("view engine", "hbs");

app.set("views", templatePath);

app.use(express.static(publicPath));

app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.post("/upload", upload.single("fileUpload"), (req, res) => {
  try {
    const uniqueID =
      Date.now().toString(36) + Math.random().toString(36).substring(2, 7);

    const originalExtension = path.extname(req.file.originalname);

    const newFileName = uniqueID + originalExtension;

    fs.renameSync(req.file.path, path.join(req.file.destination, newFileName));

    uploadedFilePath = path.join(req.file.destination, newFileName);

    res.json({ filePath: uploadedFilePath });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});

const hashPassword = async (password) => {
  try {
    const saltRounds = 10;
    const salt = await bcrypt.genSalt(saltRounds);
    const hashedPassword = await bcrypt.hash(password, salt);
    return hashedPassword;
  } catch (error) {
    throw new Error("Error hashing password: " + error.message);
  }
};

const verifyPassword = async (password, hashedPassword) => {
  try {
    const match = await bcrypt.compare(password, hashedPassword);
    return match;
  } catch (error) {
    throw new Error("Error verifying password: " + error.message);
  }
};

async function generateSessionID() {
  const characters =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let sessionID = "";
  for (let i = 0; i < 60; i++) {
    const randomIndex = Math.floor(Math.random() * characters.length);
    sessionID += characters[randomIndex];
  }

  const check = await Cookie.findOne({ sessionID: sessionID });

  if (check === null) {
    return sessionID;
  } else {
    return generateSessionID();
  }
}

async function getAdminTotalStudentCount(req) {
  try {
    const userData = await User.find({
      teacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
    });
    if (userData.length > 0) {
      return userData.length;
    }
    return 0;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
}

async function getAdminPendingTaskCount(req, semester) {
  try {
    const PendingCount = await Certificate.find({
      certificateTeacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
      certificateStatus: "Pending",
      certificateSemester: semester,
    });
    const OnHoldCount = await Certificate.find({
      certificateTeacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
      certificateStatus: "On-hold",
      certificateSemester: semester,
    });
    const totalPendingCount = PendingCount.length + OnHoldCount.length;
    if (totalPendingCount > 0) {
      return totalPendingCount;
    }
    return 0;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
}
async function getAdminCompletedTaskCount(req, semester) {
  try {
    const approved = await Certificate.find({
      certificateTeacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
      certificateStatus: "Approved",
      certificateSemester: semester,
    });
    const rejected = await Certificate.find({
      certificateTeacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
      certificateStatus: "Rejected",
      certificateSemester: semester,
    });
    const totalCompletedCount = approved.length + rejected.length;
    if (totalCompletedCount > 0) {
      return totalCompletedCount;
    }
    return 0;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
}

function getBadgeColor(status) {
  switch (status) {
    case "Approved":
      return "success";
    case "Rejected":
      return "danger";
    case "On-hold":
      return "warning";
    default:
      return "info";
  }
}
app.get("/signupTeacher", (req, res) => {
  res.render("Admin/register");
});
app.get("/signupStudent", (req, res) => {
  res.render("Client/register");
});
app.get("/loginTeacher", async (req, res) => {
  if (
    (await decryptteacherKTUID_inAdmin(req.cookies.teacherKTUID_inAdmin)) !==
    undefined
  ) {
    const cookieCheck = await Cookie.findOne({
      teacherKTUID_inAdmin: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
    });
    if (cookieCheck !== null) {
      const teacher = await Admin.findOne({
        teacherKTUID: await decryptteacherKTUID_inAdmin(
          req.cookies.teacherKTUID_inAdmin
        ),
      });
      if (teacher !== null) {
        return res.send(
          "<script>alert('Found a Login Session. Redirecting to Dashboard'); window.location.href = '/AdminHome';</script>"
        );
      }
    }
  }
  res.render("Admin/login");
});
app.get("/loginStudent", async (req, res) => {
  if (
    (await decryptstudentKTUID_inStudent(
      req.cookies.studentKTUID_inStudent
    )) !== undefined
  ) {
    const cookieCheck = await Cookie.findOne({
      studentKTUID_inStudent: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });
    if (cookieCheck !== null) {
      const student = await User.findOne({
        teacherKTUID: await decryptteacherKTUID_inStudent(
          req.cookies.teacherKTUID_inStudent
        ),
      });
      if (student !== null) {
        return res.send(
          "<script>alert('Found a Login Session. Redirecting to Dashboard'); window.location.href = '/ClientHome';</script>"
        );
      }
    }
  }
  res.render("Client/login");
});

app.get("/", (req, res) => {
  res.render("index");
});

async function encryptteacherKTUID_inAdmin(teacherKTUID_inAdmin) {
  try {
    const encryptedteacherKTUID_inAdmin = await generateSessionID(
      teacherKTUID_inAdmin
    );

    await Cookie.insertMany({
      sessionID: encryptedteacherKTUID_inAdmin,
      teacherKTUID_inAdmin: teacherKTUID_inAdmin,
    });

    return encryptedteacherKTUID_inAdmin;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
}

async function decryptteacherKTUID_inAdmin(teacherKTUID_inAdmin) {
  try {
    const cookieData = await Cookie.findOne({
      sessionID: teacherKTUID_inAdmin,
    });

    if (cookieData) {
      return cookieData.teacherKTUID_inAdmin;
    }
    return undefined;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
}

function isEmailValid(email) {
  if (!email) return false;

  if (email.length > 254) return false;

  var valid = emailRegex.test(email);
  if (!valid) return false;

  var parts = email.split("@");
  if (parts[0].length > 64) return false;

  var domainParts = parts[1].split(".");
  if (
    domainParts.some(function (part) {
      return part.length > 63;
    })
  )
    return false;

  return true;
}

app.post("/signupTeacher", async (req, res) => {
  try {
    if (!isEmailValid(req.body.email)) {
      return res.render("Admin/register", {
        errorMessage: "Invalid Email",
      });
    }

    const adminData = await Admin.find({
      teacherKTUID: req.body.teacherKTUID.toUpperCase(),
    });

    if (adminData.length > 0) {
      return res.send(
        "<script>alert('Teacher already exists'); window.location.href = '/signupTeacher';</script>"
      );
    }

    const data = {
      name: req.body.name,
      phoneNumber: req.body.phoneNumber,
      teacherKTUID: req.body.teacherKTUID.toUpperCase(),
      email: req.body.email,
      password: await hashPassword(req.body.password),
      academics_Staff_Adivsor_of_Semester: req.body.semester,
      academics_Staff_Adivsor_of_Branch: req.body.branch,
    };

    await Admin.insertMany([data]);

    res.cookie(
      "teacherKTUID_inAdmin",
      await encryptteacherKTUID_inAdmin(req.body.teacherKTUID.toUpperCase()),
      cookieOptions
    );

    return res.redirect("/AdminSettings");
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});

app.post("/loginTeacher", async (req, res) => {
  try {
    const adminData = await Admin.findOne({ email: req.body.email });

    if (!adminData) {
      return res.render("Admin/login", {
        errorMessage: "Teacher not found",
      });
    }

    if (await verifyPassword(req.body.password, adminData.password)) {
      res.cookie(
        "teacherKTUID_inAdmin",
        await encryptteacherKTUID_inAdmin(adminData.teacherKTUID),
        cookieOptions
      );

      return res.redirect("/AdminHome");
    } else {
      return res.render("Admin/login", {
        errorMessage: "Incorrect password",
      });
    }
  } catch (e) {
    return res.render("Admin/login", {
      errorMessage: "Something went wrong",
    });
  }
});

app.post("/logoutTeacher", async (req, res) => {
  try {
    await Cookie.deleteOne({ sessionID: req.cookies.teacherKTUID_inAdmin });

    res.cookie("teacherKTUID_inAdmin", undefined, { maxAge: 0 });

    return res.redirect("/loginTeacher");
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});
app.get("/AdminHome", async (req, res) => {
  try {
    if (
      (await decryptteacherKTUID_inAdmin(req.cookies.teacherKTUID_inAdmin)) ===
      undefined
    ) {
      return res.render("Admin/login", {
        errorMessage: "Invalid User Session",
      });
    }
    const adminData = await Admin.findOne({
      teacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
    });
    const certificates = await Certificate.find({
      certificateTeacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
      certificateSemester: adminData.academics_Staff_Adivsor_of_Semester,
    })
      .sort({ certificateDateOfUpload: -1 })
      .limit(4);

    let certificateData = 0;

    if (certificates.length > 0) {
      certificateData = 1;
    }

    res.status(201).render("Admin/home", {
      AdminName: adminData.name.split(" ")[0],
      Staff_Advisor_of_Semester: adminData.academics_Staff_Adivsor_of_Semester,
      Staff_Advisor_of_Branch: adminData.academics_Staff_Adivsor_of_Branch,
      totalStudentsCount: await getAdminTotalStudentCount(req),
      pendingTaskCount: await getAdminPendingTaskCount(
        req,
        adminData.academics_Staff_Adivsor_of_Semester
      ),
      completedTaskCount: await getAdminCompletedTaskCount(
        req,
        adminData.academics_Staff_Adivsor_of_Semester
      ),
      certificateData: certificateData,
      recentSubmissions: certificates.map((cert) => ({
        studentName: cert.certificateStudentName,
        certificateName: cert.certificateName,
        badgeColor: getBadgeColor(cert.certificateStatus),
        certificateStatus: cert.certificateStatus,
        uploadDate: cert.certificateDateOfUpload.toISOString().split("T")[0],
        studentKTUID: cert.certificateStudentKTUID,
      })),
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});
async function recentSubmissions(req, certStatus, semester) {
  try {
    const certificates = await Certificate.find({
      certificateTeacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
      certificateStatus: certStatus,
      certificateSemester: semester,
    }).sort({ certificateDateOfUpload: -1 });

    const recentSubmissions = await Promise.all(
      certificates.map(async (cert) => {
        const userData = await User.findOne({
          studentKTUID: cert.certificateStudentKTUID,
        });
        return {
          RollNo: userData.rollNo,
          StudentName: cert.certificateStudentName,
          CertificateName: cert.certificateName,
          UploadDate: cert.certificateDateOfUpload.toISOString().split("T")[0],
          StudentKTUID: userData.studentKTUID,
          CertificateID: cert.certificateID.toString(),
        };
      })
    );
    return recentSubmissions;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
}
app.get("/AdminPending", async (req, res) => {
  try {
    if (
      (await decryptteacherKTUID_inAdmin(req.cookies.teacherKTUID_inAdmin)) ===
      undefined
    ) {
      return res.render("Admin/login", {
        errorMessage: "Invalid User Session",
      });
    }

    const adminData = await Admin.findOne({
      teacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
    });

    const recentSubmissionsPending = await recentSubmissions(
      req,
      "Pending",
      adminData.academics_Staff_Adivsor_of_Semester
    );
    const recentSubmissionsOnHold = await recentSubmissions(
      req,
      "On-hold",
      adminData.academics_Staff_Adivsor_of_Semester
    );

    const hasDataPending = recentSubmissionsPending.length > 0;
    const hasDataOnHold = recentSubmissionsOnHold.length > 0;

    res.render("Admin/pages/pending/pending", {
      AdminName: adminData.name.split(" ")[0],
      AdminSemester: adminData.academics_Staff_Adivsor_of_Semester,
      AdminBranch: adminData.academics_Staff_Adivsor_of_Branch,
      recentSubmissionsPending: recentSubmissionsPending,
      recentSubmissionsOnHold: recentSubmissionsOnHold,
      DataPending: hasDataPending,
      DataOnHold: hasDataOnHold,
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});

async function AdminMorePages(
  req,
  res,
  MoreInfocertificateID,
  MoreInfostudentKTUID,
  current
) {
  try {
    const adminData = await Admin.findOne({
      teacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
    });
    const userData = await User.findOne({ studentKTUID: MoreInfostudentKTUID });
    const certificates = await Certificate.findOne({
      certificateID: MoreInfocertificateID,
    });

    if (!userData || !userData.studentKTUID) {
      return res.send(
        "<script>alert('Error: Student data not found.'); window.location.href = '/AdminHome';</script>"
      );
    }

    if (!certificates || !certificates.certificateID) {
      return res.send(
        "<script>alert('Error: Certificate data not found.'); window.location.href = '/AdminHome';</script>"
      );
    }

    if (userData.studentKTUID !== certificates.certificateStudentKTUID) {
      return res.send(
        "<script>alert('Error: Data mismatch found.'); window.location.href = '/AdminHome';</script>"
      );
    }

    if (current === "Pending") {
      res.render("Admin/pages/pending/more-info-pending", {
        AdminName: adminData.name.split(" ")[0],
        AdminSemester: adminData.academics_Staff_Adivsor_of_Semester,
        AdminBranch: adminData.academics_Staff_Adivsor_of_Branch,
        UserName: userData.name,
        studentKTUID: userData.studentKTUID,
        studID: MoreInfostudentKTUID,
        certiID: certificates.certificateID,
        name: certificates.certificateName,
        path: certificates.certificateUploadPath,
        category: certificates.certificateCategory,
        level: certificates.certificateLevel,
        uploadDate: certificates.certificateDateOfUpload
          .toISOString()
          .split("T")[0],
        activityPoints: certificates.certificateActivityPoints,
      });
    } else if (current === "Completed") {
      var rejectStatus;
      if (certificates.certificateRejectReason === "Not Specified") {
        rejectStatus = 1;
      } else {
        rejectStatus = 0;
      }
      res.render("Admin/pages/completed/more-info-completed", {
        AdminName: adminData.name.split(" ")[0],
        AdminSemester: adminData.academics_Staff_Adivsor_of_Semester,
        AdminBranch: adminData.academics_Staff_Adivsor_of_Branch,
        UserName: userData.name,
        studentKTUID: userData.studentKTUID,
        ID: certificates.certificateID,
        name: certificates.certificateName,
        path: certificates.certificateUploadPath,
        category: certificates.certificateCategory,
        level: certificates.certificateLevel,
        uploadDate: certificates.certificateDateOfUpload
          .toISOString()
          .split("T")[0],
        activityPoints: certificates.certificateActivityPoints,
        aditionalNotes: certificates.certificateAdditionalNotes,
        status: certificates.certificateStatus,
        rejectStatus: rejectStatus,
        rejectReason: certificates.certificateRejectReason,
      });
    }
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
}

app.get("/AdminPendingMore", async (req, res) => {
  try {
    if (
      (await decryptteacherKTUID_inAdmin(req.cookies.teacherKTUID_inAdmin)) ===
      undefined
    ) {
      return res.render("Admin/login", {
        errorMessage: "Invalid User Session",
      });
    }

    AdminMorePages(
      req,
      res,
      req.query.CertificateID,
      req.query.StudentKTUID,
      "Pending"
    );
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});

app.get("/AdminCompleted", async (req, res) => {
  try {
    if (
      (await decryptteacherKTUID_inAdmin(req.cookies.teacherKTUID_inAdmin)) ===
      undefined
    ) {
      return res.render("Admin/login", {
        errorMessage: "Invalid User Session",
      });
    }
    const adminData = await Admin.findOne({
      teacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
    });

    const recentSubmissionsApproved = await recentSubmissions(
      req,
      "Approved",
      adminData.academics_Staff_Adivsor_of_Semester
    );
    const recentSubmissionsRejected = await recentSubmissions(
      req,
      "Rejected",
      adminData.academics_Staff_Adivsor_of_Semester
    );

    const hasDataApproved = recentSubmissionsApproved.length > 0;
    const hasDataRejected = recentSubmissionsRejected.length > 0;

    res.render("Admin/pages/completed/completed", {
      AdminName: adminData.name.split(" ")[0],
      AdminSemester: adminData.academics_Staff_Adivsor_of_Semester,
      AdminBranch: adminData.academics_Staff_Adivsor_of_Branch,
      recentSubmissionsApproved: recentSubmissionsApproved,
      recentSubmissionsRejected: recentSubmissionsRejected,
      DataApproved: hasDataApproved,
      DataRejected: hasDataRejected,
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});
app.get("/AdminCompletedMore", async (req, res) => {
  try {
    if (
      (await decryptteacherKTUID_inAdmin(req.cookies.teacherKTUID_inAdmin)) ===
      undefined
    ) {
      return res.render("Admin/login", {
        errorMessage: "Invalid User Session",
      });
    }

    AdminMorePages(
      req,
      res,
      req.query.CertificateID,
      req.query.StudentKTUID,
      "Completed"
    );
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});
app.post("/AdminDeteleButton", async (req, res) => {
  try {
    await Certificate.deleteOne({ certificateID: req.body.certificateID });

    res.send(
      "<script>alert('Successfully deleted the document.'); window.location.href = '/AdminCompleted';</script>"
    );
  } catch {
    return res.send(
      "<script>alert('Error occured.'); window.location.href = '/AdminCompleted';</script>"
    );
  }
});
async function renderStudentList(req, certStatus) {
  try {
    const certificates = await User.find({
      teacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
      statusForCurrentSem: certStatus,
    }).sort({ rollNo: 1 });

    const recentSubmissions = await Promise.all(
      certificates.map(async (cert) => {
        const { totalActivityPoints, remainingActivityPoints } =
          await getAdminActivityPoints(cert.studentKTUID);
        return {
          RollNo: cert.rollNo.toString(),
          StudentName: cert.name,
          StudentKTUID: cert.studentKTUID.toString(),
          earnedAP: totalActivityPoints,
          remainingAP: remainingActivityPoints,
        };
      })
    );

    return recentSubmissions;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
}
app.get("/AdminStudentList", async (req, res) => {
  try {
    if (
      (await decryptteacherKTUID_inAdmin(req.cookies.teacherKTUID_inAdmin)) ===
      undefined
    ) {
      return res.render("Admin/login", {
        errorMessage: "Invalid User Session",
      });
    }
    const adminData = await Admin.findOne({
      teacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
    });

    const renderStudentListUploaded = await renderStudentList(req, "Uploaded");
    const renderStudentListNotUploaded = await renderStudentList(
      req,
      "Not Uploaded"
    );

    const hasDataUploaded = renderStudentListUploaded.length > 0;
    const hasDataNotUploaded = renderStudentListNotUploaded.length > 0;

    res.render("Admin/pages/student-details/student-list", {
      AdminName: adminData.name.split(" ")[0],
      AdminSemester: adminData.academics_Staff_Adivsor_of_Semester,
      AdminBranch: adminData.academics_Staff_Adivsor_of_Branch,
      recentSubmissionsUploaded: renderStudentListUploaded,
      recentSubmissionsNotUploaded: renderStudentListNotUploaded,
      DataUploaded: hasDataUploaded,
      DataNotUploaded: hasDataNotUploaded,
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});
async function getAdminActivityPoints(studentID) {
  try {
    const ApprovedCount = await Certificate.find({
      certificateStudentKTUID: studentID,
      certificateStatus: "Approved",
    });

    var totalActivityPoints = 0;

    for (var i = 0; i < ApprovedCount.length; i++) {
      totalActivityPoints =
        totalActivityPoints + ApprovedCount[i].certificateActivityPoints;
    }

    var remainingActivityPoints = 0;

    if (totalActivityPoints >= 0 && totalActivityPoints <= 200) {
      if (totalActivityPoints >= 0 && totalActivityPoints < 100) {
        remainingActivityPoints = 100 - totalActivityPoints;
      } else if (totalActivityPoints >= 100 && totalActivityPoints <= 200) {
        remainingActivityPoints = 200 - totalActivityPoints;
      }
    }

    if (totalActivityPoints >= 200) {
      totalActivityPoints = 200;
    }

    return {
      totalActivityPoints: totalActivityPoints,
      remainingActivityPoints: remainingActivityPoints,
    };
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
}
app.get("/AdminStudentListMore", async (req, res) => {
  try {
    if (
      (await decryptteacherKTUID_inAdmin(req.cookies.teacherKTUID_inAdmin)) ===
      undefined
    ) {
      return res.render("Admin/login", {
        errorMessage: "Invalid User Session",
      });
    }

    const MoreInfostudentKTUID = req.query.StudentKTUID;

    const adminData = await Admin.findOne({
      teacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
    });
    const userData = await User.findOne({ studentKTUID: MoreInfostudentKTUID });

    const semesters = [1, 2, 3, 4, 5, 6, 7, 8];
    const semData = await Promise.all(
      semesters.map(async (sem) => {
        const data = await fetchCertificateInfo(MoreInfostudentKTUID, sem);
        return { semester: sem, data: data };
      })
    );

    const { firstName, middleName, lastName } = getStudentSplitName(
      userData.name.split(" ")
    );

    const { totalActivityPoints, remainingActivityPoints } =
      await getAdminActivityPoints(MoreInfostudentKTUID);

    res.render("Admin/pages/student-details/more-info-student", {
      AdminName: adminData.name.split(" ")[0],
      AdminSemester: adminData.academics_Staff_Adivsor_of_Semester,
      AdminBranch: adminData.academics_Staff_Adivsor_of_Branch,
      UserName: userData.name,
      firstName: firstName,
      LastName: lastName,
      gender: userData.gender,
      dateOfBirth: userData.dateOfBirth.toISOString().split("T")[0],
      studentKTUID: userData.studentKTUID,
      rollNo: userData.rollNo,
      quota: userData.academics_AdmissionQuota,
      admissionType: userData.academics_AdmissionType,
      dateOfAdmission: userData.academics_DateofAdmission
        .toISOString()
        .split("T")[0],
      admissionNumber: userData.academics_AdmissionNumber,
      userSemester: userData.currentSemester,
      totalActivityPoints: totalActivityPoints,
      semData: semData,
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});

app.get("/AdminSettings", async (req, res) => {
  try {
    if (
      (await decryptteacherKTUID_inAdmin(req.cookies.teacherKTUID_inAdmin)) ===
      undefined
    ) {
      return res.render("Admin/login", {
        errorMessage: "Invalid User Session",
      });
    }
    const adminData = await Admin.findOne({
      teacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
    });
    const name = adminData.name.split(" ");
    let firstName;
    let lastName;
    if (name.length === 1) {
      firstName = name[0];
      lastName = "N/A";
    } else if (name.length === 2) {
      firstName = name[0];
      lastName = name[1];
    } else if (name.length === 3) {
      firstName = name[0];
      lastName = name[2];
    }
    res.render("Admin/pages/settings/settings", {
      AdminName: adminData.name.split(" ")[0],
      AdminSemester: adminData.academics_Staff_Adivsor_of_Semester,
      AdminBranch: adminData.academics_Staff_Adivsor_of_Branch,
      firstName: firstName,
      lastName: lastName,
      email: adminData.email,
      phoneNumber: adminData.phoneNumber,
      dateOfBirth: adminData.dateOfBirth.toISOString().split("T")[0],
      gender: adminData.gender,
      dateOfAdmission: adminData.academics_DateofAdmission
        .toISOString()
        .split("T")[0],
      teacherKTUID: adminData.teacherKTUID,
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});
app.get("/AdminEditSettings", async (req, res) => {
  try {
    if (
      (await decryptteacherKTUID_inAdmin(req.cookies.teacherKTUID_inAdmin)) ===
      undefined
    ) {
      return res.render("Admin/login", {
        errorMessage: "Invalid User Session",
      });
    }
    const adminData = await Admin.findOne({
      teacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
    });
    const name = adminData.name.split(" ");
    let firstName;
    let lastName;
    if (name.length === 1) {
      firstName = name[0];
      lastName = "N/A";
    } else if (name.length === 2) {
      firstName = name[0];
      lastName = name[1];
    } else if (name.length === 3) {
      firstName = name[0];
      lastName = name[2];
    }

    let selectedMale = "";
    let selectedFemale = "";
    let selectedOther = "";

    if (adminData.gender === "Male") {
      selectedMale = "selected";
    } else if (adminData.gender === "Female") {
      selectedFemale = "selected";
    } else {
      selectedOther = "selected";
    }

    let selectedCSE = "";
    let selectedCC = "";
    let selectedEC = "";
    let selectedEEE = "";
    let selectedBranchNone = "";

    if (adminData.academics_Staff_Adivsor_of_Branch === "CSE") {
      selectedCSE = "selected";
    } else if (adminData.academics_Staff_Adivsor_of_Branch === "CC") {
      selectedCC = "selected";
    } else if (adminData.academics_Staff_Adivsor_of_Branch === "EC") {
      selectedEC = "selected";
    } else if (adminData.academics_Staff_Adivsor_of_Branch === "EEE") {
      selectedEEE = "selected";
    } else {
      selectedNone = "selected";
    }

    let selectedSem1 = "";
    let selectedSem2 = "";
    let selectedSem3 = "";
    let selectedSem4 = "";
    let selectedSem5 = "";
    let selectedSem6 = "";
    let selectedSem7 = "";
    let selectedSem8 = "";
    let selectedSemNone = "";

    if (adminData.academics_Staff_Adivsor_of_Semester === 1) {
      selectedSem1 = "selected";
    } else if (adminData.academics_Staff_Adivsor_of_Semester === 2) {
      selectedSem2 = "selected";
    } else if (adminData.academics_Staff_Adivsor_of_Semester === 3) {
      selectedSem3 = "selected";
    } else if (adminData.academics_Staff_Adivsor_of_Semester === 4) {
      selectedSem4 = "selected";
    } else if (adminData.academics_Staff_Adivsor_of_Semester === 5) {
      selectedSem5 = "selected";
    } else if (adminData.academics_Staff_Adivsor_of_Semester === 6) {
      selectedSem6 = "selected";
    } else if (adminData.academics_Staff_Adivsor_of_Semester === 7) {
      selectedSem7 = "selected";
    } else if (adminData.academics_Staff_Adivsor_of_Semester === 8) {
      selectedSem8 = "selected";
    } else {
      selectedSemNone = "selected";
    }

    res.render("Admin/pages/settings/editSettings", {
      AdminName: adminData.name.split(" ")[0],
      AdminSemester: adminData.academics_Staff_Adivsor_of_Semester,
      AdminBranch: adminData.academics_Staff_Adivsor_of_Branch,
      fullName: adminData.name,
      firstName: firstName,
      lastName: lastName,
      email: adminData.email,
      phoneNumber: adminData.phoneNumber,
      dateOfBirth: adminData.dateOfBirth.toISOString().split("T")[0],
      gender: adminData.gender,
      selectedMale: selectedMale,
      selectedFemale: selectedFemale,
      selectedOther: selectedOther,
      selectedCSE: selectedCSE,
      selectedCC: selectedCC,
      selectedEC: selectedEC,
      selectedEEE: selectedEEE,
      selectedBranchNone: selectedBranchNone,
      selectedSem1: selectedSem1,
      selectedSem2: selectedSem2,
      selectedSem3: selectedSem3,
      selectedSem4: selectedSem4,
      selectedSem5: selectedSem5,
      selectedSem6: selectedSem6,
      selectedSem7: selectedSem7,
      selectedSem8: selectedSem8,
      selectedSemNone: selectedSemNone,
      dateOfAdmission: adminData.academics_DateofAdmission
        .toISOString()
        .split("T")[0],
      teacherKTUID: adminData.teacherKTUID,
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});
app.post("/ChangeAdminSettings", async (req, res) => {
  try {
    var data;
    if (req.body.PIpassword === "") {
      data = {
        name: req.body.PIfullname,
        email: req.body.PIemail,
        phoneNumber: req.body.PIphonenumber,
        dateOfBirth: req.body.PIdob,
        teacherKTUID: req.body.Aktuid.toUpperCase(),
        gender: req.body.PIgender,
        academics_DateofAdmission: req.body.Aadmissiondate,
        academics_Staff_Adivsor_of_Branch: req.body.Abranch,
        academics_Staff_Adivsor_of_Semester: req.body.Asemester,
      };
    } else {
      data = {
        name: req.body.PIfullname,
        password: await hashPassword(req.body.PIpassword),
        email: req.body.PIemail,
        phoneNumber: req.body.PIphonenumber,
        dateOfBirth: req.body.PIdob,
        teacherKTUID: req.body.Aktuid.toUpperCase(),
        gender: req.body.PIgender,
        academics_DateofAdmission: req.body.Aadmissiondate,
        academics_Staff_Adivsor_of_Branch: req.body.Abranch,
        academics_Staff_Adivsor_of_Semester: req.body.Asemester,
      };
    }

    if (
      (await decryptteacherKTUID_inAdmin(req.cookies.teacherKTUID_inAdmin)) !==
      req.body.Aktuid.toUpperCase()
    ) {
      const existUser = await Admin.find({
        teacherKTUID: req.body.Aktuid.toUpperCase(),
      });
      if (existUser.length > 0) {
        return res.send(
          "<script>alert('Failed to Update Settings. KTUID already exists.'); window.location.href = '/AdminSettings';</script>"
        );
      }
    }

    const certificateTeacherID = await Certificate.find({
      certificateTeacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
    });

    let certificateStatus = false;

    if (certificateTeacherID.length > 0) {
      certificateStatus = true;
    }

    const cookieStudentTeacher = await Cookie.findOne({
      teacherKTUID_inStudent: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
    });

    let cookieStudentTeacherStatus = false;

    if (cookieStudentTeacher !== null) {
      cookieStudentTeacherStatus = true;
    }

    const userTeacherID = await User.find({
      teacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
    });

    let userTeacherStatus = false;

    if (userTeacherID.length > 0) {
      userTeacherStatus = true;
    }

    if (certificateStatus) {
      await Certificate.updateMany(
        {
          certificateTeacherKTUID: await decryptteacherKTUID_inAdmin(
            req.cookies.teacherKTUID_inAdmin
          ),
        },
        { certificateTeacherKTUID: req.body.Aktuid.toUpperCase() }
      );
    }

    if (cookieStudentTeacherStatus) {
      await Cookie.updateMany(
        {
          teacherKTUID_inStudent: await decryptteacherKTUID_inAdmin(
            req.cookies.teacherKTUID_inAdmin
          ),
        },
        {
          teacherKTUID_inStudent: req.body.Aktuid.toUpperCase(),
        }
      );
    }

    if (userTeacherStatus) {
      await User.updateMany(
        {
          teacherKTUID: await decryptteacherKTUID_inAdmin(
            req.cookies.teacherKTUID_inAdmin
          ),
        },
        {
          teacherKTUID: req.body.Aktuid,
          currentSemester: req.body.Asemester,
        }
      );
    }

    await Admin.updateOne(
      {
        teacherKTUID: await decryptteacherKTUID_inAdmin(
          req.cookies.teacherKTUID_inAdmin
        ),
      },
      data
    );

    res.cookie(
      "teacherKTUID_inAdmin",
      await encryptteacherKTUID_inAdmin(req.body.Aktuid.toUpperCase()),
      cookieOptions
    );

    res.send(
      "<script>alert('Successfully updated the profile.'); window.location.href = '/AdminSettings';</script>"
    );
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});

async function getAdminApprovedCertificateActivityPoints(req, studentID) {
  try {
    const certificateApprovedCount = await Certificate.find({
      certificateStudentKTUID: studentID,
      certificateStatus: "Approved",
    });

    var totalActivityPoints = 0;

    for (var i = 0; i < certificateApprovedCount.length; i++) {
      totalActivityPoints =
        totalActivityPoints +
        certificateApprovedCount[i].certificateActivityPoints;
    }

    if (totalActivityPoints >= 200) {
      totalActivityPoints = 200;
    }

    return totalActivityPoints;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
}
app.post("/AdminApprove", async (req, res) => {
  try {
    const studentID = req.body.StudentKTUID.split(" ")[0];

    let exceedAP = await getAdminApprovedCertificateActivityPoints(
      req,
      studentID
    );

    if (exceedAP > 200) {
      if (
        (await getAdminApprovedCertificateActivityPoints(req, studentID)) ===
        200
      ) {
        await Certificate.updateOne(
          {
            certificateStudentKTUID: studentID,
            certificateID: req.body.StudentKTUID.split(" ")[1],
          },
          {
            certificateStatus: "Rejected",
          }
        );
        return res.send(
          "<script>alert('Rejected: Activity Points already crossed 200'); window.location.href = '/AdminPending';</script>"
        );
      } else {
        await Certificate.updateOne(
          {
            certificateStudentKTUID: studentID,
            certificateID: req.body.StudentKTUID.split(" ")[1],
          },
          {
            certificateActivityPoints: exceedAP - 200,
            certificateStatus: "Approved",
          }
        );
        return res.send(
          "<script>alert('Approved: Action Successful. Note that this student reached 200 activity points.'); window.location.href = '/AdminPending';</script>"
        );
      }
    }

    const newAP = req.body.certificateUpdateAP;

    if (newAP !== "") {
      await Certificate.updateOne(
        {
          certificateStudentKTUID: studentID,
          certificateID: req.body.StudentKTUID.split(" ")[1],
        },
        {
          certificateActivityPoints: newAP,
          certificateStatus: "Approved",
        }
      );
      return res.send(
        "<script>alert('Approved: Action Successful. Successful changing the Activity Points as well.'); window.location.href = '/AdminPending';</script>"
      );
    }

    await Certificate.updateOne(
      {
        certificateStudentKTUID: studentID,
        certificateID: req.body.StudentKTUID.split(" ")[1],
      },
      {
        certificateStatus: "Approved",
      }
    );

    res.send(
      "<script>alert('Approved: Action Successful'); window.location.href = '/AdminPending';</script>"
    );
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});
app.post("/AdminReject", async (req, res) => {
  try {
    const studentID = req.body.StudentKTUID.split(" ")[0];

    try {
      await Certificate.updateOne(
        {
          certificateStudentKTUID: studentID,
          certificateID: req.body.StudentKTUID.split(" ")[1],
        },
        { certificateStatus: "Rejected" }
      );
    } catch (error) {
      res.status(500).render("error/500", {
        status: 0,
        sessionID: req.cookies.teacherKTUID_inAdmin,
        error: error,
      });
    }

    const reasonRejection = req.body.certificateRejectReason;

    if (reasonRejection !== "") {
      try {
        await Certificate.updateOne(
          {
            certificateStudentKTUID: studentID,
            certificateID: req.body.StudentKTUID.split(" ")[1],
          },
          { certificateRejectReason: reasonRejection }
        );
      } catch {
        return res.send(
          "<script>alert('Rejected: Action Unsuccessful'); window.location.href = '/AdminPending';</script>"
        );
      }
      return res.send(
        "<script>alert('Rejected: Action Successful'); window.location.href = '/AdminPending';</script>"
      );
    } else {
      res.send(
        "<script>alert('Rejected: Action Successful. You had rejected with no message.'); window.location.href = '/AdminPending';</script>"
      );
    }
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});
app.post("/AdminOnHold", async (req, res) => {
  try {
    try {
      await Certificate.updateOne(
        {
          certificateStudentKTUID: req.body.StudentKTUID.split(" ")[0],
          certificateID: req.body.StudentKTUID.split(" ")[1],
        },
        { certificateStatus: "On-hold" }
      );
    } catch {
      return res.send(
        "<script>alert('On Hold: Action Unsuccessful'); window.location.href = '/AdminPending';</script>"
      );
    }

    res.send(
      "<script>alert('On Hold: Action Successful'); window.location.href = '/AdminPending';</script>"
    );
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});

app.post("/AdminDeteleProfile", async (req, res) => {
  try {
    await Admin.deleteOne({
      teacherKTUID: await decryptteacherKTUID_inAdmin(
        req.cookies.teacherKTUID_inAdmin
      ),
    });

    await Cookie.deleteOne({ sessionID: req.cookies.teacherKTUID_inAdmin });

    res.cookie("teacherKTUID_inAdmin", undefined, { maxAge: 0 });

    return res.send(
      "<script>alert('Successfully deleted your Profile.'); window.location.href = '/loginTeacher';</script>"
    );
  } catch (error) {
    res.status(500).render("error/500", {
      status: 0,
      sessionID: req.cookies.teacherKTUID_inAdmin,
      error: error,
    });
  }
});

async function getStudentBranch(req) {
  const adminData = await Admin.findOne({
    teacherKTUID: await decryptteacherKTUID_inStudent(
      req.cookies.teacherKTUID_inStudent
    ),
  });

  if (adminData == null) {
    return "N/A";
  } else {
    return adminData.academics_Staff_Adivsor_of_Branch;
  }
}

async function encryptteacherKTUID_inStudent(teacherKTUID_inStudent) {
  try {
    const encryptedteacherKTUID_inStudent = await generateSessionID(
      teacherKTUID_inStudent
    );

    await Cookie.insertMany({
      sessionID: encryptedteacherKTUID_inStudent,
      teacherKTUID_inStudent: teacherKTUID_inStudent,
    });

    return encryptedteacherKTUID_inStudent;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
}

async function decryptteacherKTUID_inStudent(teacherKTUID_inStudent) {
  try {
    const cookieData = await Cookie.findOne({
      sessionID: teacherKTUID_inStudent,
    });

    if (cookieData) {
      return cookieData.teacherKTUID_inStudent;
    }
    return undefined;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
}
async function encryptstudentKTUID_inStudent(studentKTUID_inStudent) {
  try {
    const encryptedstudentKTUID_inStudent = await generateSessionID(
      studentKTUID_inStudent
    );

    await Cookie.insertMany({
      sessionID: encryptedstudentKTUID_inStudent,
      studentKTUID_inStudent: studentKTUID_inStudent,
    });

    return encryptedstudentKTUID_inStudent;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
}

async function decryptstudentKTUID_inStudent(studentKTUID_inStudent) {
  try {
    const cookieData = await Cookie.findOne({
      sessionID: studentKTUID_inStudent,
    });

    if (cookieData) {
      return cookieData.studentKTUID_inStudent;
    }
    return undefined;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
}

app.post("/signupStudent", async (req, res) => {
  try {
    if (!isEmailValid(req.body.email)) {
      return res.render("Client/register", {
        errorMessage: "Invalid Email",
      });
    }
    const userData = await User.find({
      studentKTUID: req.body.studentKTUID.toUpperCase(),
    });

    if (userData.length > 0) {
      return res.send(
        "<script>alert('Student already exists'); window.location.href = '/signupStudent';</script>"
      );
    }

    const adminData = await Admin.findOne({
      teacherKTUID: req.body.teacherKTUID.toUpperCase(),
    });

    if (adminData === null) {
      return res.render("Client/register", {
        errorMessage: "Teacher doesn't exists",
      });
    }

    const data = {
      name: req.body.name,
      phoneNumber: req.body.phoneNumber,
      teacherKTUID: req.body.teacherKTUID.toUpperCase(),
      studentKTUID: req.body.studentKTUID.toUpperCase(),
      email: req.body.email,
      password: await hashPassword(req.body.password),
      currentSemester: adminData.academics_Staff_Adivsor_of_Semester,
    };
    await User.insertMany([data]);

    res.cookie(
      "teacherKTUID_inStudent",
      await encryptteacherKTUID_inStudent(req.body.teacherKTUID.toUpperCase()),
      cookieOptions
    );
    res.cookie(
      "studentKTUID_inStudent",
      await encryptstudentKTUID_inStudent(req.body.studentKTUID.toUpperCase()),
      cookieOptions
    );

    return res.redirect("/ClientSettings");
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
});
app.post("/loginStudent", async (req, res) => {
  try {
    const userData = await User.findOne({ email: req.body.email });

    if (!userData) {
      return res.render("Client/login", {
        errorMessage: "Student not found",
      });
    }

    if (await verifyPassword(req.body.password, userData.password)) {
      res.cookie(
        "teacherKTUID_inStudent",
        await encryptteacherKTUID_inStudent(userData.teacherKTUID),
        cookieOptions
      );
      res.cookie(
        "studentKTUID_inStudent",
        await encryptstudentKTUID_inStudent(userData.studentKTUID),
        cookieOptions
      );
      return res.redirect("/ClientHome");
    } else {
      return res.render("Client/login", {
        errorMessage: "Incorrect password",
      });
    }
  } catch (e) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
});

app.post("/logoutStudent", async (req, res) => {
  try {
    await Cookie.deleteOne({ sessionID: req.cookies.teacherKTUID_inStudent });
    await Cookie.deleteOne({ sessionID: req.cookies.studentKTUID_inStudent });

    res.cookie("teacherKTUID_inStudent", undefined, { maxAge: 0 });
    res.cookie("studentKTUID_inStudent", undefined, { maxAge: 0 });
    return res.redirect("/loginStudent");
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
});

async function getClientActivityPoints(req) {
  try {
    const ApprovedCount = await Certificate.find({
      certificateStudentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
      certificateStatus: "Approved",
    });

    var totalActivityPoints = 0;

    for (var i = 0; i < ApprovedCount.length; i++) {
      totalActivityPoints =
        totalActivityPoints + ApprovedCount[i].certificateActivityPoints;
    }

    if (totalActivityPoints >= 200) {
      totalActivityPoints = 200;
    }
    return totalActivityPoints;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
}
async function getClientCertificateActivityPoints(req) {
  try {
    const certificateCount = await Certificate.find({
      certificateStudentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
      certificateStatus: { $ne: "Rejected" },
    });

    var totalActivityPoints = 0;

    for (var i = 0; i < certificateCount.length; i++) {
      totalActivityPoints =
        totalActivityPoints + certificateCount[i].certificateActivityPoints;
    }

    if (totalActivityPoints >= 200) {
      totalActivityPoints = 200;
    }
    return totalActivityPoints;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
}
async function getClientPendingApprovals(req, userData) {
  try {
    const PendingCount = await Certificate.find({
      certificateStudentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
      certificateStatus: "Pending",
      certificateSemester: userData.currentSemester,
    });
    const OnHoldCount = await Certificate.find({
      certificateStudentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
      certificateStatus: "On-hold",
      certificateSemester: userData.currentSemester,
    });
    const totalPendingCount = PendingCount.length + OnHoldCount.length;
    if (totalPendingCount > 0) {
      return totalPendingCount;
    }
    return 0;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
}
async function getClientCompletedTaskCount(req, userData) {
  try {
    const approved = await Certificate.find({
      certificateStudentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
      certificateStatus: "Approved",
      certificateSemester: userData.currentSemester,
    });
    const rejected = await Certificate.find({
      certificateStudentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
      certificateStatus: "Rejected",
      certificateSemester: userData.currentSemester,
    });
    const totalCompletedCount = approved.length + rejected.length;
    if (totalCompletedCount > 0) {
      return totalCompletedCount;
    }
    return 0;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
}

async function checkStudentTeacher(req, res) {
  const adminData = await Admin.findOne({
    teacherKTUID: await decryptteacherKTUID_inStudent(
      req.cookies.teacherKTUID_inStudent
    ),
  });

  if (adminData === null) {
    return res.send(
      "<script>alert('We are unable to find the KTUID your teacher. Please update it immediately to continue using our service.'); window.location.href = '/ClientEditSettings';</script>"
    );
  }
}

app.get("/ClientHome", async (req, res) => {
  try {
    if (
      (await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      )) === undefined ||
      (await decryptteacherKTUID_inStudent(
        req.cookies.teacherKTUID_inStudent
      )) === undefined
    ) {
      return res.render("Client/login", {
        errorMessage: "Invalid User Session",
      });
    }

    await checkStudentTeacher(req, res);

    const adminData = await Admin.findOne({
      teacherKTUID: await decryptteacherKTUID_inStudent(
        req.cookies.teacherKTUID_inStudent
      ),
    });

    const userData = await User.findOne({
      studentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });

    const certificates = await Certificate.find({
      certificateStudentKTUID: userData.studentKTUID,
      certificateSemester: userData.currentSemester,
    })
      .sort({ certificateDateOfUpload: -1 })
      .limit(4);

    let certificateData = 0;

    if (certificates.length > 0) {
      certificateData = 1;
    }

    let earnedAP = await getClientActivityPoints(req);
    let totalAP = 0;
    let remainingAP = 0;

    if (earnedAP >= 0 && earnedAP < 100) {
      totalAP = 100;
      remainingAP = totalAP - earnedAP;
    } else if (earnedAP >= 100 && earnedAP <= 200) {
      totalAP = 200;
      remainingAP = totalAP - earnedAP;
    }

    let warningStatus = 1;

    if (userData.currentSemester === 7 || userData.currentSemester === 8) {
      if (earnedAP >= 0 && earnedAP < 100) {
        warningStatus = 0;
      }
    }

    let semesterWarningStatus = 1;
    if (
      userData.currentSemester !== adminData.academics_Staff_Adivsor_of_Semester
    ) {
      semesterWarningStatus = 0;
    }

    res.status(201).render("Client/home", {
      StudentName: userData.name.split(" ")[0],
      StudentSemester: userData.currentSemester,
      StudentBranch: await getStudentBranch(req),
      earnedAP: earnedAP,
      totalAP: totalAP,
      remainingAP: remainingAP,
      PendingApprovals: await getClientPendingApprovals(req, userData),
      CompletedApprovals: await getClientCompletedTaskCount(req, userData),
      warningStatus: warningStatus,
      semesterWarningStatus: semesterWarningStatus,
      certificateData: certificateData,
      recentSubmissions: certificates.map((cert) => ({
        certificateID: cert.certificateID,
        certificateName: cert.certificateName,
        certificateStatus: cert.certificateStatus,
        badgeColor: getBadgeColor(cert.certificateStatus),
        certificatePoints: cert.certificateActivityPoints,
        uploadDate: cert.certificateDateOfUpload.toISOString().split("T")[0],
      })),
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
});

async function renderClientInfo(req, certStatus) {
  try {
    const userData = await User.findOne({
      studentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });

    const certificates = await Certificate.find({
      certificateStudentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
      certificateStatus: certStatus,
      certificateSemester: userData.currentSemester,
    }).sort({ certificateDateOfUpload: -1 });

    let SlNo = 1;

    return certificates.map((cert) => ({
      SlNo: SlNo++,
      certificateID: cert.certificateID,
      certificateName: cert.certificateName,
      certificatePoints: cert.certificateActivityPoints,
      uploadDate: cert.certificateDateOfUpload.toISOString().split("T")[0],
    }));
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
}
app.get("/ClientSubmitted", async (req, res) => {
  try {
    if (
      (await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      )) === undefined ||
      (await decryptteacherKTUID_inStudent(
        req.cookies.teacherKTUID_inStudent
      )) === undefined
    ) {
      return res.render("Client/login", {
        errorMessage: "Invalid User Session",
      });
    }

    await checkStudentTeacher(req, res);

    const userData = await User.findOne({
      studentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });

    const renderClientInfoPending = await renderClientInfo(req, "Pending");
    const renderClientInfoOnHold = await renderClientInfo(req, "On-hold");

    const hasDataPending = renderClientInfoPending.length > 0;
    const hasDataOnHold = renderClientInfoOnHold.length > 0;

    res.render("Client/pages/Uploads/submitted", {
      StudentName: userData.name.split(" ")[0],
      StudentSemester: userData.currentSemester,
      StudentBranch: await getStudentBranch(req),
      submitted: renderClientInfoPending,
      OnHold: renderClientInfoOnHold,
      DataSubmitted: hasDataPending,
      DataOnHold: hasDataOnHold,
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
});
app.get("/ClientApproved", async (req, res) => {
  try {
    if (
      (await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      )) === undefined ||
      (await decryptteacherKTUID_inStudent(
        req.cookies.teacherKTUID_inStudent
      )) === undefined
    ) {
      return res.render("Client/login", {
        errorMessage: "Invalid User Session",
      });
    }

    await checkStudentTeacher(req, res);

    const userData = await User.findOne({
      studentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });

    const renderClientInfoApproved = await renderClientInfo(req, "Approved");
    const hasDataApproved = renderClientInfoApproved.length > 0;

    res.render("Client/pages/Uploads/approved", {
      StudentName: userData.name.split(" ")[0],
      StudentSemester: userData.currentSemester,
      StudentBranch: await getStudentBranch(req),
      approved: renderClientInfoApproved,
      DataApproved: hasDataApproved,
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
});
app.get("/ClientRejected", async (req, res) => {
  try {
    if (
      (await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      )) === undefined ||
      (await decryptteacherKTUID_inStudent(
        req.cookies.teacherKTUID_inStudent
      )) === undefined
    ) {
      return res.render("Client/login", {
        errorMessage: "Invalid User Session",
      });
    }

    await checkStudentTeacher(req, res);

    const userData = await User.findOne({
      studentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });

    const renderClientInfoRejected = await renderClientInfo(req, "Rejected");
    const hasDataRejected = renderClientInfoRejected.length > 0;

    res.render("Client/pages/Uploads/rejected", {
      StudentName: userData.name.split(" ")[0],
      StudentSemester: userData.currentSemester,
      StudentBranch: await getStudentBranch(req),
      rejected: renderClientInfoRejected,
      DataRejected: hasDataRejected,
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
});

app.get("/ClientUploadsMore", async (req, res) => {
  try {
    if (
      (await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      )) === undefined ||
      (await decryptteacherKTUID_inStudent(
        req.cookies.teacherKTUID_inStudent
      )) === undefined
    ) {
      return res.render("Client/login", {
        errorMessage: "Invalid User Session",
      });
    }

    await checkStudentTeacher(req, res);

    const MoreInfocertificateID = req.query.CertificateID;

    const userData = await User.findOne({
      studentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });

    const certificates = await Certificate.findOne({
      certificateID: MoreInfocertificateID,
    });

    if (!userData || !userData.studentKTUID) {
      return res.send(
        "<script>alert('Error: Student data not found.'); window.location.href = '/ClientHome';</script>"
      );
    }

    if (!certificates || !certificates.certificateID) {
      return res.send(
        "<script>alert('Error: Certificate data not found.'); window.location.href = '/ClientHome';</script>"
      );
    }

    if (userData.studentKTUID !== certificates.certificateStudentKTUID) {
      return res.send(
        "<script>alert('Error: Data mismatch found.'); window.location.href = '/ClientHome';</script>"
      );
    }

    var rejectStatus;
    if (certificates.certificateRejectReason === "Not Specified") {
      rejectStatus = 1;
    } else {
      rejectStatus = 0;
    }

    var deleteButton;
    if (certificates.certificateStatus === "Pending") {
      deleteButton = 0;
    } else {
      deleteButton = 1;
    }

    res.render("Client/pages/Uploads/more-info-uploads", {
      StudentName: userData.name.split(" ")[0],
      StudentSemester: userData.currentSemester,
      StudentBranch: await getStudentBranch(req),
      ID: certificates.certificateID,
      name: certificates.certificateName,
      level: certificates.certificateLevel,
      category: certificates.certificateCategory,
      additionalNotes: certificates.certificateAdditionalNotes,
      path: certificates.certificateUploadPath,
      activityPoints: certificates.certificateActivityPoints,
      uploadDate: certificates.certificateDateOfUpload
        .toISOString()
        .split("T")[0],
      rejectStatus: rejectStatus,
      rejectReason: certificates.certificateRejectReason,
      deleteButton: deleteButton,
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
});

app.post("/ClientDeteleButton", async (req, res) => {
  try {
    await Certificate.deleteOne({ certificateID: req.body.certificateID });

    res.send(
      "<script>alert('Successfully deleted the document.'); window.location.href = '/ClientSubmitted';</script>"
    );
  } catch (error) {
    return res.send(
      "<script>alert('Error occured.'); window.location.href = '/ClientSubmitted';</script>"
    );
  }
});

app.get("/ClientEditCertificate", async (req, res) => {
  try {
    if (
      (await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      )) === undefined ||
      (await decryptteacherKTUID_inStudent(
        req.cookies.teacherKTUID_inStudent
      )) === undefined
    ) {
      return res.render("Client/login", {
        errorMessage: "Invalid User Session",
      });
    }

    const MoreInfocertificateID = req.query.CertificateID;
    if (
      (await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      )) === undefined
    ) {
      return res.render("Client/login", {
        errorMessage: "Invalid User Session",
      });
    }

    await checkStudentTeacher(req, res);

    const certificates = await Certificate.findOne({
      certificateID: MoreInfocertificateID,
    });

    let OPL0 = "";
    let OPL1 = "";
    let OPL2 = "";
    let OPL3 = "";
    let OPL4 = "";
    let OPL5 = "";
    let OPL6 = "";
    let OPL7 = "";
    let OPL8 = "";

    if (certificates.certificateLevel === "Level I - College Events") {
      OPL1 = "selected";
    } else if (certificates.certificateLevel === "Level II - Zonal Events") {
      OPL2 = "selected";
    } else if (
      certificates.certificateLevel === "Level III - State/ University Events"
    ) {
      OPL3 = "selected";
    } else if (certificates.certificateLevel === "Level IV - National Events") {
      OPL4 = "selected";
    } else if (
      certificates.certificateLevel === "Level V - International Events"
    ) {
      OPL5 = "selected";
    } else if (certificates.certificateLevel === "Core coordinator") {
      OPL6 = "selected";
    } else if (certificates.certificateLevel === "Sub coordinator") {
      OPL7 = "selected";
    } else if (certificates.certificateLevel === "Volunteer") {
      OPL8 = "selected";
    } else {
      OPL0 = "selected";
    }

    let OPC00 = "";
    let OPC01 = "";
    let OPC02 = "";
    let OPC03 = "";
    let OPC04 = "";
    let OPC05 = "";
    let OPC06 = "";
    let OPC07 = "";
    let OPC08 = "";
    let OPC09 = "";
    let OPC10 = "";
    let OPC11 = "";
    let OPC12 = "";
    let OPC13 = "";
    let OPC14 = "";
    let OPC15 = "";
    let OPC16 = "";
    let OPC17 = "";
    let OPC18 = "";
    let OPC19 = "";
    let OPC20 = "";
    let OPC21 = "";
    let OPC22 = "";
    let OPC23 = "";
    let OPC24 = "";
    let OPC25 = "";
    let OPC26 = "";
    let OPC27 = "";
    let OPC28 = "";
    let OPC29 = "";
    let OPC30 = "";
    let OPC31 = "";
    let OPC32 = "";
    let OPC33 = "";
    let OPC34 = "";
    let OPC35 = "";

    if (certificates.certificateCategory === "N C C") {
      OPC01 = "selected";
    } else if (certificates.certificateCategory === "N S S") {
      OPC02 = "selected";
    } else if (
      certificates.certificateCategory === "Sports / Games - Participation"
    ) {
      OPC03 = "selected";
    } else if (
      certificates.certificateCategory === "Sports / Games - First Prize"
    ) {
      OPC04 = "selected";
    } else if (
      certificates.certificateCategory === "Sports / Games - Second Prize"
    ) {
      OPC05 = "selected";
    } else if (
      certificates.certificateCategory === "Sports / Games - Third Prize"
    ) {
      OPC06 = "selected";
    } else if (
      certificates.certificateCategory ===
      "Music / Performing arts / Literary arts - Participation"
    ) {
      OPC07 = "selected";
    } else if (
      certificates.certificateCategory ===
      "Music / Performing arts / Literary arts - First Prize"
    ) {
      OPC08 = "selected";
    } else if (
      certificates.certificateCategory ===
      "Music / Performing arts / Literary arts - Second Prize"
    ) {
      OPC09 = "selected";
    } else if (
      certificates.certificateCategory ===
      "Music / Performing arts / Literary arts - Third Prize"
    ) {
      OPC10 = "selected";
    } else if (certificates.certificateCategory === "Tech Fest, Tech Quiz") {
      OPC11 = "selected";
    } else if (
      certificates.certificateCategory ===
      "MOOC with final assessment certificate"
    ) {
      OPC12 = "selected";
    } else if (
      certificates.certificateCategory ===
      "Competitions conducted by Professional Societies - (IEEE, IET, ASME, SAE, NASA etc.)"
    ) {
      OPC13 = "selected";
    } else if (
      certificates.certificateCategory ===
      "Attending Full time Conference/ Seminars / Exhibitions/ Workshop/ STTP conducted at IITs /NITs"
    ) {
      OPC14 = "selected";
    } else if (
      certificates.certificateCategory ===
      "Paper presentation/ publication at IITs /NITs"
    ) {
      OPC15 = "selected";
    } else if (
      certificates.certificateCategory === "Poster Presentation at IITs /NITs"
    ) {
      OPC16 = "selected";
    } else if (
      certificates.certificateCategory ===
      "Industrial Training/ Internship (atleast for 5 full days)"
    ) {
      OPC17 = "selected";
    } else if (
      certificates.certificateCategory === "Industrial/ Exhibition visits"
    ) {
      OPC18 = "selected";
    } else if (
      certificates.certificateCategory ===
      "Foreign Language Skill (TOEFL/ IELTS/ BEC exams etc.)"
    ) {
      OPC19 = "selected";
    } else if (
      certificates.certificateCategory === "Start-up Company Registered legally"
    ) {
      OPC20 = "selected";
    } else if (certificates.certificateCategory === "Patent-Filed") {
      OPC21 = "selected";
    } else if (certificates.certificateCategory === "Patent - Published") {
      OPC22 = "selected";
    } else if (certificates.certificateCategory === "Patent- Approved") {
      OPC23 = "selected";
    } else if (certificates.certificateCategory === "Patent- Licensed") {
      OPC24 = "selected";
    } else if (
      certificates.certificateCategory === "Prototype developed and tested"
    ) {
      OPC25 = "selected";
    } else if (
      certificates.certificateCategory === "Awards for Products developed"
    ) {
      OPC26 = "selected";
    } else if (
      certificates.certificateCategory ===
      "Innovative technologies developed and used by industries/users"
    ) {
      OPC27 = "selected";
    } else if (
      certificates.certificateCategory ===
      "Got venture capital funding for innovative ideas/products."
    ) {
      OPC28 = "selected";
    } else if (
      certificates.certificateCategory ===
      "Startup Employment (Offering jobs to two persons not less than Rs. 15000/- per month)"
    ) {
      OPC29 = "selected";
    } else if (certificates.certificateCategory === "Societal innovations") {
      OPC30 = "selected";
    } else if (
      certificates.certificateCategory ===
      "Student Professional Societies (IEEE, IET, ASME, SAE, NASA etc.)"
    ) {
      OPC31 = "selected";
    } else if (
      certificates.certificateCategory ===
      "College Association Chapters (Mechanical, Civil, Electrical etc.)"
    ) {
      OPC32 = "selected";
    } else if (
      certificates.certificateCategory ===
      "Festival & Technical Events (College approved)"
    ) {
      OPC33 = "selected";
    } else if (certificates.certificateCategory === "Hobby Clubs") {
      OPC34 = "selected";
    } else if (
      certificates.certificateCategory === "Elected student representatives"
    ) {
      OPC35 = "selected";
    } else {
      OPC00 = "selected";
    }

    const userData = await User.findOne({
      studentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });
    res.status(201).render("Client/pages/Uploads/edit-more-uploads", {
      StudentName: userData.name.split(" ")[0],
      StudentSemester: userData.currentSemester,
      StudentBranch: await getStudentBranch(req),
      ID: MoreInfocertificateID,
      certiName: certificates.certificateName,
      OPL0: OPL0,
      OPL1: OPL1,
      OPL2: OPL2,
      OPL3: OPL3,
      OPL4: OPL4,
      OPL5: OPL5,
      OPL6: OPL6,
      OPL7: OPL7,
      OPL8: OPL8,
      OPC00: OPC00,
      OPC01: OPC01,
      OPC02: OPC02,
      OPC03: OPC03,
      OPC04: OPC04,
      OPC05: OPC05,
      OPC06: OPC06,
      OPC07: OPC07,
      OPC08: OPC08,
      OPC09: OPC09,
      OPC10: OPC10,
      OPC11: OPC11,
      OPC12: OPC12,
      OPC13: OPC13,
      OPC14: OPC14,
      OPC15: OPC15,
      OPC16: OPC16,
      OPC17: OPC17,
      OPC18: OPC18,
      OPC19: OPC19,
      OPC20: OPC20,
      OPC21: OPC21,
      OPC22: OPC22,
      OPC23: OPC23,
      OPC24: OPC24,
      OPC25: OPC25,
      OPC26: OPC26,
      OPC27: OPC27,
      OPC28: OPC28,
      OPC29: OPC29,
      OPC30: OPC30,
      OPC31: OPC31,
      OPC32: OPC32,
      OPC33: OPC33,
      OPC34: OPC34,
      OPC35: OPC35,
      certiAdditionalNotes: certificates.certificateAdditionalNotes,
      uploadPath: certificates.certificateUploadPath,
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
});
app.post("/ClientEditCertificate", async (req, res) => {
  try {
    const userData = await User.findOne({
      studentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });

    const certificate = await Certificate.findOne({
      certificateID: req.body.certificateID,
    });

    if (uploadedFilePath === undefined) {
      uploadedFilePath = certificate.certificateUploadPath;
    }

    const data = {
      certificateStudentName: userData.name,
      certificateStudentKTUID: userData.studentKTUID,
      certificateTeacherKTUID: userData.teacherKTUID,
      certificateName: req.body.certiName,
      certificateLevel: req.body.certiLevel,
      certificateCategory: req.body.certiCategory,
      certificateAdditionalNotes: req.body.certiAdditionalNotes,
      certificateUploadPath: uploadedFilePath,
      certificateActivityPoints: calculateCertificateActivityPoints(
        req.body.certiLevel,
        req.body.certiCategory
      ),
      certificateDateOfUpload: new Date(),
      certificateStatus: "Pending",
    };

    await Certificate.updateOne(
      { certificateID: req.body.certificateID },
      data
    );

    res.send(
      "<script>alert('Successfully Updated.'); window.location.href = '/ClientSubmitted';</script>"
    );

    uploadedFilePath = undefined;
  } catch (error) {
    return res.send(
      "<script>alert('Error inserting data.'); window.location.href = '/ClientSubmitted';</script>"
    );
  }
});

function getStudentSplitName(name) {
  let firstName;
  let middleName;
  let lastName;
  if (name.length === 1) {
    firstName = name[0];
    middleName = "N/A";
    lastName = "N/A";
  } else if (name.length === 2) {
    firstName = name[0];
    middleName = "N/A";
    lastName = name[1];
  } else if (name.length === 3) {
    firstName = name[0];
    middleName = name[1];
    lastName = name[2];
  }
  return { firstName: firstName, middleName: middleName, lastName: lastName };
}

app.get("/ClientSettings", async (req, res) => {
  try {
    if (
      (await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      )) === undefined ||
      (await decryptteacherKTUID_inStudent(
        req.cookies.teacherKTUID_inStudent
      )) === undefined
    ) {
      return res.render("Client/login", {
        errorMessage: "Invalid User Session",
      });
    }

    await checkStudentTeacher(req, res);

    const adminData = await Admin.findOne({
      teacherKTUID: await decryptteacherKTUID_inStudent(
        req.cookies.teacherKTUID_inStudent
      ),
    });

    const userData = await User.findOne({
      studentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });

    const { firstName, middleName, lastName } = getStudentSplitName(
      userData.name.split(" ")
    );

    res.render("Client/pages/settings/settings", {
      StudentName: userData.name.split(" ")[0],
      StudentSemester: userData.currentSemester,
      StudentBranch: await getStudentBranch(req),
      firstName: firstName,
      middleName: middleName,
      lastName: lastName,
      rollNo: userData.rollNo,
      phoneNumber: userData.phoneNumber,
      email: userData.email,
      dateOfBirth: userData.dateOfBirth.toISOString().split("T")[0],
      gender: userData.gender,
      dateOfAdmission: userData.academics_DateofAdmission
        .toISOString()
        .split("T")[0],
      studentKTUID: userData.studentKTUID,
      staffAdvisor: adminData.name,
      quota: userData.academics_AdmissionQuota,
      admissionType: userData.academics_AdmissionType,
      admissionNumber: userData.academics_AdmissionNumber,
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
});
app.get("/ClientEditSettings", async (req, res) => {
  try {
    if (
      (await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      )) === undefined ||
      (await decryptteacherKTUID_inStudent(
        req.cookies.teacherKTUID_inStudent
      )) === undefined
    ) {
      return res.render("Client/login", {
        errorMessage: "Invalid User Session",
      });
    }

    const userData = await User.findOne({
      studentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });

    let selectedMale = "";
    let selectedFemale = "";
    let selectedOther = "";

    if (userData.gender === "Male") {
      selectedMale = "selected";
    } else if (userData.gender === "Female") {
      selectedFemale = "selected";
    } else {
      selectedOther = "selected";
    }

    let selectedSem1 = "";
    let selectedSem2 = "";
    let selectedSem3 = "";
    let selectedSem4 = "";
    let selectedSem5 = "";
    let selectedSem6 = "";
    let selectedSem7 = "";
    let selectedSem8 = "";
    let selectedSemNone = "";

    if (userData.currentSemester === 1) {
      selectedSem1 = "selected";
    } else if (userData.currentSemester === 2) {
      selectedSem2 = "selected";
    } else if (userData.currentSemester === 3) {
      selectedSem3 = "selected";
    } else if (userData.currentSemester === 4) {
      selectedSem4 = "selected";
    } else if (userData.currentSemester === 5) {
      selectedSem5 = "selected";
    } else if (userData.currentSemester === 6) {
      selectedSem6 = "selected";
    } else if (userData.currentSemester === 7) {
      selectedSem7 = "selected";
    } else if (userData.currentSemester === 8) {
      selectedSem8 = "selected";
    } else {
      selectedSemNone = "selected";
    }

    let selectedQuota1 = "";
    let selectedQuota2 = "";
    let selectedQuota3 = "";
    let selectedQuota4 = "";
    let selectedQuotaNone = "";

    if (userData.academics_AdmissionQuota === "Merit") {
      selectedQuota1 = "selected";
    } else if (userData.academics_AdmissionQuota === "Management") {
      selectedQuota2 = "selected";
    } else if (userData.academics_AdmissionQuota === "NRI") {
      selectedQuota3 = "selected";
    } else if (userData.academics_AdmissionQuota === "Other") {
      selectedQuota4 = "selected";
    } else {
      selectedQuotaNone = "selected";
    }

    let selectedAT01 = "";
    let selectedAT02 = "";
    let selectedAT03 = "";
    let selectedAT04 = "";
    let selectedAT05 = "";
    let selectedAT06 = "";
    let selectedAT07 = "";
    let selectedAT08 = "";
    let selectedAT09 = "";
    let selectedAT10 = "";
    let selectedAT11 = "";
    let selectedATNone = "";

    if (userData.academics_AdmissionType === "B.Tech FULL TIME 2015") {
      selectedAT01 = "selected";
    } else if (userData.academics_AdmissionType === "B.Tech PART TIME 2016") {
      selectedAT02 = "selected";
    } else if (userData.academics_AdmissionType === "B.Tech FULL TIME 2019") {
      selectedAT03 = "selected";
    } else if (userData.academics_AdmissionType === "B.Tech PART TIME 2020") {
      selectedAT04 = "selected";
    } else if (
      userData.academics_AdmissionType === "B.Tech Working Professional 2019"
    ) {
      selectedAT05 = "selected";
    } else if (userData.academics_AdmissionType === "M.Tech FULL TIME 2015") {
      selectedAT06 = "selected";
    } else if (userData.academics_AdmissionType === "M.Tech PART TIME 2016") {
      selectedAT07 = "selected";
    } else if (userData.academics_AdmissionType === "M.Tech FULL TIME 2022") {
      selectedAT08 = "selected";
    } else if (userData.academics_AdmissionType === "M.Tech PART TIME 2022") {
      selectedAT09 = "selected";
    } else if (
      userData.academics_AdmissionType === "M.Tech Working Professional 2023"
    ) {
      selectedAT10 = "selected";
    } else if (userData.academics_AdmissionType === "Other") {
      selectedAT11 = "selected";
    } else {
      selectedATNone = "selected";
    }

    res.render("Client/pages/settings/editSettings", {
      StudentName: userData.name.split(" ")[0],
      StudentSemester: userData.currentSemester,
      StudentBranch: await getStudentBranch(req),
      fullName: userData.name,
      rollNo: userData.rollNo,
      phoneNumber: userData.phoneNumber,
      email: userData.email,
      dateOfBirth: userData.dateOfBirth.toISOString().split("T")[0],
      gender: userData.gender,
      dateOfAdmission: userData.academics_DateofAdmission
        .toISOString()
        .split("T")[0],
      studentKTUID: userData.studentKTUID,
      teacherKTUID: userData.teacherKTUID,
      quota: userData.academics_AdmissionQuota,
      admissionType: userData.academics_AdmissionType,
      admissionNumber: userData.academics_AdmissionNumber,
      selectedMale: selectedMale,
      selectedFemale: selectedFemale,
      selectedOther: selectedOther,
      selectedSem1: selectedSem1,
      selectedSem2: selectedSem2,
      selectedSem3: selectedSem3,
      selectedSem4: selectedSem4,
      selectedSem5: selectedSem5,
      selectedSem6: selectedSem6,
      selectedSem7: selectedSem7,
      selectedSem8: selectedSem8,
      selectedSemNone: selectedSemNone,
      selectedQuota1: selectedQuota1,
      selectedQuota2: selectedQuota2,
      selectedQuota3: selectedQuota3,
      selectedQuota4: selectedQuota4,
      selectedQuotaNone: selectedQuotaNone,
      selectedAT01: selectedAT01,
      selectedAT02: selectedAT02,
      selectedAT03: selectedAT03,
      selectedAT04: selectedAT04,
      selectedAT05: selectedAT05,
      selectedAT06: selectedAT06,
      selectedAT07: selectedAT07,
      selectedAT08: selectedAT08,
      selectedAT09: selectedAT09,
      selectedAT10: selectedAT10,
      selectedAT11: selectedAT11,
      selectedATNone: selectedATNone,
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
});
app.post("/ChangeClientSettings", async (req, res) => {
  try {
    var data;

    if (req.body.PIpassword === "") {
      data = {
        name: req.body.PIfullname,
        rollNo: req.body.PIrollnumber,
        email: req.body.PIemail,
        phoneNumber: req.body.PIphonenumber,
        dateOfBirth: req.body.PIdob,
        gender: req.body.PIgender,
        academics_DateofAdmission: req.body.Aadmissiondate,
        teacherKTUID: req.body.Ateachktuid.toUpperCase(),
        studentKTUID: req.body.Astudktuid.toUpperCase(),
        academics_AdmissionQuota: req.body.Aquota,
        academics_AdmissionType: req.body.Aadmissiontype,
        academics_AdmissionNumber: req.body.Aadmissionnumber,
        currentSemester: req.body.Asemester,
      };
    } else {
      data = {
        name: req.body.PIfullname,
        password: await hashPassword(req.body.PIpassword),
        rollNo: req.body.PIrollnumber,
        email: req.body.PIemail,
        phoneNumber: req.body.PIphonenumber,
        dateOfBirth: req.body.PIdob,
        gender: req.body.PIgender,
        academics_DateofAdmission: req.body.Aadmissiondate,
        teacherKTUID: req.body.Ateachktuid.toUpperCase(),
        studentKTUID: req.body.Astudktuid.toUpperCase(),
        academics_AdmissionQuota: req.body.Aquota,
        academics_AdmissionType: req.body.Aadmissiontype,
        academics_AdmissionNumber: req.body.Aadmissionnumber,
        currentSemester: req.body.Asemester,
      };
    }

    if (
      req.body.Aquota === undefined ||
      req.body.Aadmissiontype === undefined
    ) {
      return res.send(
        "<script>alert('Failed to Update Settings. Admission Quota or Admission Type cannot be empty.'); window.location.href = '/ClientEditSettings';</script>"
      );
    }

    if (
      (await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      )) !== req.body.Astudktuid.toUpperCase()
    ) {
      const existUser = await User.find({
        studentKTUID: req.body.Astudktuid.toUpperCase(),
      });
      if (existUser.length > 0) {
        return res.send(
          "<script>alert('Failed to Update Settings. Student KTUID already exists.'); window.location.href = '/ClientEditSettings';</script>"
        );
      }
    }

    res.cookie(
      "studentKTUID_inStudent",
      await encryptstudentKTUID_inStudent(req.body.Astudktuid.toUpperCase()),
      cookieOptions
    );

    let changedAdmin = false;

    if (
      (await decryptteacherKTUID_inStudent(
        req.cookies.teacherKTUID_inStudent
      )) !== req.body.Ateachktuid.toUpperCase()
    ) {
      const existAdmin = await Admin.findOne({
        teacherKTUID: req.body.Ateachktuid.toUpperCase(),
      });
      if (existAdmin === null) {
        return res.send(
          "<script>alert('Teacher KTUID not found. Click OK to continue.'); window.location.href = '/ClientEditSettings';</script>"
        );
      }
      changedAdmin = true;
    }
    res.cookie(
      "teacherKTUID_inStudent",
      await encryptteacherKTUID_inStudent(req.body.Ateachktuid.toUpperCase()),
      cookieOptions
    );

    const certificateStudentID = await Certificate.find({
      certificateStudentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });

    let certiStatus = false;

    if (certificateStudentID.length > 0) {
      certiStatus = true;
    }

    if (changedAdmin) {
      const existAdmin = await Admin.findOne({
        teacherKTUID: req.body.Ateachktuid.toUpperCase(),
      });
      await User.updateOne(
        { studentKTUID: req.body.Astudktuid.toUpperCase() },
        { currentSemester: existAdmin.academics_Staff_Adivsor_of_Semester }
      );
    }

    if (certiStatus) {
      await Certificate.updateMany(
        {
          certificateStudentKTUID: await decryptstudentKTUID_inStudent(
            req.cookies.studentKTUID_inStudent
          ),
        },
        {
          certificateStudentKTUID: req.body.Astudktuid.toUpperCase(),
          certificateTeacherKTUID: req.body.Ateachktuid.toUpperCase(),
        }
      );
    }

    await User.updateOne(
      { studentKTUID: req.body.Astudktuid.toUpperCase() },
      data
    );

    await checkStudentTeacher(req, res);

    if (!certiStatus) {
      return res.send(
        "<script>alert('Successfully updated the profile. But no certificates found.'); window.location.href = '/ClientSettings';</script>"
      );
    } else {
      return res.send(
        "<script>alert('Successfully updated the profile.'); window.location.href = '/ClientSettings';</script>"
      );
    }
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
});
function getHrefStatus(certiStatus) {
  if (certiStatus === "Approved" || certiStatus === "Rejected") {
    return "Completed";
  } else if (certiStatus === "Pending" || certiStatus === "On-hold") {
    return "Pending";
  }
}
async function fetchCertificateInfo(studentKTUID, currentSem) {
  try {
    const certificates = await Certificate.find({
      certificateStudentKTUID: studentKTUID,
      certificateSemester: currentSem,
    }).sort({ certificateStatus: 1 });

    let SlNo = 1;
    return certificates.map((cert) => ({
      SlNo: SlNo++,
      certificateID: cert.certificateID,
      certificateName: cert.certificateName,
      certificatePoints: cert.certificateActivityPoints,
      uploadDate: cert.certificateDateOfUpload.toISOString().split("T")[0],
      certiStatus: cert.certificateStatus,
      hrefStatus: getHrefStatus(cert.certificateStatus),
    }));
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
}

app.get("/ClientAllUploads", async (req, res) => {
  try {
    if (
      (await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      )) === undefined ||
      (await decryptteacherKTUID_inStudent(
        req.cookies.teacherKTUID_inStudent
      )) === undefined
    ) {
      return res.render("Client/login", {
        errorMessage: "Invalid User Session",
      });
    }

    await checkStudentTeacher(req, res);

    const userData = await User.findOne({
      studentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });

    const semesters = [1, 2, 3, 4, 5, 6, 7, 8];
    const semData = await Promise.all(
      semesters.map(async (sem) => {
        const data = await fetchCertificateInfo(
          await decryptstudentKTUID_inStudent(
            req.cookies.studentKTUID_inStudent
          ),
          sem
        );
        return { semester: sem, data: data };
      })
    );

    res.render("Client/pages/All-uploads/all-uploads", {
      StudentName: userData.name.split(" ")[0],
      StudentSemester: userData.currentSemester,
      StudentBranch: await getStudentBranch(req),
      semData: semData,
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
});

app.get("/ClientAllUploadsMore", async (req, res) => {
  try {
    if (
      (await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      )) === undefined ||
      (await decryptteacherKTUID_inStudent(
        req.cookies.teacherKTUID_inStudent
      )) === undefined
    ) {
      return res.render("Client/login", {
        errorMessage: "Invalid User Session",
      });
    }

    await checkStudentTeacher(req, res);

    const MoreInfocertificateID = req.query.CertificateID;

    const userData = await User.findOne({
      studentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });

    const certificates = await Certificate.findOne({
      certificateID: MoreInfocertificateID,
    });

    if (!userData || !userData.studentKTUID) {
      return res.send(
        "<script>alert('Error: Student data not found.'); window.location.href = '/ClientHome';</script>"
      );
    }

    if (!certificates || !certificates.certificateID) {
      return res.send(
        "<script>alert('Error: Certificate data not found.'); window.location.href = '/ClientHome';</script>"
      );
    }

    if (userData.studentKTUID !== certificates.certificateStudentKTUID) {
      return res.send(
        "<script>alert('Error: Data mismatch found.'); window.location.href = '/ClientHome';</script>"
      );
    }

    var rejectStatus = 0;
    if (certificates.certificateRejectReason === "Not Specified") {
      rejectStatus = 1;
    }

    var deleteButton = 1;
    if (certificates.certificateStatus === "Pending") {
      deleteButton = 0;
    }

    var currentSemEditButton = 1;
    if (certificates.certificateSemester !== userData.currentSemester) {
      currentSemEditButton = 0;
    }

    res.render("Client/pages/All-uploads/more-info-all-uploads", {
      StudentName: userData.name.split(" ")[0],
      StudentSemester: userData.currentSemester,
      StudentBranch: await getStudentBranch(req),
      ID: certificates.certificateID,
      uploadSem: certificates.certificateSemester,
      name: certificates.certificateName,
      level: certificates.certificateLevel,
      category: certificates.certificateCategory,
      additionalNotes: certificates.certificateAdditionalNotes,
      path: certificates.certificateUploadPath,
      activityPoints: certificates.certificateActivityPoints,
      uploadDate: certificates.certificateDateOfUpload
        .toISOString()
        .split("T")[0],
      rejectStatus: rejectStatus,
      rejectReason: certificates.certificateRejectReason,
      deleteButton: deleteButton,
      status: certificates.certificateStatus,
      currentSemEditButton: currentSemEditButton,
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
});

app.get("/ClientUploadCertificate", async (req, res) => {
  try {
    if (
      (await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      )) === undefined ||
      (await decryptteacherKTUID_inStudent(
        req.cookies.teacherKTUID_inStudent
      )) === undefined
    ) {
      return res.render("Client/login", {
        errorMessage: "Invalid User Session",
      });
    }

    await checkStudentTeacher(req, res);

    const userData = await User.findOne({
      studentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });
    res.status(201).render("Client/pages/upload-certificate", {
      StudentName: userData.name.split(" ")[0],
      StudentSemester: userData.currentSemester,
      StudentBranch: await getStudentBranch(req),
    });
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
});

async function generateCertificateID(userData, branch) {
  try {
    const staticPart = "CER";
    const currentYear = new Date().getFullYear().toString().slice(-2);

    const lastThreeDigits = userData.studentKTUID.slice(-3);

    const randomFourDigits = Math.floor(1000 + Math.random() * 9000).toString();

    const certificateID = `${staticPart}${currentYear}${lastThreeDigits}${branch}${randomFourDigits}`;

    const existingCertificate = await Certificate.findOne({
      certificateID: certificateID,
    });

    if (existingCertificate) {
      return await generateCertificateID(userData, branch);
    }

    return certificateID;
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
}

function calculateCertificateActivityPoints(level, category) {
  if (category === "N C C" || category === "N S S") {
    return 60;
  } else if (category === "Sports / Games - Participation") {
    if (level === "Level I - College Events") {
      return 8;
    } else if (level === "Level II - Zonal Events") {
      return 15;
    } else if (level === "Level III - State/ University Events") {
      return 25;
    } else if (level === "Level IV - National Events") {
      return 40;
    } else if (level === "Level V - International Events") {
      return 60;
    }
  } else if (category === "Sports / Games - First Prize") {
    if (level === "Level I - College Events") {
      return 8 + 10;
    } else if (level === "Level II - Zonal Events") {
      return 15 + 10;
    } else if (level === "Level III - State/ University Events") {
      return 25 + 10;
    } else if (level === "Level IV - National Events") {
      return 40 + 20;
    } else if (level === "Level V - International Events") {
      return 60 + 20;
    }
  } else if (category === "Sports / Games - Second Prize") {
    if (level === "Level I - College Events") {
      return 8 + 8;
    } else if (level === "Level II - Zonal Events") {
      return 15 + 8;
    } else if (level === "Level III - State/ University Events") {
      return 25 + 8;
    } else if (level === "Level IV - National Events") {
      return 40 + 16;
    } else if (level === "Level V - International Events") {
      return 60 + 16;
    }
  } else if (category === "Sports / Games - Third Prize") {
    if (level === "Level I - College Events") {
      return 8 + 5;
    } else if (level === "Level II - Zonal Events") {
      return 15 + 5;
    } else if (level === "Level III - State/ University Events") {
      return 25 + 5;
    } else if (level === "Level IV - National Events") {
      return 40 + 12;
    } else if (level === "Level V - International Events") {
      return 60 + 12;
    }
  } else if (
    category === "Music / Performing arts / Literary arts - Participation"
  ) {
    if (level === "Level I - College Events") {
      return 8;
    } else if (level === "Level II - Zonal Events") {
      return 12;
    } else if (level === "Level III - State/ University Events") {
      return 20;
    } else if (level === "Level IV - National Events") {
      return 40;
    } else if (level === "Level V - International Events") {
      return 60;
    }
  } else if (
    category === "Music / Performing arts / Literary arts - First Prize"
  ) {
    if (level === "Level I - College Events") {
      return 8 + 10;
    } else if (level === "Level II - Zonal Events") {
      return 12 + 10;
    } else if (level === "Level III - State/ University Events") {
      return 20 + 10;
    } else if (level === "Level IV - National Events") {
      return 40 + 20;
    } else if (level === "Level V - International Events") {
      return 60 + 20;
    }
  } else if (
    category === "Music / Performing arts / Literary arts - Second Prize"
  ) {
    if (level === "Level I - College Events") {
      return 8 + 8;
    } else if (level === "Level II - Zonal Events") {
      return 12 + 8;
    } else if (level === "Level III - State/ University Events") {
      return 20 + 8;
    } else if (level === "Level IV - National Events") {
      return 40 + 16;
    } else if (level === "Level V - International Events") {
      return 60 + 16;
    }
  } else if (
    category === "Music / Performing arts / Literary arts - Third Prize"
  ) {
    if (level === "Level I - College Events") {
      return 8 + 5;
    } else if (level === "Level II - Zonal Events") {
      return 12 + 5;
    } else if (level === "Level III - State/ University Events") {
      return 20 + 5;
    } else if (level === "Level IV - National Events") {
      return 40 + 12;
    } else if (level === "Level V - International Events") {
      return 60 + 12;
    }
  } else if (category === "Tech Fest, Tech Quiz") {
    if (level === "Level I - College Events") {
      return 10;
    } else if (level === "Level II - Zonal Events") {
      return 20;
    } else if (level === "Level III - State/ University Events") {
      return 30;
    } else if (level === "Level IV - National Events") {
      return 40;
    } else if (level === "Level V - International Events") {
      return 50;
    }
  } else if (category === "MOOC with final assessment certificate") {
    return 50;
  } else if (
    category ===
    "Competitions conducted by Professional Societies - (IEEE, IET, ASME, SAE, NASA etc.)"
  ) {
    if (level === "Level I - College Events") {
      return 10;
    } else if (level === "Level II - Zonal Events") {
      return 15;
    } else if (level === "Level III - State/ University Events") {
      return 20;
    } else if (level === "Level IV - National Events") {
      return 30;
    } else if (level === "Level V - International Events") {
      return 40;
    }
  } else if (
    category ===
    "Attending Full time Conference/ Seminars / Exhibitions/ Workshop/ STTP conducted at IITs /NITs"
  ) {
    return 20;
  } else if (category === "Paper presentation/ publication at IITs /NITs") {
    return 30 + 10;
  } else if (category === "Poster Presentation at IITs /NITs") {
    return 20 + 10;
  } else if (
    category === "Industrial Training/ Internship (atleast for 5 full days)"
  ) {
    return 20;
  } else if (category === "Industrial/ Exhibition visits") {
    return 5;
  } else if (
    category === "Foreign Language Skill (TOEFL/ IELTS/ BEC exams etc.)"
  ) {
    return 50;
  } else if (category === "Start-up Company Registered legally") {
    return 60;
  } else if (category === "Patent-Filed") {
    return 30;
  } else if (category === "Patent - Published") {
    return 35;
  } else if (category === "Patent- Approved") {
    return 50;
  } else if (category === "Patent- Licensed") {
    return 80;
  } else if (category === "Prototype developed and tested") {
    return 60;
  } else if (category === "Awards for Products developed") {
    return 60;
  } else if (
    category ===
    "Innovative technologies developed and used by industries/users"
  ) {
    return 60;
  } else if (
    category === "Got venture capital funding for innovative ideas/products."
  ) {
    return 80;
  } else if (
    category ===
    "Startup Employment (Offering jobs to two persons not less than Rs. 15000/- per month)"
  ) {
    return 80;
  } else if (category === "Societal innovations") {
    return 50;
  } else if (
    category ===
      "Student Professional Societies (IEEE, IET, ASME, SAE, NASA etc.)" ||
    category ===
      "College Association Chapters (Mechanical, Civil, Electrical etc.)" ||
    category === "Festival & Technical Events (College approved)" ||
    category === "Hobby Clubs"
  ) {
    if (level === "Core coordinator") {
      return 15;
    } else if (level === "Sub coordinator") {
      return 10;
    } else if (level === "Volunteer") {
      return 5;
    }
  } else if (category === "Elected student representatives") {
    if (level === "Core coordinator") {
      return 30;
    } else if (level === "Sub coordinator") {
      return 25;
    } else if (level === "Volunteer") {
      return 15;
    }
  }

  return undefined;
}

function getSpecificCategoryCheck(newAP, max) {
  if (newAP <= max) {
    return false;
  } else {
    return true;
  }
}

async function checkFileUploadPossible(
  category,
  level,
  calculatedActivityPoints,
  studentKTUID,
  currentSem
) {
  try {
    var existingPointsForCertificates = 0;

    if (
      category === "N C C" ||
      category === "N S S" ||
      category === "Sports / Games - Participation" ||
      category === "Sports / Games - First Prize" ||
      category === "Sports / Games - Second Prize" ||
      category === "Sports / Games - Third Prize" ||
      category === "Music / Performing arts / Literary arts - Participation" ||
      category === "Music / Performing arts / Literary arts - First Prize" ||
      category === "Music / Performing arts / Literary arts - Second Prize" ||
      category === "Music / Performing arts / Literary arts - Third Prize"
    ) {
      if (
        currentSem === 1 ||
        currentSem === 3 ||
        currentSem === 5 ||
        currentSem === 7
      ) {
        const certificatesA = await Certificate.find({
          certificateStudentKTUID: studentKTUID,
          certificateCategory: category,
          certificateStatus: { $ne: "Rejected" },
          certificateLevel: level,
          certificateSemester: currentSem,
        });
        const certificatesB = await Certificate.find({
          certificateStudentKTUID: studentKTUID,
          certificateCategory: category,
          certificateStatus: { $ne: "Rejected" },
          certificateLevel: level,
          certificateSemester: currentSem + 1,
        });
        if (certificatesA.length > 0) {
          for (let i = 0; i < certificatesA.length; i++) {
            existingPointsForCertificates +=
              certificatesA[i].certificateActivityPoints;
          }
        }
        if (certificatesB.length > 0) {
          for (let i = 0; i < certificatesB.length; i++) {
            existingPointsForCertificates +=
              certificatesB[i].certificateActivityPoints;
          }
        }
      } else if (
        currentSem === 2 ||
        currentSem === 4 ||
        currentSem === 6 ||
        currentSem === 8
      ) {
        const certificatesA = await Certificate.find({
          certificateStudentKTUID: studentKTUID,
          certificateCategory: category,
          certificateStatus: { $ne: "Rejected" },
          certificateLevel: level,
          certificateSemester: currentSem,
        });
        const certificatesB = await Certificate.find({
          certificateStudentKTUID: studentKTUID,
          certificateCategory: category,
          certificateStatus: { $ne: "Rejected" },
          certificateLevel: level,
          certificateSemester: currentSem - 1,
        });
        if (certificatesA.length > 0) {
          for (let i = 0; i < certificatesA.length; i++) {
            existingPointsForCertificates +=
              certificatesA[i].certificateActivityPoints;
          }
        }
        if (certificatesB.length > 0) {
          for (let i = 0; i < certificatesB.length; i++) {
            existingPointsForCertificates +=
              certificatesB[i].certificateActivityPoints;
          }
        }
      }
    }

    const newActivityPoint =
      existingPointsForCertificates + calculatedActivityPoints;

    if (category === "N C C" || category === "N S S") {
      return getSpecificCategoryCheck(newActivityPoint, 80);
    } else if (category === "Sports / Games - Participation") {
      if (level === "Level I - College Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level II - Zonal Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level III - State/ University Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level IV - National Events") {
        getSpecificCategoryCheck(newActivityPoint, 80);
      } else if (level === "Level V - International Events") {
        return getSpecificCategoryCheck(newActivityPoint, 80);
      }
    } else if (category === "Sports / Games - First Prize") {
      if (level === "Level I - College Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level II - Zonal Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level III - State/ University Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level IV - National Events") {
        return getSpecificCategoryCheck(newActivityPoint, 80);
      } else if (level === "Level V - International Events") {
        return getSpecificCategoryCheck(newActivityPoint, 80);
      }
    } else if (category === "Sports / Games - Second Prize") {
      if (level === "Level I - College Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level II - Zonal Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level III - State/ University Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level IV - National Events") {
        return getSpecificCategoryCheck(newActivityPoint, 80);
      } else if (level === "Level V - International Events") {
        return getSpecificCategoryCheck(newActivityPoint, 80);
      }
    } else if (category === "Sports / Games - Third Prize") {
      if (level === "Level I - College Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level II - Zonal Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level III - State/ University Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level IV - National Events") {
        return getSpecificCategoryCheck(newActivityPoint, 80);
      } else if (level === "Level V - International Events") {
        return getSpecificCategoryCheck(newActivityPoint, 80);
      }
    } else if (
      category === "Music / Performing arts / Literary arts - Participation"
    ) {
      return getSpecificCategoryCheck(newActivityPoint, 60);
    } else if (
      category === "Music / Performing arts / Literary arts - First Prize"
    ) {
      if (level === "Level I - College Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level II - Zonal Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level III - State/ University Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level IV - National Events") {
        return getSpecificCategoryCheck(newActivityPoint, 80);
      } else if (level === "Level V - International Events") {
        return getSpecificCategoryCheck(newActivityPoint, 80);
      }
    } else if (
      category === "Music / Performing arts / Literary arts - Second Prize"
    ) {
      if (level === "Level I - College Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level II - Zonal Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level III - State/ University Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level IV - National Events") {
        return getSpecificCategoryCheck(newActivityPoint, 80);
      } else if (level === "Level V - International Events") {
        return getSpecificCategoryCheck(newActivityPoint, 80);
      }
    } else if (
      category === "Music / Performing arts / Literary arts - Third Prize"
    ) {
      if (level === "Level I - College Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level II - Zonal Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level III - State/ University Events") {
        return getSpecificCategoryCheck(newActivityPoint, 60);
      } else if (level === "Level IV - National Events") {
        return getSpecificCategoryCheck(newActivityPoint, 80);
      } else if (level === "Level V - International Events") {
        return getSpecificCategoryCheck(newActivityPoint, 80);
      }
    } else if (category === "Tech Fest, Tech Quiz") {
      return getSpecificCategoryCheck(newActivityPoint, 50);
    } else if (category === "MOOC with final assessment certificate") {
      return getSpecificCategoryCheck(newActivityPoint, 50);
    } else if (
      category ===
      "Competitions conducted by Professional Societies - (IEEE, IET, ASME, SAE, NASA etc.)"
    ) {
      return getSpecificCategoryCheck(newActivityPoint, 40);
    } else if (
      category ===
      "Attending Full time Conference/ Seminars / Exhibitions/ Workshop/ STTP conducted at IITs /NITs"
    ) {
      return getSpecificCategoryCheck(newActivityPoint, 40);
    } else if (category === "Paper presentation/ publication at IITs /NITs") {
      return getSpecificCategoryCheck(newActivityPoint, 40);
    } else if (category === "Poster Presentation at IITs /NITs") {
      return getSpecificCategoryCheck(newActivityPoint, 30);
    } else if (
      category === "Industrial Training/ Internship (atleast for 5 full days)"
    ) {
      return getSpecificCategoryCheck(newActivityPoint, 20);
    } else if (category === "Industrial/ Exhibition visits") {
      return getSpecificCategoryCheck(newActivityPoint, 10);
    } else if (
      category === "Foreign Language Skill (TOEFL/ IELTS/ BEC exams etc.)"
    ) {
      return getSpecificCategoryCheck(newActivityPoint, 50);
    } else if (category === "Start-up Company Registered legally") {
      return getSpecificCategoryCheck(newActivityPoint, 60);
    } else if (category === "Patent-Filed") {
      return getSpecificCategoryCheck(newActivityPoint, 60);
    } else if (category === "Patent - Published") {
      return getSpecificCategoryCheck(newActivityPoint, 60);
    } else if (category === "Patent- Approved") {
      return getSpecificCategoryCheck(newActivityPoint, 60);
    } else if (category === "Patent- Licensed") {
      return getSpecificCategoryCheck(newActivityPoint, 80);
    } else if (category === "Prototype developed and tested") {
      return getSpecificCategoryCheck(newActivityPoint, 60);
    } else if (category === "Awards for Products developed") {
      return getSpecificCategoryCheck(newActivityPoint, 60);
    } else if (
      category ===
      "Innovative technologies developed and used by industries/users"
    ) {
      return getSpecificCategoryCheck(newActivityPoint, 60);
    } else if (
      category === "Got venture capital funding for innovative ideas/products."
    ) {
      return getSpecificCategoryCheck(newActivityPoint, 80);
    } else if (
      category ===
      "Startup Employment (Offering jobs to two persons not less than Rs. 15000/- per month)"
    ) {
      return getSpecificCategoryCheck(newActivityPoint, 80);
    } else if (category === "Societal innovations") {
      return getSpecificCategoryCheck(newActivityPoint, 50);
    } else if (
      category ===
        "Student Professional Societies (IEEE, IET, ASME, SAE, NASA etc.)" ||
      category ===
        "College Association Chapters (Mechanical, Civil, Electrical etc.)" ||
      category === "Festival & Technical Events (College approved)" ||
      category === "Hobby Clubs"
    ) {
      return getSpecificCategoryCheck(newActivityPoint, 40);
    } else if (category === "Elected student representatives") {
      return getSpecificCategoryCheck(newActivityPoint, 40);
    }
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
}

app.post("/ClientUploadCertificatePost", async (req, res) => {
  try {
    if (
      (await getClientCertificateActivityPoints(req)) === 200 ||
      (await getClientCertificateActivityPoints(req)) > 200
    ) {
      return res.send(
        "<script>alert('Not uploaded. You already crossed 200 activity points.'); window.location.href = '/ClientHome';</script>"
      );
    }
    const userData = await User.findOne({
      studentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });

    const adminData = await Admin.findOne({
      teacherKTUID: await decryptteacherKTUID_inStudent(
        req.cookies.teacherKTUID_inStudent
      ),
    });

    var additionalNotes;

    if (req.body.certiAdditionalNotes) {
      additionalNotes = req.body.certiAdditionalNotes;
    } else {
      additionalNotes = "No additional notes";
    }

    const data = {
      certificateID: await generateCertificateID(
        userData,
        adminData.academics_Staff_Adivsor_of_Branch
      ),
      certificateStudentName: userData.name,
      certificateStudentKTUID: userData.studentKTUID,
      certificateTeacherKTUID: userData.teacherKTUID,
      certificateName: req.body.certiName,
      certificateLevel: req.body.certiLevel,
      certificateCategory: req.body.certiCategory,
      certificateAdditionalNotes: additionalNotes,
      certificateUploadPath: uploadedFilePath,
      certificateActivityPoints: calculateCertificateActivityPoints(
        req.body.certiLevel,
        req.body.certiCategory
      ),
      certificateDateOfUpload: new Date(),
      certificateSemester: userData.currentSemester,
    };

    const possibleUploadSpecificCertificate = await checkFileUploadPossible(
      req.body.certiCategory,
      req.body.certiLevel,
      calculateCertificateActivityPoints(
        req.body.certiLevel,
        req.body.certiCategory
      ),
      userData.studentKTUID,
      userData.currentSemester
    );

    if (possibleUploadSpecificCertificate) {
      return res.send(
        "<script>alert('You reached the maximum limit to upload this certificate. Delete any certificates that matches this Category and Level.'); window.location.href = '/ClientUploadCertificate';</script>"
      );
    }

    if (userData.statusForCurrentSem === "Not Uploaded") {
      await User.updateOne(
        {
          studentKTUID: await decryptstudentKTUID_inStudent(
            req.cookies.studentKTUID_inStudent
          ),
        },
        { statusForCurrentSem: "Uploaded" }
      );
    }

    await Certificate.insertMany([data]);

    res.redirect("/ClientSubmitted");

    uploadedFilePath = undefined;
  } catch (error) {
    return res.send(
      "<script>alert('Error inserting data. Ensure certificate is uploaded before submission.'); window.location.href = '/ClientUploadCertificate';</script>"
    );
  }
});

app.post("/ClientDeteleProfile", async (req, res) => {
  try {
    await User.deleteOne({
      studentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });
    await Certificate.deleteMany({
      certificateStudentKTUID: await decryptstudentKTUID_inStudent(
        req.cookies.studentKTUID_inStudent
      ),
    });

    await Cookie.deleteOne({ sessionID: req.cookies.teacherKTUID_inStudent });
    await Cookie.deleteOne({ sessionID: req.cookies.studentKTUID_inStudent });

    res.cookie("teacherKTUID_inStudent", undefined, { maxAge: 0 });
    res.cookie("studentKTUID_inStudent", undefined, { maxAge: 0 });

    return res.send(
      "<script>alert('Successfully deleted your Profile.'); window.location.href = '/loginStudent';</script>"
    );
  } catch (error) {
    res.status(500).render("error/500", {
      status: 1,
      teachersessionID: req.cookies.teacherKTUID_inStudent,
      studentsessionID: req.cookies.studentKTUID_inStudent,
      error: error,
    });
  }
});

app.use((req, res, next) => {
  res.status(400).render("error/400");
});

app.use((req, res, next) => {
  res.status(401).render("error/401");
});

app.use((req, res, next) => {
  res.status(403).render("error/403");
});

app.use((req, res, next) => {
  res.status(404).render("error/404");
});

app.use((req, res, next) => {
  res.status(405).render("error/405");
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render("error/500");
});

app.use((req, res, next) => {
  res.status(502).render("error/502");
});

app.use((req, res, next) => {
  res.status(503).render("error/503");
});

app.use((req, res, next) => {
  res.status(504).render("error/504");
});

app.listen(port, () => {
  console.log("Port connected");
});
