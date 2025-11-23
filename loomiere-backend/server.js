// server.js
const express = require("express");
const multer = require("multer");
const cors = require("cors");
const connection = require("./db"); // your MySQL connection
const fs = require("fs");
const uploadFolder = "uploads/";

if (!fs.existsSync(uploadFolder)) {
  fs.mkdirSync(uploadFolder);
}


const app = express();

// -------------------- Middleware --------------------
app.use(cors());
app.use(express.json()); // parse JSON requests
app.use(express.urlencoded({ extended: true })); // parse form submissions
app.use("/uploads", express.static("uploads"));

// -------------------- Multer Storage --------------------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname)
});
const upload = multer({ storage });

// -------------------- Profiles --------------------

// Get profile (first user or by id query param)
app.get("/api/profile", (req, res) => {
  const userId = req.query.id || 1;
  console.log("GET profile id =>", req.query.id);

  connection.query("SELECT * FROM profiles WHERE id = ?", [userId], (err, results) => {
    if (err) {
      console.log("DB error:", err);
      return res.status(500).json({ error: err.message });
    }
    res.json(results[0] || {});
  });
});

// Create account
app.post("/api/profile", (req, res) => {
  const { name, email, phone, address, city, pincode, password } = req.body;

  const sql = `
    INSERT INTO profiles (name, email, phone, address, city, pincode, password)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  connection.query(sql, [name, email, phone, address, city, pincode, password], (err, result) => {
    if (err) {
      console.log("DB insert error:", err);
      return res.status(500).json({ error: err.message });
    }
    console.log("Profile created with ID:", result.insertId);
    res.json({ message: "Account created successfully!", id: result.insertId });
  });
});

// Update profile
app.put("/api/profile", (req, res) => {
  const { name, email, phone, address, city, pincode, id } = req.body;

  const sql = `
    UPDATE profiles
    SET name=?, email=?, phone=?, address=?, city=?, pincode=?
    WHERE id=?
  `;

  connection.query(sql, [name, email, phone, address, city, pincode, id || 1], (err) => {
    if (err) {
      console.log("DB update error:", err);
      return res.status(500).json({ error: err.message });
    }
    console.log("Profile updated:", id || 1);
    res.json({ message: "Profile updated successfully!" });
  });
});

// Login
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  const sql = "SELECT * FROM profiles WHERE email=? AND password=?";

  connection.query(sql, [email, password], (err, results) => {
    if (err) {
      console.log("DB login error:", err);
      return res.status(500).json({ error: err.message });
    }
    if (results.length === 0) return res.status(401).json({ error: "Invalid email or password" });

    console.log("Login successful:", email);
    res.json({ message: "Login successful!", user: results[0] });
  });
});

// -------------------- Contact Form (Review + Email) --------------------
const nodemailer = require("nodemailer");

app.post("/api/contact", async (req, res) => {
  const { name, email, phone, subject, rating, message } = req.body;

  if (!name || !email || !subject || !message || !rating) {
    return res.status(400).json({ error: "All required fields must be filled." });
  }

  const sql = `
    INSERT INTO messages (name, email, phone, subject, message, rating)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  connection.query(sql, [name, email, phone, subject, message, rating], async (err, result) => {
    if (err) {
      console.log("DB insert error:", err);
      return res.status(500).json({ error: "Database insert failed." });
    }

    console.log("✅ Review saved with ID:", result.insertId);

    // -------------------- Send Thank You Email --------------------
    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: "interxview@gmail.com", // 🔹 replace with your Gmail
          pass: "qkkdvxrmjcfeutix"   // 🔹 use App Password, not your Gmail password
        }
      });

      const mailOptions = {
        from: "interxview@gmail.com",
        to: email,
        subject: "Thank You for Your Review ❤️",
        html: `
          <h3>Hi ${name},</h3>
          <p>Thank you for sharing your review on <b>${subject}</b>.</p>
          <p>Your rating: <b>${rating} / 5</b></p>
          <p>We truly appreciate your feedback!</p>
          <br>
          <p>Warm regards,<br>Loomiere Team</p>
        `
      };

      await transporter.sendMail(mailOptions);
      console.log(`📧 Email sent to ${email}`);
    } catch (mailErr) {
      console.error("Email send failed:", mailErr);
    }

    res.json({ message: "Thank you! Your review has been saved and an email sent." });
  });
});

