# Getting Started

The following instructions describe how to build and deploy this software.

## Preparation

Set up the [external dependencies](Dependencies.md#preparation) before proceeding.

Once packages are installed, run `yarn start` to launch the client on a development server at http://localhost:3000.

To build for release, simply run `yarn build`. The output will be written to a build directory, which can be served from any path by a static web server, or previewed with `yarn preview`.

The unit tests can be run using `yarn test`, which watches for changes, or once using `yarn test --run`.

ESLint and Prettier can be run using `yarn lint`. If you wish to list the warnings without writing changes `yarn lint-check` can be used instead.

## Configuration

The build bundles `Development/src/config.json` into the client, so edit the file before running `yarn build` or `docker build`.

The `title`, `about` and `palette` keys set the application title, the text on the About page, and the theme colours.
Each other key is named after a setting, and its object may contain:

- `value`, the default value, which a user can change on the Settings page
- `disabled`, which when `true` shows the setting but always uses the configured value
- `hidden`, which when `true` removes the setting from the Settings page

For example, to point every user at a local SDPoker and stop them changing it:

```json
"SDPoker": {
    "value": "/admin/sdpoker/",
    "disabled": true
}
```

A key with no `value` uses the client's built-in default.

The SDPoker setting defaults to the public SDPoker at https://amwa-tv.github.io/sdpoker/.
An empty `value` removes the Validate buttons, and `"disabled": true` with `"hidden": true` stops users adding them back.

The Validate button of a Sender or Receiver puts its SDP file itself in the link to SDPoker, so SDPoker does not have to reach the Node, or the NMOS Bridge.

## Run as a Docker container

At this point in time, a prebuilt container is not provided. Luckily it is easy to build it from source!
You will need to have git installed as well as [Docker](https://docs.docker.com/install/).

```bash
git clone https://github.com/sony/nmos-js
cd nmos-js
docker build -t nmos-js Development
```

Start the Docker container by binding nmos-js to an external port.

```bash
docker run -d --name=nmos-js -p 80:80 nmos-js
```
