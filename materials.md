# Wonder Tales materials

## Original visual assets

The four environments and three transparent character atlases were generated for this website with OpenAI's image generation tool. They are original cartoon compositions, with no downloaded film stills or existing franchise characters.

| File | Content |
| --- | --- |
| assets/superhero-world.webp | A warm city park and distant skyline |
| assets/lion-world.webp | A sunlit forest clearing |
| assets/garden-world.webp | A bright garden with open foreground |
| assets/ocean-world.webp | An underwater reef |
| assets/characters.webp | Sam, Leo, Bella and Tilly in their primary poses |
| assets/character-poses.webp | Costume reveal, roaring, watering and swimming poses |
| assets/character-actions.webp | Flying, leaping, raised wings and raised flippers |

The original PNG images were encoded as WebP at quality 91 for delivery. Transparency is preserved. The environments are 1672 by 941 pixels. Each character atlas is 1254 by 1254 pixels, arranged in four equal cells.

## Runtime and typography

- Huashu Motion: https://github.com/alchaincyf/huashu-motion, pinned at commit 69b91953e2e895c5bc1326f2012f635ced481136. The original browser runtime is included without modifications in vendor/om.js. Its MIT license is included in vendor/HUASHU-MOTION-LICENSE.txt.
- GSAP 3.14.2 is vendored from the same upstream template. Its distribution license notices are included in vendor/GSAP-LICENSE.txt and vendor/GSAP-LICENSE.html.
- Georgia and system sans-serif font stacks avoid external font requests.

## Sound

The four short music motifs and sound effects are synthesized by the website with the Web Audio API. No third-party recordings are included. Optional narration uses the browser's installed English speech voices. Sound and narration both start disabled.

## Animation approach

The website combines separate character poses, background layers, camera movement, particles, and authored effects. This is layered image animation with 3D-style artwork. It does not include rigged 3D character models or prerecorded films.
