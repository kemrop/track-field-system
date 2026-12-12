# Fieldhouse

A browser-based track and field competition manager. Install dependencies with `npm install` and compile the TypeScript with `npm run build`. Then open `index.html` in a modern browser, or serve this directory with `python3 -m http.server 8000` and visit `http://localhost:8000`. Rebuild after changing TypeScript source files.

Create a competition, add athletes and events, register athletes for each event, and enter performances or statuses. Timed events rank the lowest performance first; field events rank the highest first. Ties share a place, with the next place skipped. Results can be printed or saved as a PDF from the Results page.

Data is stored in this browser on this device, not synced or backed up. Clearing browser site data removes it. The initial competition is sample data; create a new competition to start with an empty workspace.

Run the TypeScript build and ranking and performance tests with `npm test`.

Licensed under the [MIT License](./LICENSE).
