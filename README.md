# Wonder Tales

An animated story library for young learners, built with original cinematic cartoon artwork and the Huashu Motion browser runtime.

## Stories

- The Little Superhero
- Leo Finds His Roar
- Bella's Magical Garden
- The Ocean Adventure

Each story has four chapters, captions, playback and chapter controls, an interactive timeline, optional browser narration, optional sound, and fullscreen viewing.

## Run locally

Use Node.js 22 or later.

```sh
npm install
npm run build
python3 -m http.server 8080 --directory dist
```

Visit http://localhost:8080.

The browser player is buildless HTML, CSS, and JavaScript. The build copies only site files and assets into `dist`. All animation libraries and artwork are local. The npm package is needed for Huashu Motion authoring commands, not to play the published website.

```sh
npm run doctor
npm run demo
```

## Animation implementation

`vendor/om.js` is the unchanged runtime from [alchaincyf/huashu-motion](https://github.com/alchaincyf/huashu-motion), pinned to commit `69b91953e2e895c5bc1326f2012f635ced481136`. It runs the story timelines together with GSAP 3.14.2. The player exposes the active timeline as `window.__timelines.film`.

The artwork has a cinematic 3D appearance. The browser animates separate image layers, alternate character poses, particles, camera movements, and effects. It does not contain imported rigged 3D meshes or pre-rendered character video. Narration uses the voices available in the visitor's browser and operating system.

## Deploy

Netlify uses the included `netlify.toml`:

- Build command: `npm run build`
- Publish directory: `dist`
- Node: 22

The build output also works on any static host.

## Credits

- Original story artwork generated for this project.
- Huashu Motion by Huashu, MIT. Full notice: `vendor/HUASHU-MOTION-LICENSE.txt`.
- GSAP by GreenSock. Full notices: `vendor/GSAP-LICENSE.txt` and `vendor/GSAP-LICENSE.html`.
- The upstream demonstration character is not used.
