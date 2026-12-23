# Meridian

Turn company research into an interview briefing. Open the fictional sample immediately, or run the optional research service on your own machine.

**Next.js · React · TypeScript**

![Meridian displaying a sample interview brief for a fictional bicycle repair business](assets/preview.png)

## Run locally

Use Node.js 24 or newer and npm.

```sh
npm ci
npm run dev
```

Open [the local app](http://127.0.0.1:3000). Run `npm test` for the checks and `npm run build` for a production build.

## Sample mode

Choose **View sample briefing**. Explore the sections, copy the brief or download it as Markdown. The [sample](lib/sample.ts) is bundled with the app. No account or API key is required. The research endpoint declines requests by default.

## Optional live mode

Use a private, trusted environment. Live generation and web search can incur Anthropic charges. Submitted text goes to the provider and search queries can leave the application. Leave out personal, confidential and customer information. Check generated claims against the sources before using them.

Set these variables in the server process using your local secret manager, then restart the app.

| Variable | Purpose |
| --- | --- |
| `MERIDIAN_LIVE` | Set to `1` to opt in to paid requests. |
| `ANTHROPIC_API_KEY` | Your own server-side API credential. |
| `MERIDIAN_ACCESS_CODE` | A private access code for the research form. |
| `MERIDIAN_ACCESS_SECRET` | A separate random secret for signing access cookies. |
| `MERIDIAN_ORIGIN` | Optional exact origin for a trusted reverse proxy, without a trailing slash. |

All four required settings must be present. Never commit values or expose them in browser configuration. The app binds to loopback by default. Keep it local unless you have reviewed authentication, transport security, shared rate limits and spending controls for your deployment. Limits in this example are per process. The [route](app/api/research/route.ts) streams responses to the browser. Tests exercise the local sample and opt-in checks without calling a paid service.

## Contributing

Please include reproducible steps and the browser version in issue reports. Use fictional examples and leave out contact details, credentials, private logs and local file paths.

## License

[MIT](LICENSE) · Mithryl Labs. Third-party dependencies retain their own licenses.
