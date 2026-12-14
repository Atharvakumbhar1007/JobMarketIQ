# Daily reports (local scheduling)

The report command runs the same read-only career workflow as the UI. It writes up to 15 ranked employer-feed records to a local JSON file, with provenance, match evidence, and failed-board information. A feed's publication status is not an independent verification that applications are open. It never submits applications or sends messages.

1. Install the existing project requirements and requirements-agentic.txt in the virtual environment.
2. Set JOBMARKETIQ_GREENHOUSE_BOARDS to comma-separated board tokens for permitted employers. There are no live employers enabled by default. The following example uses a fictional token; replace it with a real authorized board token.
3. Optionally create a private skills.json containing a JSON array such as ["Python","Java","React"]. Do not commit it or actual resume data.
4. Run from the repository root:

    python scripts/daily_jobs.py --boards exampleboard --skills-file /private/path/skills.json --title Engineer --location India

The default output is ~/.jobmarketiq/daily-jobs.json, replaced atomically. A partial report is still written if any source is unavailable (exit 2). Other errors return 1. Keep the file private, especially if you configure an external sync service.

## Schedule at 9 AM

Use your own operating system scheduler. On Linux/macOS, edit your user crontab (crontab -e); use the absolute path of the virtual environment's Python interpreter and repository directory. Set the host scheduler's timezone to Asia/Kolkata or use its supported timezone setting. If the host runs UTC, 09:00 IST corresponds to 03:30 UTC.

Example for a host configured in IST (replace all paths and the board token):

    0 9 * * * cd /absolute/path/JobMarketIQ && JOBMARKETIQ_GREENHOUSE_BOARDS=exampleboard /absolute/path/JobMarketIQ/.venv/bin/python scripts/daily_jobs.py --boards exampleboard --skills-file /private/path/skills.json --title Engineer --location India

On Windows, create a daily task in Task Scheduler at 09:00 local time. Program: the absolute virtual-environment python.exe path. Arguments: scripts/daily_jobs.py --boards exampleboard --skills-file "C:\private\skills.json" --title Engineer --location India. Start in: repository path. Set the board environment variable for the account that runs the task.

The application does not install a scheduled task, run while the computer is off, send notifications, or guarantee a daily report. Scheduling and delivery must be configured and tested on the user's machine. The separate ChatGPT daily job-search task is independent of this application.

Follow-up dates in the browser tracker are displayed when the page is opened; they are not push notifications.
