export type FileRef = { name: string; data: string; size: number };

export type AccountStatus = "Active" | "Inactive" | "Suspended";

export type User = {
  id: string;
  role: "admin" | "student";
  name: string;
  email: string;
  username: string;
  password: string;
  mustChangePassword: boolean;
  studentId: string;
};

export type Student = {
  id: string;
  code: string;
  firstName: string;
  lastName: string;
  photo: string;
  dob: string;
  gender: string;
  mobile: string;
  whatsapp: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  qualification: string;
  college: string;
  admissionDate: string;
  accountStatus: AccountStatus;
};

export type CourseLevel = { id: string; name: string; duration: string; fee: number };

export type Course = {
  id: string;
  code: string;
  name: string;
  category: string;
  thumbnail: string;
  description: string;
  duration: string;
  fee: number;
  syllabus: string;
  objectives: string;
  status: "Active" | "Inactive";
  levels: CourseLevel[];
};

export type Batch = {
  id: string;
  code: string;
  name: string;
  courseId: string;
  levelId: string;
  trainerId: string;
  startDate: string;
  endDate: string;
  classTime: string;
  classDays: string;
  maxStudents: number;
  status: "Upcoming" | "Active" | "Completed" | "Cancelled";
};

export type Trainer = {
  id: string;
  code: string;
  name: string;
  email: string;
  mobile: string;
  qualification: string;
  specialization: string;
  experience: number;
  photo: string;
  availability: string;
  status: "Active" | "Inactive";
};

export type Employee = {
  id: string;
  code: string;
  name: string;
  photo: string;
  department: string;
  designation: string;
  email: string;
  mobile: string;
  joiningDate: string;
  salary: number;
  status: "Active" | "On Leave" | "Resigned";
};

export type EnrollmentStatus = "Pending" | "Active" | "Completed" | "Cancelled" | "Suspended";

export type Enrollment = {
  id: string;
  studentId: string;
  courseId: string;
  levelId: string;
  batchId: string;
  admissionDate: string;
  startDate: string;
  endDate: string;
  totalFee: number;
  discount: number;
  paymentPlan: string;
  status: EnrollmentStatus;
  history: { at: string; note: string }[];
};

export type Payment = {
  id: string;
  enrollmentId: string;
  receiptNo: string;
  amount: number;
  date: string;
  mode: string;
  reference: string;
  remarks: string;
  createdAt: string;
  edits: { at: string; note: string }[];
};

export type Material = {
  id: string;
  title: string;
  courseId: string;
  levelId: string;
  batchId: string;
  subject: string;
  module: string;
  description: string;
  type: string;
  file: FileRef | null;
  link: string;
  visibility: "Course" | "Batch" | "Draft";
  publishDate: string;
};

export type Assignment = {
  id: string;
  code: string;
  title: string;
  courseId: string;
  batchId: string;
  subject: string;
  description: string;
  instructions: string;
  attachment: FileRef | null;
  assignedDate: string;
  dueDate: string;
  maxMarks: number;
  submissionType: string;
  status: "Draft" | "Published" | "Closed";
};

export type Submission = {
  id: string;
  assignmentId: string;
  studentId: string;
  answerText: string;
  files: FileRef[];
  submittedAt: string;
  status: "Submitted" | "Evaluated" | "Resubmission Required";
  marks: number | null;
  feedback: string;
  reviewedAt: string;
};

export type QuestionType = "mcq" | "tf" | "multi" | "short";

export type Question = {
  id: string;
  text: string;
  type: QuestionType;
  options: string[];
  correct: number[];
  marks: number;
  explanation: string;
};

export type Assessment = {
  id: string;
  kind: "mock" | "final";
  title: string;
  courseId: string;
  levelId: string;
  batchId: string;
  subject: string;
  description: string;
  format: string;
  duration: number;
  passingMarks: number;
  startAt: string;
  endAt: string;
  maxAttempts: number;
  randomize: boolean;
  negativeMarks: number;
  immediateResults: boolean;
  resultsPublished: boolean;
  publishedAt: string;
  status: "Draft" | "Published" | "Closed";
  questions: Question[];
};

export type Answer = number[] | string;

export type Attempt = {
  id: string;
  assessmentId: string;
  studentId: string;
  attemptNo: number;
  startedAt: string;
  submittedAt: string;
  order: string[];
  responses: Record<string, Answer>;
  review: string[];
  manualMarks: Record<string, number>;
  score: number;
  status: "In Progress" | "Submitted" | "Evaluated";
};

export type AttendanceStatus = "Present" | "Absent" | "Late";

export type AttendanceSession = {
  id: string;
  batchId: string;
  date: string;
  topic: string;
  records: Record<string, { status: AttendanceStatus; remarks: string }>;
};

export type Announcement = {
  id: string;
  title: string;
  description: string;
  target: "All" | "Course" | "Batch" | "Student";
  courseId: string;
  batchId: string;
  studentId: string;
  attachment: FileRef | null;
  publishDate: string;
  expiryDate: string;
  status: "Draft" | "Published";
  readBy: string[];
};

export type AuditEntry = { id: string; at: string; actor: string; action: string; detail: string };

export type Settings = {
  orgName: string;
  tagline: string;
  phone: string;
  phone2: string;
  email: string;
  address: string;
  receiptPrefix: string;
  studentPrefix: string;
  paymentModes: string[];
  categories: string[];
  notifyNewAssignment: boolean;
  notifyResults: boolean;
};

export type DB = {
  version: number;
  settings: Settings;
  users: User[];
  students: Student[];
  courses: Course[];
  batches: Batch[];
  trainers: Trainer[];
  employees: Employee[];
  enrollments: Enrollment[];
  payments: Payment[];
  materials: Material[];
  assignments: Assignment[];
  submissions: Submission[];
  assessments: Assessment[];
  attempts: Attempt[];
  attendance: AttendanceSession[];
  announcements: Announcement[];
  audit: AuditEntry[];
};
