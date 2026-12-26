# DayPulse — Daily Intelligent Todo Alarm

A lightweight, offline-capable Progressive Web App (PWA) that reminds you of your daily todo list with escalating alarms, vibration alerts, smart snooze/nag intervals, status views (**To Do**, **Pending**, **Completed**, **Skipped**), and built-in motivation.

## Install on Android (Chrome)
1. Open the live GitHub Pages URL in **Google Chrome** on Android.
2. Tap **Install** on the in-app banner (or Chrome's **⋮ menu → Add to Home screen → Install**).
3. Open **DayPulse** from your home screen, then enable **System Notifications**, **Phone Vibration**, and (optionally) **Keep Screen Awake** in Settings.

## Features
- Non-stop repeat (Nag Mode) with 3-level smart escalation (Gentle → Persistent → Urgent)
- Synthesized Web Audio alarm tones (Warm Chime, Classic Bell, Focus Pulse, Urgent Double) + Vibration API
- **To Do**, **Pending**, **Completed**, and **Skipped** views with quick skip reasons & one-click restore
- Daily automatic reset + streak counter + refreshable motivational quotes
- Works offline via Service Worker (`sw.js`)
- Local persistence (`localStorage`) + JSON export/import backup
