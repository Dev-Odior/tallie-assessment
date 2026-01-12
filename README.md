# Tallie - Table Reservation System API

Welcome to **Tallie**, a backend API for managing table reservations in restaurants! This repository contains the core server-side logic for powering the restaurant reservation platform.

> Built with love and by **Dev-Odior**

---

## Introduction

This README contains essential cloning and setup instructions to help you get the API running locally with all required dependencies.

> **Note**: This file does not cover specific development rules or detailed architecture decisions. Those are to be documented separately.

---

## Tech Stack

- **Node.js**
- **Express.js**
- **Sequelize / Postgresql** (optional, depending on your setup)
- **ESLint / Prettier** for code formatting

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/en/) (v14 or higher recommended)
- [Git](https://git-scm.com/)

---

## Cloning the Repo

Make sure Git is installed, then run:

```bash

# Clone via HTTPS
$ git clone https://github.com/Dev-Odior/table-reservation-system-api.git

# OR clone via SSH
$ git clone git@github.com:Dev-Odior/table-reservation-system-api.git

```

## Running the Project

```bash

# Navigate into the project directory and install dependencies
$ cd tallie-assessment

# Install dependencies
$ npm install

# Env
$ populate .env use .env.example for reference

# Start the server in development mode
$ npm run dev

```

## Postman Usage

```bash

$ import the collection: tallie-assessment.postman_collection.json

$ set the environment in Postman

$ access routes in folders;
   - Restaurant
   - Table
   - Reservation
   - Waitlist

```