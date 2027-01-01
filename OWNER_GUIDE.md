# Updating your portfolio without editing React components

1. Change the text, contact details, and skills in `src/data/site.ts`.
2. Add or edit example projects in `src/data/projects.ts`. Each project has a `slug`. If you change a slug, give its folder in `src/media/projects/` the same new name.
3. In `src/media/projects/<slug>/`, delete the `sample-` pictures and add your own photos, such as `01-cover.jpg`, `02-process.jpg`. Use JPG, PNG, WebP or AVIF; save iPhone HEIC photos as JPG first. Full-size photos are fine, because the site makes smaller copies when it publishes.
4. To show a project in the archive, include `"PHOTOGRAPHY"` or `"GRAPHIC DESIGN"` in its `tags`. Without one of these tags, it only appears in the Work section.
5. To add more photos later, add them to the same project folder.
6. Replace placeholder SVG portraits in `public/images/profile/` and update the paths in `src/data/site.ts`.
7. In `index.html`, change the page title, the description and the link preview text (`og:title` and `og:description`). This is what people see when your site is shared. Replace `public/images/profile/link-preview.jpg` with your own 1200 × 630 pixel JPG, keeping the same name.
8. Run `npm run build` before pushing changes.

The sample pictures are drawings, and no photography or personal contact details are provided in this template. Only upload media you have the right to publish. The resized copies on the site have no EXIF metadata, but the originals in your repository keep theirs, so remove GPS metadata before uploading. Also check for names or faces before sharing a public repository.
