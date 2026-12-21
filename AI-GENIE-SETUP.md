# AI Genie setup

AI Genie is available from the top-right button or the AI Genie tab of every lesson. The current concept and learning stage are included in questions automatically. Code and personal notes are included only when their checkboxes are selected. Responses are displayed as text/code and never executed automatically.

## Two modes

1. **Inside dashboard · API:** GPT (OpenAI Responses API) or Claude (Anthropic Messages API) answers inside Devroom. Configure your own provider key and model on the backend. API usage may cost money; a ChatGPT or Claude website account/subscription is not an API configuration for this app.
2. **Open my account · website:** copy the question with lesson context, then open ChatGPT, Claude or a configured ChatDay website. Select/sign into your account on that service. The service opens in another tab; it is not embedded in Devroom. Availability and free usage limits are controlled by that service.

No provider API key or prepaid credit is included. No paid API requests were made during development. Live GPT/Claude responses remain unverified until you configure your account.

**ChatDay:** its exact service/API is not identified. Enter the correct HTTPS website URL in Connection settings to enable the account-opening shortcut. In-dashboard ChatDay API integration is not implemented without its API documentation. It is not silently redirected to another service.

## Local setup in VS Code

Use Node 22.13 or later. Open the project root and run:

```powershell
npm ci
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copy the generated random text into GENIE_ACCESS_TOKEN in `.env`. Do not post it publicly. It is the private password for your Genie backend, not your model provider key.

Open `.env` and configure either or both providers:

```dotenv
GENIE_ACCESS_TOKEN=PASTE_YOUR_RANDOM_TOKEN_HERE
OPENAI_API_KEY=YOUR_OPENAI_API_KEY
OPENAI_MODEL=YOUR_AVAILABLE_OPENAI_MODEL_ID
ANTHROPIC_API_KEY=YOUR_ANTHROPIC_API_KEY
ANTHROPIC_MODEL=YOUR_AVAILABLE_CLAUDE_MODEL_ID
GENIE_ALLOWED_ORIGINS=http://localhost:4173,http://127.0.0.1:4173
PORT=3002
```

Leave the unused provider's fields blank. Use a current model ID enabled for your account; an unavailable model produces an actionable error. The project deliberately does not select an expensive model for you.

Run two terminals:

```powershell
# Terminal 1: dashboard
npm run dev
```

```powershell
# Terminal 2: private AI backend
npm run dev:ai
```

Open http://localhost:4173, select a lesson, then **AI Genie → Connection settings**:

- Backend endpoint: `/api/genie` (the Vite proxy forwards to port 3002).
- Private Genie access token: the GENIE_ACCESS_TOKEN value you created.
- Select **Inside dashboard · API**, choose **GPT / ChatGPT** or **Claude**, and ask a question.

Your access token remains only in app memory and clears on refresh. Backend/ChatDay URL settings are saved locally. Do not paste provider keys in the dashboard, frontend environment variables or repository. `.env` is ignored by Git.

You can ask follow-up questions. The latest five conversation messages are sent, with text limits. Changing topics or closing the Genie tab clears its conversation; the private token remains available until the app reloads. Use **Add to my explanation** to append a useful answer to that topic's saved notes. If explanation sync is configured and you are signed in, it saves to your account; otherwise it saves locally. Existing unsaved notes drafts are preserved separately. See README for sync setup.

## GitHub Pages

GitHub Pages continues hosting the static dashboard for free in your configured public repository. **It cannot run the AI backend.** The account-opening mode works without a backend.

For in-dashboard AI, host `api/genie.mjs` as a Node serverless function or run the Node backend on a suitable server. A Vercel configuration is included as one deployment option; hosting eligibility/limits and model API charges are separate.

### Use the included Vercel entry point

1. Import the same repository as a Vercel project. Use the root directory and Node 22 or later. `vercel.json` specifies the Vite build and `dist-local` output, plus `api/genie.mjs`.
2. Add GENIE_ACCESS_TOKEN, provider API key(s) and model ID(s) as **server-side** environment variables. Do not prefix them with VITE_.
3. Set GENIE_ALLOWED_ORIGINS to your dashboard origin, e.g. `https://YOUR-USERNAME.github.io`. Do not include the repository path. You may add your Vercel site origin separated by a comma.
4. Deploy. In the GitHub Pages dashboard, set Backend endpoint to `https://YOUR-PROJECT.vercel.app/api/genie` and enter your private Genie access token.
5. Choose GPT or Claude and send a short test question. This uses your API account and may incur a charge.

You can alternatively use the Vercel-hosted dashboard and its same-origin `/api/genie` endpoint. Add that exact origin to GENIE_ALLOWED_ORIGINS.

The backend is intended for personal use. It checks the access token, restricts browser origins, limits request sizes, times out upstream requests and applies per-instance rate/concurrency limits. Serverless instances do not share the in-memory limit, so set budget/usage controls in your provider account; this is not a global spending cap or a multi-user login system.

## Troubleshooting

- **Backend not found / HTML response:** start the local AI backend or set the separately hosted endpoint. GitHub Pages alone cannot serve `/api/genie`.
- **401:** the private Genie access token does not match the backend.
- **403 origin:** add the exact dashboard origin (scheme + hostname + optional port) to GENIE_ALLOWED_ORIGINS.
- **503 configuration:** supply the provider's backend API key and model ID, and a private access token at least 24 characters long.
- **Provider key/model rejected:** verify the key, account permissions and model ID in the provider console.
- **429:** provider quota or rate limit, or temporary local Genie request limit. Check your provider account.
- **CORS / network failure:** verify the endpoint, origin configuration and internet connectivity.

Cancellation stops waiting and asks the backend to abort; a provider may already have processed some tokens. AI replies can contain mistakes; verify code using the included practice tools and official references.

## Reference documentation

- OpenAI quickstart: https://developers.openai.com/api/docs/quickstart
- OpenAI Responses API: https://developers.openai.com/api/docs/guides/text
- Claude Messages API: https://platform.claude.com/docs/en/api/messages/create

## Tests

```powershell
npm run test:ai
npm run build
```

AI tests use fake keys and mocked provider responses, with no paid requests.
