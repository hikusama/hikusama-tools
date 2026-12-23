# Check horizontal DOCX layout

Open columns.docx in Convert files with Original size. The blue LEFT SIDE cell and orange RIGHT SIDE cell should share a row in the preview and both PNG and JPG downloads.

For a pixel check, temporarily copy page.tsx.sample to app/verify-columns/page.tsx and columns.docx to public/columns.docx. Build and start the app. Open /verify-columns and click Test columns. The test checks the rendered page and both encoded image files for matching dimensions and a shared row of contrasting cells. Remove both temporary copies before the release build.
