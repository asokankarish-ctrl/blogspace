const express = require("express");
const path = require("path");
const bcrypt = require("bcryptjs");
const { randomUUID, randomBytes } = require("crypto");
const session = require("express-session");
const { rateLimit } = require("express-rate-limit");

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Temporary storage. Accounts disappear when the server restarts.
const users = [];
const posts = [];

// Only accept JSON for changes; reject requests from other browser origins.
app.use(function (request, response, next) {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
    const origin = request.get("origin");
    if (origin && origin !== `${request.protocol}://${request.get("host")}`) {
      return response.status(403).json({ message: "Request origin is not allowed." });
    }
    if (!request.is("application/json")) {
      return response.status(415).json({ message: "Send JSON data." });
    }
  }
  next();
});
app.use(express.json({ limit: "100kb" }));

// Local learning setup: sessions and accounts reset on restart.
app.use(session({
  name: "blogspace.sid",
  secret: process.env.SESSION_SECRET || randomBytes(32).toString("hex"),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: false, maxAge: 3600000 }
}));

// Check the session on the server before sending protected pages.
app.use(function (request, response, next) {
  if (["/dashboard.html", "/create-blog.html"].includes(request.path)) {
    response.set("Cache-Control", "no-store");
    if (!users.some(user => user.id === request.session.userId)) {
      return response.redirect("/login.html");
    }
  }
  next();
});

const publicFolder = path.join(__dirname, "..", "public");
app.use(express.static(publicFolder));

// Limit repeated registration attempts.
const registrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: {
    message: "Too many attempts. Please try again in 15 minutes."
  }
});

app.get("/api/health", function (request, response) {
  response.json({
    message: "BlogSpace backend is running!"
  });
});

// Create an account.
app.post("/api/register", registrationLimiter, async function (request, response) {
  const { name, email, password } = request.body || {};

  // Check types before using string methods.
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return response.status(400).json({
      message: "Name, email, and password are required."
    });
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanName || cleanName.length > 100) {
    return response.status(400).json({
      message: "Enter a name between 1 and 100 characters."
    });
  }

  if (
    cleanEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
  ) {
    return response.status(400).json({
      message: "Enter a valid email address."
    });
  }

  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return response.status(400).json({
      message: "Use at least 8 characters and no more than 72 bytes for your password."
    });
  }

  try {
    // Hash the password before storing anything.
    const passwordHash = await bcrypt.hash(password, 12);

    // Check after hashing so simultaneous requests cannot add duplicates.
    const existingUser = users.find(function (user) {
      return user.email === cleanEmail;
    });

    if (existingUser) {
      return response.status(409).json({
        message: "An account with this email already exists."
      });
    }

    const newUser = {
      id: randomUUID(),
      name: cleanName,
      email: cleanEmail,
      passwordHash: passwordHash
    };

    users.push(newUser);

    // Never send the password or its hash back to the browser.
    response.status(201).json({
      message: "Account created successfully!"
    });
  } catch (error) {
    console.error("Registration failed:", error.message);

    response.status(500).json({
      message: "Registration failed. Please try again."
    });
  }
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { message: "Too many login attempts. Try again in 15 minutes." }
});

app.post("/api/login", loginLimiter, async function (request, response, next) {
  const { email, password } = request.body || {};
  if (typeof email !== "string" || typeof password !== "string" ||
      email.length > 254 || password.length < 8 || Buffer.byteLength(password) > 72) {
    return response.status(400).json({ message: "Enter a valid email and password." });
  }
  try {
    const user = users.find(user => user.email === email.trim().toLowerCase());
    const matches = user && await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return response.status(401).json({ message: "Email or password is incorrect." });
    }
    // Replace any old session before recording the authenticated user.
    request.session.regenerate(function (error) {
      if (error) return next(error);
      request.session.userId = user.id;
      request.session.save(function (error) {
        if (error) return next(error);
        response.json({ message: "Logged in successfully." });
      });
    });
  } catch (error) { next(error); }
});

app.get("/api/me", function (request, response) {
  response.set("Cache-Control", "no-store");
  const user = users.find(user => user.id === request.session.userId);
  if (!user) return response.status(401).json({ message: "Please log in." });
  response.json({ user: { id: user.id, name: user.name, email: user.email } });
});

app.post("/api/logout", function (request, response, next) {
  request.session.destroy(function (error) {
    if (error) return next(error);
    response.clearCookie("blogspace.sid", { httpOnly: true, sameSite: "lax", secure: false });
    response.json({ message: "Logged out." });
  });
});

// Require a valid account before creating, listing personal, or deleting posts.
function requireLogin(request, response, next) {
  const user = users.find(user => user.id === request.session.userId);
  if (!user) return response.status(401).json({ message: "Please log in again." });
  request.user = user;
  next();
}

app.get("/api/posts", function (request, response) {
  response.set("Cache-Control", "no-store");
  response.json({ posts: posts });
});

app.get("/api/my-posts", requireLogin, function (request, response) {
  response.set("Cache-Control", "no-store");
  const myPosts = posts.filter(post => post.authorId === request.user.id);
  response.json({ posts: myPosts });
});

app.post("/api/posts", requireLogin, function (request, response) {
  const { title, category, content } = request.body || {};
  const categories = ["Web Development", "JavaScript", "Learning"];
  if (typeof title !== "string" || !title.trim() || title.trim().length > 120 ||
      typeof content !== "string" || !content.trim() || content.trim().length > 10000 ||
      !categories.includes(category)) {
    return response.status(400).json({ message: "Enter a title (1–120 characters), a valid category, and content (1–10,000 characters)." });
  }
  const post = {
    id: randomUUID(), title: title.trim(), category, content: content.trim(),
    // Trust the session, never an author ID supplied by the browser.
    authorId: request.user.id, authorName: request.user.name,
    createdAt: new Date().toISOString()
  };
  posts.unshift(post);
  response.status(201).json({ message: "Post created.", post });
});

app.delete("/api/posts/:id", requireLogin, function (request, response) {
  const index = posts.findIndex(post => post.id === request.params.id);
  if (index === -1) return response.status(404).json({ message: "Post not found." });
  if (posts[index].authorId !== request.user.id) {
    return response.status(403).json({ message: "You can only delete your own posts." });
  }
  posts.splice(index, 1);
  response.json({ message: "Post deleted." });
});

// Return readable JSON errors for invalid request bodies.
app.use(function (error, request, response, next) {
  const status = error.status === 400 || error.status === 413
    ? error.status
    : 500;

  response.status(status).json({
    message: status === 500
      ? "Something went wrong."
      : "The request contains invalid or oversized data."
  });
});

app.listen(PORT, function () {
  console.log(`BlogSpace: http://localhost:${PORT}`);
});