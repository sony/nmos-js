# An NMOS Client in JavaScript [![Build Status](https://github.com/sony/nmos-js/actions/workflows/build-test.yml/badge.svg?branch=master)][build-test]
[build-test]: https://github.com/sony/nmos-js/actions?query=workflow%3Abuild-test

## Introduction

This repository contains a client implementation of the [AMWA Networked Media Open Specifications](https://github.com/AMWA-TV/nmos) in JavaScript, [licensed](LICENSE) under the terms of the Apache License 2.0.

- [AMWA IS-04 NMOS Discovery and Registration Specification](https://specs.amwa.tv/is-04/)
- [AMWA IS-05 NMOS Device Connection Management Specification](https://specs.amwa.tv/is-05/)
- [AMWA IS-08 NMOS Audio Channel Mapping Specification](https://specs.amwa.tv/is-08/)
- [AMWA IS-13 NMOS Annotation Specification](https://specs.amwa.tv/is-13/)
- [AMWA BCP-004-01 NMOS Receiver Capabilities](https://specs.amwa.tv/bcp-004-01/)
- [AMWA BCP-007-03 NMOS Support for MXL](https://specs.amwa.tv/bcp-007-03/)

For more information about AMWA, NMOS and the Networked Media Incubator, please refer to http://amwa.tv/.

The [repository structure](Documents/Repository-Structure.md), and the [external dependencies](Documents/Dependencies.md), are outlined in the documentation.

### Getting Started With NMOS

The [Easy-NMOS](https://github.com/rhastie/easy-nmos) starter kit allows the user to launch a simple NMOS setup with minimal installation steps.
It relies on nmos-js to provide an NMOS Client that works with an NMOS Registry and a virtual NMOS Node in a Docker Compose network, along with the AMWA NMOS Testing Tool and supporting services.

### Getting Started For Developers

Easy-NMOS is also a great first way to explore the relationship between NMOS services.

The nmos-js codebase is intended to work with any NMOS Registry, but can take advantage of the features of the [nmos-cpp](https://github.com/sony/nmos-cpp) implementation.

After setting up the dependencies, follow these [instructions](Documents/Getting-Started.md) to build and deploy the nmos-js client itself.

The web application can also be packaged and deployed with the [nmos-cpp-registry application](https://github.com/sony/nmos-cpp).
Copy the contents of the nmos-js build directory into the admin directory next to the nmos-cpp-registry executable.

For deployments where the browser cannot reach Device Control APIs directly,
the optional [NMOS Bridge](nmos-bridge/README.md) provides
controlled access through Envoy.

## Agile Development

[<img alt="JT-NM Tested 03/20 NMOS & TR-1001-1 Controller" src="Documents/images/jt-nm-tested-03-20-controller.png?raw=true" height="135" align="right"/>](https://jt-nm.org/jt-nm_tested/)

The nmos-js client, like the NMOS Specifications, is intended to be always ready, but steadily developing.
The nmos-js client works as both an NMOS Registry browser, using the IS-04 Query API, and provides connection management, using the IS-05 Connection API.
When used with the nmos-cpp-registry, it also provides access to registry log messages.
It has been successfully tested in many AMWA Networked Media Incubator workshops, and in the [JT-NM Tested](https://jt-nm.org/jt-nm_tested/) programme.

### Build Status

The following configurations, defined by the [build-test](.github/workflows/build-test.yml) jobs, are built and unit tested automatically via continuous integration.

| Platform | Version                   | Browser                            | Test Options                                                       |
|----------|---------------------------|------------------------------------|--------------------------------------------------------------------|
| Linux    | Ubuntu 22.04              | Chrome                             |                                                                    |

The [AMWA NMOS API Testing Tool](https://github.com/AMWA-TV/nmos-testing) controller tests are automatically run against the nmos-js user interface using a fully automated [TestingFacade](TestingFacade/README.md).

**Test Suite/Status:**
[![IS-04-04][IS-04-04-badge]][IS-04-04-sheet]
[![IS-05-03][IS-05-03-badge]][IS-05-03-sheet]
[![IS-13-02][IS-13-02-badge]][IS-13-02-sheet]
[![BCP-007-03-02][BCP-007-03-02-badge]][BCP-007-03-02-sheet]

[IS-04-04-badge]: https://raw.githubusercontent.com/sony/nmos-js/badges/IS-04-04.svg
[IS-05-03-badge]: https://raw.githubusercontent.com/sony/nmos-js/badges/IS-05-03.svg
[IS-13-02-badge]: https://raw.githubusercontent.com/sony/nmos-js/badges/IS-13-02.svg
[BCP-007-03-02-badge]: https://raw.githubusercontent.com/sony/nmos-js/badges/BCP-007-03-02.svg

[IS-04-04-sheet]: https://docs.google.com/spreadsheets/d/1104JkWwsOp8ql4x0qc-I7nGZqD7mCSBJ__aUIw5AFfw/edit?gid=1975955785
[IS-05-03-sheet]: https://docs.google.com/spreadsheets/d/1104JkWwsOp8ql4x0qc-I7nGZqD7mCSBJ__aUIw5AFfw/edit?gid=946113228
[IS-13-02-sheet]: https://docs.google.com/spreadsheets/d/1104JkWwsOp8ql4x0qc-I7nGZqD7mCSBJ__aUIw5AFfw/edit?gid=1914650193
[BCP-007-03-02-sheet]: https://docs.google.com/spreadsheets/d/1104JkWwsOp8ql4x0qc-I7nGZqD7mCSBJ__aUIw5AFfw/edit?gid=567974958

### Recent Activity

The implementation is designed to be extended. Development is ongoing, following the evolution of the NMOS specifications in the AMWA Networked Media Incubator.

Recent activity on the project (newest first):

- Validate a Receiver's SDP file with SDPoker from its Active and Staged tabs.
- Validate a Sender's SDP file with [SDPoker](https://github.com/AMWA-TV/sdpoker) from its Transport File tab.
- IS-08 Channel Mapping: edit the Active Map and post immediate or scheduled activations.
- Added the optional NMOS Bridge (formerly Connection API Bridge).
- Launch IS-12 Device Model browser client from within nmos-js Device summary tab.
- Added BCP-007-03 NMOS Support for MXL
- Added prototype [IS-12 Device Model browser client](is12-client/README.md).
- Added [automated controller testing](TestingFacade/README.md) for nmos-js.
- Read-only support for IS-08 Audio Channel Mapping
- Support for BCP-004-01 Receiver Capabilities
- JT-NM Tested 03/20 badge (packaged and deployed on a Mellanox SN2010 Switch)
- Improved and simplified connection management
- Periodic refresh
- Lots of other incremental improvements
- Added support for multi-homed Nodes
- Added connection management support for RTP, WebSocket and MQTT transports
- Added a dark theme
- Switched to [react-admin](https://github.com/marmelab/react-admin) framework from [ng-admin](https://github.com/marmelab/ng-admin)

## Contributing

We welcome bug reports, feature requests and contributions to the implementation and documentation.
Please have a look at the simple [Contribution Guidelines](CONTRIBUTING.md).

Thank you for your interest!

![This project was formerly known as sea-lion.](Documents/images/sea-lion.png?raw=true)
