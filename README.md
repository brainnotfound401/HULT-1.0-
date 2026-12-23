# Hult Prize at Bennett University

A React (JavaScript) website built with Vite, Tailwind CSS v4 and the shadcn folder layout.

    npm install
    npm run dev       # open http://localhost:5173
    npm run build     # production files in dist/

## Share it with ngrok

1. Make a free account at https://ngrok.com and copy your token from
   https://dashboard.ngrok.com/get-started/your-authtoken (keep it private).
2. Put the token in your terminal, then start sharing:

       export NGROK_AUTHTOKEN="your-token"     # Windows PowerShell: $env:NGROK_AUTHTOKEN="your-token"
       npm run share

3. Send people the `Share:` link it prints. It works while the command runs; press Ctrl+C to stop.
   On the free plan, visitors first see an ngrok notice page and click "Visit Site".

## Where things are

- Home page: `src/pages/Home.jsx`
- Top bar: `src/components/Header.jsx`
- Liquid hero (drop, trophy, chrome heading): `src/components/ui/liquid-trophy-hero.jsx`
- The 3D drop and trophy: `src/components/ui/trophy-sculpture.js`
- Team screens: `src/components/TeamScreen.jsx`, names and roles in `src/data/teams.js`
- Team background (turning trophy and logo): `src/components/TeamBackdrop.jsx`
- Pop-up cards: `src/components/ui/popup-cards.jsx`
- Separate trophy demo page: `trophy.html` (open `/trophy.html` while `npm run dev` runs)
- The original Liquid Intelligence component, kept for reference: `src/components/ui/liquid-intelligence-hero.jsx`

`@/` in imports means `src/` (set in `vite.config.js` and `jsconfig.json`).

Before going live, replace [NAME], [EVENT DATE], [VENUE] and [TEAM EMAIL],
and swap the sample pictures in `src/assets` for your own team photos.
