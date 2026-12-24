# Meridian

Meridian turns company research into an interview brief. Explore a sample brief or enable live research to find recent developments and prepare questions for a specific role.

**Next.js · React · TypeScript**

![Meridian interview brief for Northwind Cycle Works](assets/preview.png)

## Run locally

Use Node.js 24 or newer and npm.

```sh
npm ci
npm run dev
```

Open [the local app](http://127.0.0.1:3000). Run `npm test` for the checks and `npm run build` for a production build.

## Sample mode

Choose **View sample briefing** to prepare for a product manager interview at Northwind Cycle Works. Six repair shops have introduced online booking. How would you measure whether reminders reduce missed appointments?

The [sample brief](lib/sample.ts) walks through an answer and suggests follow-up questions. Choose **Copy** to paste the brief into your notes or **Download** to save it as Markdown. The sample works without an API key.

## Optional live mode

Meridian uses the Anthropic API and web search to research a company. The [research prompt](lib/prompts.ts) asks for source links and separates reported facts from inferences. Check the sources before using the brief.

**Live requests can incur charges.** Anthropic receives the company name and any role, contact, background or résumé details you include. Web search can send queries to external services.

To enable research, set the first four variables in the server environment and restart the app.

| Variable | Purpose |
| --- | --- |
| `MERIDIAN_LIVE` | Set to `1` to enable live requests. |
| `ANTHROPIC_API_KEY` | Authenticates requests to Anthropic. |
| `MERIDIAN_ACCESS_CODE` | Authorizes the first research request. |
| `MERIDIAN_ACCESS_SECRET` | A separate random secret for signing access cookies. |
| `MERIDIAN_ORIGIN` | Optional exact origin for a trusted reverse proxy, without a trailing slash. |

Keep credentials on the server. The app listens on the loopback interface by default. The [research endpoint](app/api/research/route.ts) streams results and limits requests per process. Before hosting for multiple users, review authentication, HTTPS, shared rate limits and spending controls.

The tests cover sample mode and the conditions for enabling research. They do not call Anthropic.

## Reporting an issue

Include whether you used the sample or live research and whether the problem occurred during generation, display or export. Use the built-in sample to reproduce display issues.

## License

[MIT](LICENSE) · Mithryl Labs. Third-party dependencies retain their own licenses.
