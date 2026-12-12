# Team In/Out Board

A simple real-time In/Out board for tracking where the team is during the day and making sure field staff check in safely.

## How it works

- **IN (Working):** In the office, working from home, or out in the field. Field staff can optionally set an expected check-in time and a responsible person.
- **OUT (Off the clock):** Home, TOIL, lunch, or leave — safely off work's clock.
- **Quick & bulk updates:** 1-click Sign In (using each person's default location) and Sign Out, per-user recent locations, and multi-select updates for crews heading out together.
- **Office grouping:** Your own row stays pinned at the top, followed by colleagues in your office (Mosgiel or Cromwell), then the rest of the team.
- **Overdue alerts:** If someone misses their check-in time, Teams automatically `@mentions` them (and sends an email). If they still haven't checked in 15 minutes later, it escalates by `@mentioning` their responsible person with their last known location.
- **Mobile friendly:** Works in any browser and can be added to an iPhone or Android home screen like a regular app.
- **Access & privacy:** Locked to verified `@fishandgame.org.nz` accounts, storing only work names, roles, offices, and work emails (no personal phone numbers or emergency contacts).

## Stack

React, Vite, Tailwind CSS, Firebase (Auth + Firestore), GitHub Pages, and GitHub Actions.
