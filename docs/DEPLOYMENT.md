# Public browser preview

This deployment serves the React production bundle and synthetic analytics API from a single Render Docker service. No OpenAI API key or employer credentials are required. The full local-development application is unchanged. The public preview has no resume upload, live employer fetching, or application-draft routes; the frontend also clearly labels those tools as private. Tracker records stay in browser storage. Do not publish sensitive files.

## Deploy on Render

1. Connect a Render account and grant it access to the GitHub repository Atharvakumbhar1007/JobMarketIQ.
2. Create a Blueprint using this repository and select the deploy/browser-preview branch, or create a Docker Web Service manually from that branch.
3. Select the free plan if available, review the configuration, and deploy. No secret variables are required. The Docker build generates its own synthetic data and trains a demonstration model.
4. Wait for the provider to confirm a successful deploy; open the assigned onrender.com URL. Verify /health returns status ok and mode public_preview. Check the dashboard and salary predictor. Confirm PDF and AI POST routes do not accept requests.
5. Free compute may sleep, and storage is ephemeral. No personal database or application history is hosted.

## Local Docker verification

    docker build -t jobmarketiq-preview .
    docker run --rm -p 10000:10000 jobmarketiq-preview

Open http://localhost:10000. The full local application still uses the instructions in README. Do not replace backend.public_demo with backend.main on a public host until authentication, authorization, rate limiting, PDF isolation, and external request controls are implemented.

Deployment configuration is committed; a successful cloud deployment and its actual URL must be verified separately.
