// Assignment 1: MongoDB Basics & Data Preparation
// Domain: College Library Management System
// Dataset: synthetic, deterministic, generated for academic demonstration only.
// Run with: mongosh "mongodb://localhost:27017" --file assignment1_library_mongodb.js

const dbx = db.getSiblingDB("CollegeLibrary");
dbx.dropDatabase();

print("\n=== 1. GENERATE SYNTHETIC RAW DATA ===");

// 20 base students. One additional duplicate record is added deliberately.
const studentsRaw = [];
const departments = ["Mechanical", "Computer Science", "Electrical", "Civil", "Electronics"];
const firstNames = ["Aarav","Diya","Kabir","Ananya","Ishaan","Meera","Rohan","Sara","Arjun","Ira",
                    "Vihaan","Aditi","Reyansh","Myra","Aditya","Kiara","Dev","Tara","Nikhil","Sana"];
const lastNames = ["Sharma","Verma","Gupta","Singh","Mehta","Rao","Kapoor","Das","Malhotra","Jain"];
for (let i = 1; i <= 20; i++) {
  studentsRaw.push({
    student_id: "S" + String(100 + i),
    name: firstNames[i-1] + " " + lastNames[(i-1) % lastNames.length],
    department: departments[(i-1) % departments.length],
    year: ((i-1) % 4) + 1,
    email: "student" + i + "@example.edu"
  });
}
// Controlled quality issue 1: duplicate business key.
studentsRaw.push({...studentsRaw[0], name: "Duplicate Student Record"});
// Controlled quality issue 2: invalid academic year.
studentsRaw.find(s => s.student_id === "S105").year = 7;

const booksRaw = [];
const titles = [
  "Database Systems","Engineering Mathematics","Thermodynamics","Operating Systems",
  "Fluid Mechanics","Machine Design","Computer Networks","Heat Transfer","Data Structures",
  "Manufacturing Technology","Algorithms","Strength of Materials","Signals and Systems",
  "Artificial Intelligence","Theory of Machines","Discrete Mathematics","Control Systems",
  "Software Engineering","Refrigeration and Air Conditioning","Numerical Methods",
  "Digital Logic","Engineering Mechanics","Compiler Design","Materials Science Basics",
  "Probability and Statistics","Robotics Fundamentals","Cloud Computing","Mechanics of Solids",
  "Computer Architecture","Introduction to Python"
];
const authors = ["A. Author","B. Writer","C. Scholar","D. Researcher","E. Professor"];
const categories = ["Computer Science","Mathematics","Mechanical","Electrical","General Engineering"];
for (let i = 1; i <= 30; i++) {
  booksRaw.push({
    book_id: "B" + String(200 + i),
    title: titles[i-1],
    author: authors[(i-1) % authors.length],
    category: categories[(i-1) % categories.length],
    available_copies: (i % 7) + 1
  });
}
// Controlled quality issue 3: duplicate business key.
booksRaw.push({...booksRaw[0], title: "Duplicate Book Record"});
// Controlled quality issue 4: negative quantity.
booksRaw.find(b => b.book_id === "B205").available_copies = -2;

const borrowingsRaw = [];
const statuses = ["Borrowed","Returned"];
for (let i = 1; i <= 40; i++) {
  const studentNo = ((i - 1) % 20) + 1;
  const bookNo = ((i * 7 - 1) % 30) + 1;
  const day = ((i - 1) % 25) + 1;
  borrowingsRaw.push({
    borrowing_id: "BR" + String(300 + i),
    student_id: "S" + String(100 + studentNo),
    book_id: "B" + String(200 + bookNo),
    borrow_date: new Date(Date.UTC(2026, 9, day)),
    due_date: new Date(Date.UTC(2026, 10, day)),
    status: statuses[i % 2]
  });
}
// Controlled quality issues 5 and 6: orphan references.
borrowingsRaw.push({
  borrowing_id: "BR999", student_id: "S999", book_id: "B201",
  borrow_date: new Date("2026-11-10T00:00:00Z"),
  due_date: new Date("2026-11-24T00:00:00Z"), status: "Borrowed"
});
borrowingsRaw.push({
  borrowing_id: "BR998", student_id: "S101", book_id: "B999",
  borrow_date: new Date("2026-11-11T00:00:00Z"),
  due_date: new Date("2026-11-25T00:00:00Z"), status: "Borrowed"
});

dbx.Students_Raw.insertMany(studentsRaw);
dbx.Books_Raw.insertMany(booksRaw);
dbx.Borrowings_Raw.insertMany(borrowingsRaw);

print("Raw counts | Students: " + dbx.Students_Raw.countDocuments()
  + " | Books: " + dbx.Books_Raw.countDocuments()
  + " | Borrowings: " + dbx.Borrowings_Raw.countDocuments());