// -------------------- Dry Cleaning Booking --------------------
app.post("/api/book-drycleaning", upload.array("images", 3), (req, res) => {
  const { name, phone, clothesTypes, preferredDate, timeSlot } = req.body;
  const imagePaths = req.files ? req.files.map(f => `/uploads/${f.filename}`) : [];

  const sql = `
    INSERT INTO dry_cleaning_bookings
    (name, phone, clothes_types, preferred_date, time_slot, images)
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  connection.query(
    sql,
    [name, phone, clothesTypes, preferredDate, timeSlot, JSON.stringify(imagePaths)],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Dry cleaning booking confirmed!" });
    }
  );
});

// -------------------- Ironing Booking --------------------
app.post("/api/book-ironing", upload.array("images", 3), (req, res) => {
  const { name, phone, clothesTypes, preferredDate, timeSlot } = req.body;
  const imagePaths = req.files ? req.files.map(f => `/uploads/${f.filename}`) : [];

  const sql = `
    INSERT INTO ironing_bookings
    (name, phone, clothes_types, preferred_date, time_slot, images)
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  connection.query(
    sql,
    [name, phone, clothesTypes, preferredDate, timeSlot, JSON.stringify(imagePaths)],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Ironing booking confirmed!" });
    }
  );
});
// -------------------- Laundry Booking --------------------
app.post("/api/book-laundry", upload.array("images", 3), (req, res) => {
  const { name, phone, clothesTypes, preferredDate, timeSlot } = req.body;
  const imagePaths = req.files ? req.files.map(f => `/uploads/${f.filename}`) : [];

  const sql = `
    INSERT INTO laundry_bookings
    (name, phone, clothes_types, preferred_date, time_slot, images)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  connection.query(
    sql,
    [name, phone, clothesTypes, preferredDate, timeSlot, JSON.stringify(imagePaths)],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Laundry booking confirmed!" });
    }
  );
});
// -------------------- Wet Cleaning Booking --------------------
app.post("/api/book-wetcleaning", upload.array("images", 3), (req, res) => {
  const { name, phone, clothesTypes, preferredDate, timeSlot } = req.body;
  const imagePaths = req.files ? req.files.map(f => `/uploads/${f.filename}`) : [];

  const sql = `
    INSERT INTO wet_cleaning_bookings
    (name, phone, clothes_types, preferred_date, time_slot, images)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  connection.query(
    sql,
    [name, phone, clothesTypes, preferredDate, timeSlot, JSON.stringify(imagePaths)],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Wet cleaning booking confirmed!" });
    }
  );
});


// -------------------- Save Review --------------------
app.post("/api/contact", (req, res) => {
  const { name, email, phone, subject, message, rating } = req.body;
  const sql = "INSERT INTO messages (name, email, phone, subject, message, rating) VALUES (?, ?, ?, ?, ?, ?)";
  connection.query(sql, [name, email, phone, subject, message, rating], (err, result) => {
    if (err) {
      console.error("Error inserting message:", err);
      return res.status(500).json({ error: "Database error" });
    }
    res.json({ success: true, message: "Review saved successfully!" });
  });
});

// -------------------- Fetch All Reviews --------------------
app.get("/api/reviews", (req, res) => {
  const sql = "SELECT * FROM messages ORDER BY id DESC";
  connection.query(sql, (err, results) => {
    if (err) {
      console.error("DB fetch error:", err);
      return res.status(500).json({ error: "Failed to fetch reviews" });
    }
    res.json(results);
  });
});

// -------------------- Razorpay Integration --------------------
const Razorpay = require("razorpay");
const crypto = require("crypto");

// Initialize Razorpay with test mode credentials
// To get your test keys:
// 1. Go to https://dashboard.razorpay.com/
// 2. Sign up/Login and create a test account
// 3. Navigate to Settings > API Keys
// 4. Generate test keys (key_id and key_secret)
// 5. Replace the values below with your test keys
const razorpay = new Razorpay({
  key_id: "rzp_test_RjBgFni26s0Q1Z", // Replace with your Razorpay test key_id (starts with rzp_test_)
  key_secret: "SRcSfMP4IuByfZkU9HgzTJa9"    // Replace with your Razorpay test key_secret
});

// Create Razorpay Order
app.post("/api/create-razorpay-order", async (req, res) => {
  try {
    const { amount, currency = "INR", receipt } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ error: "Invalid amount" });
    }

    // Convert amount to paise (Razorpay expects amount in smallest currency unit)
    const amountInPaise = Math.round(amount * 100);

    const options = {
      amount: amountInPaise,
      currency: currency,
      receipt: receipt || `receipt_${Date.now()}`,
      payment_capture: 1 // Auto capture
    };

    const order = await razorpay.orders.create(options);
    
    console.log("✅ Razorpay order created:", order.id);
    res.json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      key: razorpay.key_id // Send key_id to frontend
    });
  } catch (error) {
    console.error("❌ Razorpay order creation error:", error);
    res.status(500).json({ error: error.message || "Failed to create order" });
  }
});

// Verify Razorpay Payment
app.post("/api/verify-razorpay-payment", (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: "Missing payment details" });
    }

    // Create the signature string
    const text = `${razorpay_order_id}|${razorpay_payment_id}`;
    
    // Generate expected signature
    const expectedSignature = crypto
      .createHmac("sha256", razorpay.key_secret)
      .update(text)
      .digest("hex");

    // Verify signature
    if (expectedSignature === razorpay_signature) {
      console.log("✅ Payment verified successfully");
      res.json({
        success: true,
        message: "Payment verified successfully",
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id
      });
    } else {
      console.error("❌ Payment verification failed: Invalid signature");
      res.status(400).json({ error: "Payment verification failed" });
    }
  } catch (error) {
    console.error("❌ Payment verification error:", error);
    res.status(500).json({ error: error.message || "Payment verification failed" });
  }
});

// -------------------- Start Server --------------------
const PORT = 5000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));
