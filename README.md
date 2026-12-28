<h1 align="center">Quackshare</h1>
<p align="center"><em>a S3 storage file sharing system that Quacks</em></p>
<img src="_header.png">

# About
Quackshare is a super simple S3 file storage uploader, inspired by https://catbox.moe.

# Features
* [x] File uploading via S3
* [x] User authentification
* [x] IDP, grabbing groups and providing limits based on them
* [x] Notifications (webhooks) about notifying admins about storage getting filled up
* [x] Admin panel to manage files, limits, users, settings (invite or public based, require account, etc)

# Setup
Rename [.env.example](.env.example) to .env and configure values.
Install the [Deno](https://deno.com/) runtime. Then, run:
```sh
deno run start
```
The server will be active on `http://localhost:3000`!

# AI Usage
Whilst creating, AI was used for some auto completions, design choices and bug finding.

# License
[LICENSE](LICENSE)