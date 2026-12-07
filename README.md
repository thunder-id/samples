![ThunderID Samples](https://raw.githubusercontent.com/thunder-id/samples/main/.github/assets/banners/samples.png)

Sample apps for ThunderID. Ready-to-run apps that show ThunderID features in action, organized by platform or feature area and released as downloadable source zips. Each quickstart uses the published release of its SDK, so it runs on its own.

## Samples

### Quickstarts

The minimal app per platform that the [ThunderID docs](https://thunderid.dev) quickstarts walk through.

| Sample | Release | Description |
|---|---|---|
| [`quickstart-android`](quickstarts/quickstart-android) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*quickstart-android/v*)](https://github.com/thunder-id/samples/releases?q=quickstart-android&expanded=true) | Android (Jetpack Compose) app using the [ThunderID Android SDK](https://github.com/thunder-id/android-sdks) |
| [`quickstart-browser`](quickstarts/quickstart-browser) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*quickstart-browser/v*)](https://github.com/thunder-id/samples/releases?q=quickstart-browser&expanded=true) | Framework-free JavaScript app using `@thunderid/browser` |
| [`quickstart-express`](quickstarts/quickstart-express) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*quickstart-express/v*)](https://github.com/thunder-id/samples/releases?q=quickstart-express&expanded=true) | Express server app using `@thunderid/express` |
| [`quickstart-flutter`](quickstarts/quickstart-flutter) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*quickstart-flutter/v*)](https://github.com/thunder-id/samples/releases?q=quickstart-flutter&expanded=true) | Flutter app using the [`thunderid_flutter`](https://pub.dev/packages/thunderid_flutter) package |
| [`quickstart-ios`](quickstarts/quickstart-ios) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*quickstart-ios/v*)](https://github.com/thunder-id/samples/releases?q=quickstart-ios&expanded=true) | iOS (SwiftUI) app using the [ThunderID iOS SDK](https://github.com/thunder-id/ios-sdks) |
| [`quickstart-nextjs`](quickstarts/quickstart-nextjs) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*quickstart-nextjs/v*)](https://github.com/thunder-id/samples/releases?q=quickstart-nextjs&expanded=true) | Next.js app using `@thunderid/nextjs` |
| [`quickstart-nextjs-b2b`](quickstarts/quickstart-nextjs-b2b) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*quickstart-nextjs-b2b/v*)](https://github.com/thunder-id/samples/releases?q=quickstart-nextjs-b2b&expanded=true) | B2B Next.js app using `@thunderid/nextjs` |
| [`quickstart-node`](quickstarts/quickstart-node) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*quickstart-node/v*)](https://github.com/thunder-id/samples/releases?q=quickstart-node&expanded=true) | Node.js service using `@thunderid/node` for machine-to-machine access |
| [`quickstart-nuxt`](quickstarts/quickstart-nuxt) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*quickstart-nuxt/v*)](https://github.com/thunder-id/samples/releases?q=quickstart-nuxt&expanded=true) | Nuxt app using `@thunderid/nuxt` |
| [`quickstart-react`](quickstarts/quickstart-react) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*quickstart-react/v*)](https://github.com/thunder-id/samples/releases?q=quickstart-react&expanded=true) | React app using `@thunderid/react` |
| [`quickstart-react-b2b`](quickstarts/quickstart-react-b2b) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*quickstart-react-b2b/v*)](https://github.com/thunder-id/samples/releases?q=quickstart-react-b2b&expanded=true) | B2B React app using `@thunderid/react` |
| [`quickstart-vue`](quickstarts/quickstart-vue) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*quickstart-vue/v*)](https://github.com/thunder-id/samples/releases?q=quickstart-vue&expanded=true) | Vue app using `@thunderid/vue` |

### Integrations

ThunderID used through a third-party library.

| Sample | Release | Description |
|---|---|---|
| [`app-auth-flutter`](integrations/app-auth-flutter) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*app-auth-flutter/v*)](https://github.com/thunder-id/samples/releases?q=app-auth-flutter&expanded=true) | Flutter sign-in with the `flutter_appauth` plugin |
| [`better-auth-nextjs`](integrations/better-auth-nextjs) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*better-auth-nextjs/v*)](https://github.com/thunder-id/samples/releases?q=better-auth-nextjs&expanded=true) | Next.js sign-in with [Better Auth](https://better-auth.com) and the `@thunderid/better-auth` provider helper |

### Patterns

Architectures that span more than one app.

| Sample | Release | Description |
|---|---|---|
| [`bff-react-express`](patterns/bff-react-express) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*bff-react-express/v*)](https://github.com/thunder-id/samples/releases?q=bff-react-express&expanded=true) | React app that signs in through an Express Backend for Frontend, with back-channel logout |
| [`redis-session-store-nextjs`](patterns/redis-session-store-nextjs) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*redis-session-store-nextjs/v*)](https://github.com/thunder-id/samples/releases?q=redis-session-store-nextjs&expanded=true) | Next.js instances that share sessions kept in Redis, with a session cookie that holds only a reference |

### Self-service

Apps where a signed-in user manages their own account.

| Sample | Release | Description |
|---|---|---|
| [`myaccount-react`](self-service/myaccount-react) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*myaccount-react/v*)](https://github.com/thunder-id/samples/releases?q=myaccount-react&expanded=true) | React account app for viewing and editing a profile and changing a password |

### Management

Apps where an administrator manages an organization's ThunderID resources.

| Sample | Release | Description |
|---|---|---|
| [`admin-react`](management/admin-react) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*admin-react/v*)](https://github.com/thunder-id/samples/releases?q=admin-react&expanded=true) | React admin app for managing users, groups, roles, applications, agents, flows, projects and organization units |

### B2B

Apps that serve many business customers, each one an organization of its own.

| Sample | Release | Description |
|---|---|---|
| [`wayfinder-enterprise-nextjs`](b2b/wayfinder-enterprise-nextjs) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*wayfinder-enterprise-nextjs/v*)](https://github.com/thunder-id/samples/releases?q=wayfinder-enterprise-nextjs&expanded=true) | Next.js travel management app where companies sign up as organizations, manage their team and plug in their own identity provider |

### Agent ID

Apps where AI agents get identities of their own and act for users.

| Sample | Release | Description |
|---|---|---|
| [`personal-agents`](agent-id/personal-agents) | [![release](https://img.shields.io/github/v/release/thunder-id/samples?filter=*personal-agents/v*)](https://github.com/thunder-id/samples/releases?q=personal-agents&expanded=true) | Goodfind, a Vue online shop where customers register their own AI assistant, approve it from an invite link, choose whether it may place orders, and suspend or revoke it, using `@thunderid/vue` |

## Contributing

Please refer to the [Contributing Guide](https://thunderid.dev/community/overview) for the different ways to contribute to this project and the relevant guidelines.

For code contributions, refer to the [Contributing Code](https://thunderid.dev/community/contributing/contributing-code/prerequisites/) section for details on the prerequisites and instructions for running ThunderID in development mode.

## License

This project is licensed under the [Apache License 2.0](https://github.com/thunder-id/thunderid/blob/main/LICENSE).
