# Getting Started

The following instructions describe how to build and deploy this software.

## Preparation

Set up the [external dependencies](Dependencies.md#preparation) before proceeding.

Once packages are installed, run `yarn start` to launch the client on a development server at http://localhost:3000.

To build for release, simply run `yarn build`. The output will be written to a build directory. Instructions on how to serve the build will be provided at this point.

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
An empty `value` removes the Validate button, and `"disabled": true` with `"hidden": true` stops users adding it back.

SDPoker fetches the transport file itself, from the address that nmos-js used, so:

- the Node, or the NMOS Bridge, has to allow SDPoker's origin with CORS, unless SDPoker is served from the same origin as that address
- SDPoker sends no authorization token, so a Node that requires authorization rejects the request
- a browser blocks an HTTPS SDPoker, such as the public one, from fetching an `http` transport file, unless the Node is on `localhost`

When SDPoker cannot fetch the transport file, it offers to open it in a new tab, so that it can be saved and opened in SDPoker.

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
