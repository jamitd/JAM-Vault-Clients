<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/images/logo-white.svg" />
    <img src="apps/web/src/images/logo.svg" width="280" alt="JAM IT &amp; Design" />
  </picture>
</p>

---

# JAM Vault client applications

This repository holds the JAM Vault web app, browser extension, desktop app and command-line app. The mobile apps are in [JAM-Vault-Android](https://github.com/jamitd/JAM-Vault-Android) and [JAM-Vault-ios](https://github.com/jamitd/JAM-Vault-ios), and the server is in [JAM-Vault-Server](https://github.com/jamitd/JAM-Vault-Server).

JAM Vault is a modified version of the open source [Bitwarden clients](https://github.com/bitwarden/clients). It is not affiliated with or endorsed by Bitwarden Inc. See [`LICENSE.txt`](LICENSE.txt).

## Build

You need the Node.js and npm versions listed under `engines` in `package.json`.

| App               | Folder         | Command                                      |
| ----------------- | -------------- | -------------------------------------------- |
| Web               | `apps/web`     | `npm run build:oss:selfhost:prod`            |
| Browser extension | `apps/browser` | `npm run build:prod:chrome`                  |
| Desktop           | `apps/desktop` | `npm run build-native`, then `npm run build` |
| Command line      | `apps/cli`     | `npm run build:oss:prod`                     |

Run `npm ci` in the top folder first. The upstream [Clients guide](https://contributing.bitwarden.com/getting-started/clients/) covers tooling and code style and still applies to this code.

## Contribute

Please open pull requests against the `main` branch. To report a security problem, see [`SECURITY.md`](SECURITY.md).
