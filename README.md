# Team In/Out Board

A simple real-time In/Out board for tracking where the team is during the day and making sure field staff check in safely.

## How it works

- **IN (Working):** In the office, working from home, or out in the field. Field staff can set an expected check-in time and a responsible person.
- **OUT (Off the clock):** Home, TOIL, lunch, or leave — safely off work's clock.
- **Quick & bulk updates:** One-click sign in/out, saved recent locations, and multi-select updates for crews heading out together.
- **Overdue alerts:** If someone misses their check-in time, automated alerts go out via Microsoft Teams (`@mentioning` the person and their responsible person) and email, with a 15-minute escalation that includes their last known location, mobile, and emergency contact (ICE). SMS support is also wired in if needed later.
- **Mobile friendly:** Works in any browser and can be added to an iPhone or Android home screen like a regular app, with tap-to-call straight from the board.
- **Access:** Locked to verified `@fishandgame.org.nz` accounts.

## Stack

React, Vite, Tailwind CSS, Firebase (Auth + Firestore), GitHub Pages, and GitHub Actions.
