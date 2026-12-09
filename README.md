# Halsan Academy

Halsan Academy is an e-learning platform for publishing online courses, enrolling learners, and tracking their progress. It has a public course catalog, a student portal, and a role-based admin dashboard.

## Features

| Workspace | Main features |
| --- | --- |
| Public site | Browse published courses and news, view course details, and manage a course cart |
| Student portal | Enroll in courses, open lessons and quizzes, track progress, and view orders |
| Admin dashboard | Create courses and categories, manage students and roles, review orders, manage coupons, and view reports |

## Project layout

- [Frontend](Frontend/) uses React, JavaScript, Vite, Tailwind CSS, and Inter. The interface supports light and dark modes.
- [Backend](Backend/) serves the Express API and handles authentication, course access, and MySQL persistence.
- [Database](Database/) contains the [MySQL schema](Database/schema.sql) and [database setup notes](Database/README.md).

## Run locally

Use Node.js 24, npm, and a running MySQL server.

### 1. Install dependencies

Clone the repository, then install dependencies from its root.

~~~sh
git clone https://github.com/xongor2/halsan-Academy-.git
cd halsan-Academy-
npm ci
~~~

### 2. Configure MySQL and the environment

Open [Database/schema.sql](Database/schema.sql) in MySQL Workbench and run it, or import it from the repository root with the MySQL CLI. The schema creates the default database, `midnimo_app`.

~~~sh
mysql --user=root --password --execute="source Database/schema.sql"
~~~

Copy the example files in PowerShell.

~~~powershell
Copy-Item Backend/.env.example Backend/.env
Copy-Item Frontend/.env.example Frontend/.env
~~~

Update the `DB_*` values in your local `Backend/.env` to match your MySQL connection. Set `MAIN_ADMIN_NAME`, `MAIN_ADMIN_EMAIL`, and `MAIN_ADMIN_PASSWORD` there to create the first admin on a fresh database. An existing main admin keeps their current credentials.

The [frontend example](Frontend/.env.example) points `VITE_API_URL` to `http://localhost:5000/api`. If you change ports, update `VITE_API_URL` and `CLIENT_URL` to match. For invitation and signup verification emails, configure `APP_URL` and the `SMTP_*` settings in `Backend/.env` or the hosting environment. The SMTP account must be authorized to send signup verification from `info@halsanacademy.com`.

### 3. Start both services

Run each command in its own terminal from the repository root.

~~~sh
npm run dev:backend
~~~

~~~sh
npm run dev:frontend
~~~

| Open | Address |
| --- | --- |
| Public site | <http://localhost:5173/home> |
| Admin sign-in | <http://localhost:5173/login> |
| API and database health check | <http://localhost:5000/api/health> |

Sign in with the main admin email and password from your local configuration. The admin dashboard is at `/admin/dashboard`.

### Optional Google sign-in for students

Create an OAuth **Web application** client in Google Cloud and add the exact frontend origins you use, such as `https://halsanacademy.com` and `http://localhost:5173`, under **Authorized JavaScript origins**. Set `GOOGLE_CLIENT_ID` in the backend environment and restart the backend. The login and signup pages load the official Google button when the client ID is configured.

Students with an existing Halsan Academy account confirm their current password once to link Google. New students can register with Gmail or Google Workspace. Staff and the main admin use the regular sign-in form.

## Build and test

Set `VITE_API_URL=/api` in `Frontend/.env` before building to serve the frontend and API on the same origin.

~~~sh
npm run build
npm start --prefix Backend
~~~

Open <http://localhost:5000/home>. Run backend tests from the backend directory.

~~~sh
cd Backend
node --test
~~~
