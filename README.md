<h1 align="center">Quackshare</h1>
<p align="center"><em>a S3 storage file sharing system that Quacks</em></p>
<img src="_header.png">

# About
...

# Features
* [ ] File uploading via S3
* [ ] User authentification
* [ ] IDP, grabbing groups and providing limits based on them
* [ ] Notifications (webhooks) about notifying admins about storage getting filled up
* [ ] Admin panel to manage files, limits, users, settings (invite or public based, require account, etc)

# Setup
Rename [.env.example](.env.example) to .env and configure values.
Install the [Deno](https://deno.com/) runtime. Then, run:
```sh
deno run start
```
The server will be active on `http://localhost:3000`!

# License
[LICENSE](LICENSE)