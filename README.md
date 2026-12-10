# CareerAI – AI-Powered Job Search & Career Recommendation Platform

CareerAI is a full-stack job search and career recommendation platform designed to help candidates discover relevant technical opportunities, analyze their skills and manage their job applications.

**Live Website:** https://career-ai-tau-gray.vercel.app/

## Features

### Candidate Portal
- Candidate registration and secure login using JWT authentication.
- Candidate profile management.
- PDF resume upload and text-based skill extraction.
- Identification of matched and missing technical skills.
- Personalized technical job recommendations.
- Job compatibility scores based on skills, career interests, experience and seniority.
- Save and manage interesting job listings.
- Track job applications and update application statuses.
- Add notes to tracked applications.

### Admin Portal
- Admin-only dashboard access.
- Overview of registered users and job application statistics.
- Search and manage candidate accounts.
- Activate or deactivate user accounts.
- View and manage available job listings.
- Enable or disable individual jobs and configured job sources.
- View application and saved-job analytics.

### Job Recommendation System
CareerAI uses a rule-based matching algorithm to estimate compatibility between a candidate profile and a job listing.

The scoring system considers:
- Technical skill overlap – 70%
- Career interest – 10%
- Experience – 10%
- Seniority – 10%

Unavailable factors are excluded and the remaining factor weights are normalized. Additional limits reduce scores for jobs with no overlapping skills or unsuitable seniority levels.

**Note:** Match percentages are estimated compatibility scores, not probabilities of being hired.

### Job Data
CareerAI collects job listings from configured public employer job-board sources, including supported Greenhouse, Lever and Ashby boards.

Job availability and source coverage depend on the configured employers and their published listings.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JSON Web Tokens (JWT), bcryptjs |
| Resume Processing | PDF text extraction |
| Deployment | Vercel (frontend), Render (backend) |
| Version Control | Git and GitHub |

## Application Architecture

The application uses a separate frontend and backend:

1. React frontend provides the candidate and admin interfaces.
2. Express backend handles authentication, profiles, resume processing, recommendations, saved jobs and applications.
3. MongoDB Atlas stores application data.
4. The frontend communicates with the backend through REST API endpoints.

## Live Deployment

- **Frontend:** https://career-ai-tau-gray.vercel.app/
- **Backend:** https://careerai-fcgk.onrender.com
- **Backend Health Check:** https://careerai-fcgk.onrender.com/api/health

The backend is hosted on Render and the frontend is hosted on Vercel.

Free hosting plans may introduce cold-start delays after periods of inactivity.

## Run Locally

### Prerequisites
- Node.js and npm
- MongoDB Atlas account or a MongoDB instance
- Git

### 1. Clone the repository

```bash
git clone https://github.com/kruthikkushith/CareerAI.git
cd CareerAI
```

### 2. Set up the backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_strong_jwt_secret
```

Start the backend:

```bash
npm run dev
```

The backend runs locally at:

`http://localhost:5000`

### 3. Set up the frontend

Open another terminal:

```bash
cd client
npm install
```

Create a `.env` file inside the `client` directory:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Vite displays the local frontend URL in the terminal, normally:

`http://localhost:5173`

## Security

- Authentication uses JWT.
- Passwords are hashed before storage.
- Protected backend routes enforce authentication and role-based authorization.
- Database credentials and signing secrets must be stored in environment variables.
- Never commit `.env` files or expose API credentials.

## Future Improvements

- Expand verified employer job-source coverage.
- Improve job recommendation quality using additional candidate and job information.
- Add more candidate career insights and analytics.
- Improve production monitoring and testing.
- Explore optional AI-agent integrations.

## Project Status

CareerAI has been deployed with a React frontend, Express backend and MongoDB Atlas database.

Production registration and login have been tested successfully. Further production testing of resume upload, recommendations, saved jobs, application tracking and admin functionality is pending.

## Author

**Kruthik A.**

Full-stack development project focused on technical job discovery, resume analysis and career recommendations.

---

*CareerAI is an independent project. Job listings are provided by configured public employer job-board sources. Candidates should verify vacancy details on the employer's application page before applying.*