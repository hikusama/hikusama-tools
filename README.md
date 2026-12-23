# Hikusama Tools

Prepare photos for printing and convert documents on your phone or computer. Files stay in the browser. The app remembers paper settings on the device and clears open photos when you reload.

## Print a mixed photo package

Choose **ID pictures → Add photo**, adjust the crop, then select **Continue**. Choose **Mixed** to fit two 2×2 pictures and three 1×1 pictures on a 4R sheet. Select **Edit** to change the crop without uploading again.

![One sample portrait arranged as two 2×2 and three 1×1 prints on a 4R sheet](docs/mixed.png)

For glossy paper, choose the matching paper type in the printer dialog. Use **100%** scale and check the first print with a ruler.

## Print both sides of an ID

Under **ID cards**, enable **Print front and back**. Add each side, set the copy count and choose the flip direction. The example uses A4 paper, 10 mm margins and a 5 mm gap. Print a test on plain paper before using photo stock.

![Three fronts and their horizontally mirrored back positions on two A4 sheets](docs/cards.png)

## More tools

- **Photo printing** fills a sheet with one photo inside the margins.
- **Custom layout** repeats a photo at a width and height you specify in millimeters.
- **Remove background** works best with a plain backdrop. Download PNG to preserve transparency.
- **Convert files** opens images, PDFs and basic DOCX files. Check the preview because Word formatting can change.

Choose PDF for accurate paper dimensions. JPG and PNG exports with multiple pages download as a ZIP. DOCX exports contain page images.

## Run locally

Install Node.js and Bun, then run the following from the project directory.

~~~sh
bun install
bun run build
bun run start
~~~

Open [the local app](http://127.0.0.1:3080). The production build caches the app for offline use after the first successful load.

Run **bun test.ts** for layout and export checks. With the server running, use **node verify.mjs** to check offline resources. Run **bun diagrams.ts** to regenerate the illustrations with the fictional sample portrait.

## Developer

[Incent Ramillano](https://incentramillano.shop/) · [Desktop portfolio](https://desktop.incentramillano.shop/)
