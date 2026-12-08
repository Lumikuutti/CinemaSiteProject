# CinemaSiteProject

Repo for 2nd year first group project
Build with VScode and utilizing Type/Javascript, HTML, CSS.

CinemaSiteProject/\
├── database/           # SQL files to be run as source when creating Database\
├── public/             # Static files\
├── src/                # Source Coode for the site\
│   ├── controllers/    # Controllers that determine what gets called from models or middlewares\
│   ├── docs/           # API Documentation\
│   ├── middlewares/    # Helpful functions\
│   ├── models/         # Back-end functions\
│   ├── routes/         # Routing for requests\
│   ├── utils/          # Common Tools and static parameters\
│   ├── views/          # Serving pages based on code\
│   ├── CSProject.lnk   # Part of password hashing\
│   └── index.js        # Main program to be run on start-up\
├── tests/              # Files for testing the project\
├── uploads/            # User uploaded files\
├── .env.example        # .env file sample\
├── .gitignore          # Files not included version control\
├── apidoc.json         # Apidoc configuration\
├── eslint.config.js    # ES-Lint configuration\
├── package-lock.json   # Dependencies configuration\
├── package.json        # Dependencies and scripts\
├── prettierrc.json     # Code readability configuration\
└── README.md           # Project overview, rules, database overview, usage overview\

# Commit-message rules

add: When something is added, either a file or a feature.
fix: When something that wasn't working properly before but was already added works has been worked on to fix-it.
modify: Optional to be used as wanted for things that don't cleanly fit either criteria.

# Branch name examples

feature/login
feature/database
feature/movies

# Database Overview

![Database Structure](./readme-images/N_C3_A4ytt_C3_B6kuva_2026-12-06_145118.png)

# Usage overview

Anyone can create themselves a user, view movies and showings.
Registered users can additionally order movie tickets and update their user information, as well as upload an avatar. They can also delete their account if wanted.
Admin users can additionally manage movies, showings, orders, and users. Note: The first admin has to be manually updated through the database from a user role into an admin role.