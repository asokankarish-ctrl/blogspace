# BlogSpace — Module 02: Backend Development

A student learning project built with guided coding assistance. This module connects the existing HTML, CSS, and JavaScript frontend to a Node.js and Express backend.

## Features

- Registration with server-side validation and bcrypt password hashing
- Login with server-side sessions and an HTTP-only cookie
- Logout that invalidates the session
- Login checks before serving Dashboard and Create Blog pages
- Create posts as the logged-in user
- Home page displaying all posts and supporting title/category search
- Dashboard displaying only the current user's posts
- Author-only post deletion enforced by the server
- Registration and login rate limits
- Loading and error messages on the frontend

## Technologies

HTML, CSS, JavaScript, Node.js, Express, bcryptjs, express-session, and express-rate-limit.

## Folder structure

```text
blog-app/
  backend/
    server.js
    package.json
    package-lock.json
  public/
    index.html
    login.html
    register.html
    dashboard.html
    create-blog.html
    css/style.css
    js/script.js
  .gitignore
  README.md
```

## Run locally

Install a supported Node.js version, then open a terminal in the project folder:

```powershell
cd backend
npm.cmd ci
node server.js
```

Open http://localhost:3000 in a browser. Keep the terminal running. After changing server.js, stop the process with Ctrl+C and run it again.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | /api/health | Check server status |
| POST | /api/register | Register using name, email, and password |
| POST | /api/login | Check credentials and create a session |
| GET | /api/me | Return the signed-in user's safe profile |
| POST | /api/logout | End the session |
| GET | /api/posts | List all posts |
| GET | /api/my-posts | List the signed-in user's posts |
| POST | /api/posts | Create a post using title, category, and content |
| DELETE | /api/posts/:id | Delete a post owned by the signed-in user |

Changes use JSON request bodies. The server determines authorship from the session, rather than trusting an author ID sent by the browser.

## How a post is created

1. The browser reads the form values.
2. fetch() sends a POST request to /api/posts.
3. The server checks the session and validates the values.
4. The server stores the post in its temporary posts array.
5. The frontend opens the Dashboard and requests the user's posts.

## Validation performed

API checks covered registration, incorrect-password rejection, session login, protected Dashboard access, logout invalidation, post validation, public listing, personal post filtering, prevention of forged authorship, and rejection of another user's delete request.

Manual browser checks covered creating a post, finding it on Dashboard and Home, and deleting it.

## Current limitations

This is a local learning demo, not a production-ready service.

- Accounts, posts, and sessions are held in server memory and reset on every restart.
- Register again after restarting the server.
- Refreshing a page does not erase the server data.
- Module 03 will add persistent database storage.
- Posts are visible to anyone who can access this running server; use sample content.
- The session store and HTTP cookie settings are for local development. Public deployment requires HTTPS, secure cookie settings, durable storage, and deployment-specific configuration.
- GitHub Pages can show static frontend files but cannot run this Node.js backend. Any earlier GitHub Pages demo is not the complete Module 02 application.

## Repository hygiene

Commit source files, package.json, and package-lock.json. Exclude node_modules/ and .env. Never commit passwords, session secrets, or database credentials.

## Author

Asokan Karish — software engineering undergraduate.