// 2. CLEAN STUDENTS: deduplicate by student_id; correct invalid year to a documented
// placeholder value of 2 only for this synthetic example. In a real project, verify
// against the source before correction.
const studentMap = new Map();
studentsRaw.forEach(s => {
  if (!studentMap.has(s.student_id)) {
    const clean = {...s};
    if (![1,2,3,4].includes(clean.year)) clean.year = 2;
    studentMap.set(clean.student_id, clean);
  }
});
const studentsClean = Array.from(studentMap.values());
dbx.Students.insertMany(studentsClean);

// 3. CLEAN BOOKS: deduplicate by book_id; set negative inventory to zero.
// Zero means no copies currently available.
const bookMap = new Map();
booksRaw.forEach(b => {
  if (!bookMap.has(b.book_id)) {
    const clean = {...b};
    if (clean.available_copies < 0) clean.available_copies = 0;
    bookMap.set(clean.book_id, clean);
  }
});
const booksClean = Array.from(bookMap.values());
dbx.Books.insertMany(booksClean);

// 4. CLEAN BORROWINGS: retain only rows with valid student and book business keys;
// store references as MongoDB ObjectIds in the final collection.
const studentByKey = new Map(dbx.Students.find().toArray().map(s => [s.student_id, s._id]));
const bookByKey = new Map(dbx.Books.find().toArray().map(b => [b.book_id, b._id]));
const borrowingsClean = [];
borrowingsRaw.forEach(r => {
  if (studentByKey.has(r.student_id) && bookByKey.has(r.book_id)) {
    borrowingsClean.push({
      borrowing_id: r.borrowing_id,
      student_id: studentByKey.get(r.student_id),
      book_id: bookByKey.get(r.book_id),
      borrow_date: r.borrow_date,
      due_date: r.due_date,
      status: r.status
    });
  }
});
dbx.Borrowings.insertMany(borrowingsClean);

// 5. Add uniqueness constraints to final collections.
dbx.Students.createIndex({student_id: 1}, {unique: true});
dbx.Books.createIndex({book_id: 1}, {unique: true});
dbx.Borrowings.createIndex({borrowing_id: 1}, {unique: true});

print("\n=== 2. CLEANED DATA COUNTS ===");
printjson({
  students: dbx.Students.countDocuments(),
  books: dbx.Books.countDocuments(),
  borrowings: dbx.Borrowings.countDocuments()
});

print("\n=== 3. DATA QUALITY CHECKS (EXPECTED EMPTY ARRAYS) ===");
print("Duplicate student IDs:");
printjson(dbx.Students.aggregate([
  {$group: {_id: "$student_id", n: {$sum: 1}}},
  {$match: {n: {$gt: 1}}}
]).toArray());

print("Invalid student years:");
printjson(dbx.Students.find({year: {$nin: [1,2,3,4]}}).toArray());

print("Negative book copies:");
printjson(dbx.Books.find({available_copies: {$lt: 0}}).toArray());

print("Invalid borrowing statuses:");
printjson(dbx.Borrowings.find({status: {$nin: ["Borrowed","Returned"]}}).toArray());

print("Broken student references:");
printjson(dbx.Borrowings.aggregate([
  {$lookup: {from: "Students", localField: "student_id", foreignField: "_id", as: "student"}},
  {$match: {student: {$size: 0}}}
]).toArray());

print("Broken book references:");
printjson(dbx.Borrowings.aggregate([
  {$lookup: {from: "Books", localField: "book_id", foreignField: "_id", as: "book"}},
  {$match: {book: {$size: 0}}}
]).toArray());

print("\n=== 4. REQUIRED MONGODB QUERY DEMONSTRATIONS ===");

// Filter
print("\nMechanical students:");
printjson(dbx.Students.find({department: "Mechanical"}).toArray());

// Projection
print("\nStudent names and departments only:");
printjson(dbx.Students.find({}, {name: 1, department: 1, _id: 0}).toArray());

// Sorting
print("\nBooks sorted by title:");
printjson(dbx.Books.find({}, {book_id: 1, title: 1, _id: 0}).sort({title: 1}).toArray());

// Count
print("\nNumber of students:");
print(dbx.Students.countDocuments());

// Relationship-aware query using $lookup
print("\nBorrowing report (student + book):");
printjson(dbx.Borrowings.aggregate([
  {$lookup: {from: "Students", localField: "student_id", foreignField: "_id", as: "student"}},
  {$lookup: {from: "Books", localField: "book_id", foreignField: "_id", as: "book"}},
  {$project: {
    _id: 0,
    borrowing_id: 1,
    student_name: {$arrayElemAt: ["$student.name", 0]},
    book_title: {$arrayElemAt: ["$book.title", 0]},
    borrow_date: 1,
    due_date: 1,
    status: 1
  }},
  {$sort: {borrowing_id: 1}}
]).toArray());

// Optional analytical query: count active loans by status.
print("\nBorrowing counts by status:");
printjson(dbx.Borrowings.aggregate([
  {$group: {_id: "$status", total: {$sum: 1}}},
  {$sort: {_id: 1}}
]).toArray());

print("\n=== END. Database: CollegeLibrary ===");
